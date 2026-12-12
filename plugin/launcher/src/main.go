// Prototype (spike) of ticket #94, spec #92. Do not copy into main.
//
// Start the MCP server of the plugin without a user install of uv (Windows).
// The same steps as plugin/launcher/beancount-start (the launcher for macOS and Linux):
//
//  1. If BEANCOUNT_UV is set, use that uv program.
//  2. Else, if a downloaded uv of the pinned version is in <data>/uv/<version>/, use it.
//  3. Else, if uv is on PATH and BEANCOUNT_UV_DOWNLOAD is not "always", use it.
//  4. Else, download the release archive of the pinned uv version from GitHub, check its SHA-256
//     against the value in this file, unpack it into <data>/uv/<version>/ and use it.
//
// <data> is CLAUDE_PLUGIN_DATA (kept across plugin updates), else the plugin folder.
// Then run: uv run --quiet --project <plugin> beancount-mcp
// stdin and stdout belong to the MCP protocol. This launcher writes only to stderr.
//
// Build (no dependencies outside the Go standard library):
//
//	cd plugin/launcher/src
//	GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags=-s -o ../beancount-start.exe .
package main

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

const uvVersion = "0.11.32"

// From https://github.com/astral-sh/uv/releases/download/0.11.32/sha256.sum
var assets = map[string][2]string{
	"windows-amd64": {"uv-x86_64-pc-windows-msvc.zip", "acfde570451cfdb8689fa159a138ee805ba4e241c466432750302c86254b0984"},
	"windows-arm64": {"uv-aarch64-pc-windows-msvc.zip", "a7427ea0440bb826b6716d1837ff3d173b8e7d496cb09ee8f456b4e023a2fdcd"},
	"darwin-arm64":  {"uv-aarch64-apple-darwin.tar.gz", "ed336d0ba49db8ef89b2b41fffa372ce63bd032f22a56f001c265891aec32829"},
	"darwin-amd64":  {"uv-x86_64-apple-darwin.tar.gz", "77f5ca26c0de20e992a3677a174fe1121ee25c36f9b1434a863f75bf077a05eb"},
	"linux-amd64":   {"uv-x86_64-unknown-linux-gnu.tar.gz", "aab924fd522efd06f1c5f3b93a243864fc453132c94b2dc49f1371b528a4b967"},
	"linux-arm64":   {"uv-aarch64-unknown-linux-gnu.tar.gz", "4d4fa08d95b06642e5800df6a22bd71455f23f988269e18da2847971d8c0bf31"},
}

func logf(format string, a ...any) {
	fmt.Fprintf(os.Stderr, "[beancount launcher] "+format+"\n", a...)
}

func fail(format string, a ...any) {
	logf("ERROR: "+format, a...)
	os.Exit(1)
}

func exeName() string {
	if runtime.GOOS == "windows" {
		return "uv.exe"
	}
	return "uv"
}

// unpack writes each file of the archive whose base name is uv or uvx into dir.
func unpack(name string, data []byte, dir string) error {
	want := map[string]bool{"uv": true, "uvx": true, "uv.exe": true, "uvx.exe": true, "uvw.exe": true}
	write := func(base string, r io.Reader) error {
		f, err := os.OpenFile(filepath.Join(dir, base), os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o755)
		if err != nil {
			return err
		}
		defer f.Close()
		_, err = io.Copy(f, r)
		return err
	}
	if strings.HasSuffix(name, ".zip") {
		zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			return err
		}
		for _, f := range zr.File {
			base := filepath.Base(f.Name)
			if !want[base] {
				continue
			}
			rc, err := f.Open()
			if err != nil {
				return err
			}
			err = write(base, rc)
			rc.Close()
			if err != nil {
				return err
			}
		}
		return nil
	}
	gz, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		return err
	}
	tr := tar.NewReader(gz)
	for {
		h, err := tr.Next()
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
		if h.Typeflag == tar.TypeReg && want[filepath.Base(h.Name)] {
			if err := write(filepath.Base(h.Name), tr); err != nil {
				return err
			}
		}
	}
}

func download(uvDir string) string {
	key := runtime.GOOS + "-" + runtime.GOARCH
	asset, ok := assets[key]
	if !ok {
		fail("no uv download for this computer (%s).", key)
	}
	name, sum := asset[0], asset[1]
	url := "https://github.com/astral-sh/uv/releases/download/" + uvVersion + "/" + name
	logf("uv %s not found. Download %s", uvVersion, url)

	started := time.Now()
	client := &http.Client{Timeout: 10 * time.Minute}
	resp, err := client.Get(url)
	if err != nil {
		fail("download failed: %v. Check the internet connection.", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		fail("download failed: HTTP %d for %s", resp.StatusCode, url)
	}
	data, err := io.ReadAll(resp.Body)
	if err != nil {
		fail("download failed: %v", err)
	}
	logf("Downloaded %d bytes in %d ms.", len(data), time.Since(started).Milliseconds())

	actual := sha256.Sum256(data)
	if hex.EncodeToString(actual[:]) != sum {
		fail("checksum does not match for %s: expected %s, got %s.", name, sum, hex.EncodeToString(actual[:]))
	}
	logf("Checksum SHA-256 matches.")

	// Unpack into a temporary folder, then rename: a stopped download leaves no half folder.
	parent := filepath.Dir(uvDir)
	if err := os.MkdirAll(parent, 0o755); err != nil {
		fail("could not create %s: %v", parent, err)
	}
	tmp, err := os.MkdirTemp(parent, ".tmp-"+uvVersion+"-")
	if err != nil {
		fail("could not create a temporary folder in %s: %v", parent, err)
	}
	bin := filepath.Join(tmp, "bin")
	if err := os.MkdirAll(bin, 0o755); err != nil {
		fail("%v", err)
	}
	if err := unpack(name, data, bin); err != nil {
		os.RemoveAll(tmp)
		fail("could not unpack %s: %v", name, err)
	}
	if _, err := os.Stat(filepath.Join(bin, exeName())); err != nil {
		os.RemoveAll(tmp)
		fail("%s is not in %s.", exeName(), name)
	}
	local := filepath.Join(uvDir, "bin", exeName())
	if err := os.Rename(tmp, uvDir); err != nil {
		// A second start downloaded at the same time. Keep its folder, remove ours.
		os.RemoveAll(tmp)
		if _, statErr := os.Stat(local); statErr != nil {
			fail("could not move uv into %s: %v", uvDir, err)
		}
	}
	logf("uv %s is in %s.", uvVersion, uvDir)
	return local
}

func main() {
	exe, err := os.Executable()
	if err != nil {
		fail("%v", err)
	}
	pluginRoot := os.Getenv("CLAUDE_PLUGIN_ROOT")
	if pluginRoot == "" {
		pluginRoot = filepath.Dir(filepath.Dir(exe))
	}
	data := os.Getenv("CLAUDE_PLUGIN_DATA")
	if data == "" {
		data = pluginRoot
	}
	uvDir := filepath.Join(data, "uv", uvVersion)
	local := filepath.Join(uvDir, "bin", exeName())

	var uv string
	if v := os.Getenv("BEANCOUNT_UV"); v != "" {
		uv = v
		logf("Use uv from BEANCOUNT_UV: %s", uv)
	} else if _, err := os.Stat(local); err == nil {
		uv = local
		logf("Use downloaded uv: %s", uv)
	} else if p, err := exec.LookPath("uv"); err == nil && os.Getenv("BEANCOUNT_UV_DOWNLOAD") != "always" {
		uv = p
		logf("Use uv from PATH.")
	} else {
		uv = download(uvDir)
	}

	args := []string{"run", "--quiet", "--project", pluginRoot, "beancount-mcp"}
	logf("Start: %s %s", uv, strings.Join(args, " "))
	cmd := exec.Command(uv, args...)
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	signal.Ignore(os.Interrupt) // The child gets the interrupt and ends; we wait for it.
	if err := cmd.Run(); err != nil {
		if exitErr, ok := err.(*exec.ExitError); ok {
			os.Exit(exitErr.ExitCode())
		}
		fail("could not start uv: %v", err)
	}
}
