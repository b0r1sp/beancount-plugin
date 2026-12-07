import { useState } from 'react';
import {
  EuiAvatar,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHeader,
  EuiHeaderBreadcrumbs,
  EuiHeaderSection,
  EuiHeaderSectionItem,
  EuiHeaderSectionItemButton,
  EuiIcon,
  EuiKeyPadMenu,
  EuiKeyPadMenuItem,
  EuiLink,
  EuiPopover,
  EuiSelectableTemplateSitewide,
  EuiSpacer,
  EuiText,
  type EuiSelectableTemplateSitewideOption,
} from '@elastic/eui';
import { go } from '../router';

export interface Crumb {
  text: string;
  hash?: string;
}

// Everything the sitewide search can jump to.
const DESTINATIONS: (EuiSelectableTemplateSitewideOption & { hash: string })[] = [
  { label: 'Ausgaben', hash: 'ausgaben', meta: [{ text: 'Bericht' }], avatar: { name: 'Bericht' } },
  { label: 'Einnahmen', hash: 'einnahmen', meta: [{ text: 'Bericht' }], avatar: { name: 'Bericht' } },
  { label: 'Abweichungen', hash: 'abweichungen', meta: [{ text: 'Bericht' }], avatar: { name: 'Bericht' } },
  { label: 'Prognose', hash: 'prognose', meta: [{ text: 'Bericht' }], avatar: { name: 'Bericht' } },
  { label: 'Kitchen Sink', hash: 'kitchen-sink', meta: [{ text: 'Komponenten' }], avatar: { name: 'Kitchen Sink' } },
];

function Search() {
  // The component keeps its popover open after a choice; a new key closes it.
  const [round, setRound] = useState(0);
  return (
    <EuiSelectableTemplateSitewide
      key={round}
      options={DESTINATIONS.map(({ hash: _h, ...o }) => ({ ...o, key: o.label }))}
      onChange={(options) => {
        const picked = options.find((o) => o.checked === 'on');
        const dest = DESTINATIONS.find((d) => d.label === picked?.label);
        if (dest) {
          go(dest.hash);
          setRound((r) => r + 1);
        }
      }}
      searchProps={{ placeholder: 'Seite oder Ansicht suchen', compressed: true }}
      // Type right away: focus the field, not the popover panel.
      popoverProps={{ initialFocus: '.euiSelectableTemplateSitewide__search' }}
      popoverButton={
        <EuiHeaderSectionItemButton aria-label="Suche">
          <EuiIcon type="search" size="m" />
        </EuiHeaderSectionItemButton>
      }
      popoverButtonBreakpoints={['xs', 's', 'm', 'l', 'xl']}
    />
  );
}

function AppMenu() {
  const [open, setOpen] = useState(false);
  const item = (label: string, icon: string, hash?: string, beta?: string) => (
    <EuiKeyPadMenuItem
      label={label}
      isDisabled={!hash}
      betaBadgeLabel={beta}
      onClick={() => {
        if (hash) go(hash);
        setOpen(false);
      }}
    >
      <EuiIcon type={icon} size="l" />
    </EuiKeyPadMenuItem>
  );
  return (
    <EuiPopover
      button={
        <EuiHeaderSectionItemButton aria-label="Bereiche" aria-expanded={open} onClick={() => setOpen(!open)}>
          <EuiIcon type="apps" size="m" />
        </EuiHeaderSectionItemButton>
      }
      isOpen={open}
      closePopover={() => setOpen(false)}
      anchorPosition="downRight"
    >
      <EuiKeyPadMenu style={{ width: 288 }}>
        {item('Bericht', 'chartBarVerticalStack', 'ausgaben')}
        {item('Prognose', 'chartLine', 'prognose')}
        {item('Komponenten', 'grid', 'kitchen-sink')}
        {item('Buchungen', 'table', undefined, 'Bald')}
        {item('Regeln', 'filter', undefined, 'Bald')}
        {item('Import', 'upload', undefined, 'Bald')}
      </EuiKeyPadMenu>
    </EuiPopover>
  );
}

function UserMenu() {
  const [open, setOpen] = useState(false);
  return (
    <EuiPopover
      button={
        <EuiHeaderSectionItemButton aria-label="Konto" aria-expanded={open} onClick={() => setOpen(!open)}>
          <EuiAvatar name="Mein Buch" size="s" iconType="user" />
        </EuiHeaderSectionItemButton>
      }
      isOpen={open}
      closePopover={() => setOpen(false)}
      anchorPosition="downRight"
      panelPaddingSize="m"
    >
      <div style={{ width: 280 }}>
        <EuiFlexGroup gutterSize="m" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiAvatar name="Mein Buch" size="xl" iconType="user" />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="s">
              <p>Lokales Buch, Demo-Daten</p>
            </EuiText>
            <EuiSpacer size="m" />
            <EuiFlexGroup justifyContent="spaceBetween" responsive={false}>
              <EuiFlexItem grow={false}><EuiLink onClick={() => setOpen(false)}>Buch wechseln</EuiLink></EuiFlexItem>
              <EuiFlexItem grow={false}><EuiLink onClick={() => setOpen(false)}>Einstellungen</EuiLink></EuiFlexItem>
            </EuiFlexGroup>
          </EuiFlexItem>
        </EuiFlexGroup>
      </div>
    </EuiPopover>
  );
}

// EuiHeaderLogo only draws the Elastic logo since EUI 1xx, so the app logo is
// a plain link with an icon and the name.
function Logo() {
  return (
    <a
      href="#ausgaben"
      aria-label="Beancount, zur Startseite"
      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px 0 8px', color: 'inherit', textDecoration: 'none', fontWeight: 600, fontSize: 16 }}
    >
      <EuiIcon type="money" size="l" color="primary" />
      Beancount
    </a>
  );
}

/** App header: logo, breadcrumbs, search, app menu, account. */
export function Header({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <EuiHeader position="fixed">
      <EuiHeaderSection>
        <EuiHeaderSectionItem>
          <Logo />
        </EuiHeaderSectionItem>
        <EuiHeaderSectionItem>
          <EuiHeaderBreadcrumbs
            aria-label="Pfad"
            breadcrumbs={crumbs.map((c) => ({ text: c.text, onClick: c.hash ? () => go(c.hash!) : undefined }))}
          />
        </EuiHeaderSectionItem>
      </EuiHeaderSection>
      <EuiHeaderSection side="right">
        <EuiHeaderSectionItem><Search /></EuiHeaderSectionItem>
        <EuiHeaderSectionItem><AppMenu /></EuiHeaderSectionItem>
        <EuiHeaderSectionItem><UserMenu /></EuiHeaderSectionItem>
      </EuiHeaderSection>
    </EuiHeader>
  );
}
