# Try the plugin with a Testbuch

Try the commands of the plugin on a Testbuch before you enter your own data. The Testbuch is a
book with made-up example data for a small business. Its account names and texts are German.

## Before you start

- Learn: [The book](../learn.md#the-book) and
  [Location of your data](../learn.md#location-of-your-data).
- The plugin is installed. See the [quick start](../quick-start/claude-desktop.md).
- You do not need your own book. If you have one, it does not change. The Testbuch gets its own
  folder.

## Steps

1. If you have your own book, type [`/beancount:location`](../reference/commands/location.md).
   Write down the folder that Claude shows. You need it to go back to your own book.
2. Type this sentence and send it:

   ```text
   Create a Testbuch for a small business
   ```

3. Claude creates the Testbuch in the folder `~/.beancount/demo-small-business` and tells you the
   number of transactions. The dates of the Testbuch end with the last full month. To use a
   different folder, give its full path in the same sentence.
4. Try the commands on the Testbuch:

   | Command | What you see |
   | --- | --- |
   | [`/beancount:status`](../reference/commands/status.md) | The net worth and the recent changes of the Testbuch. |
   | [`/beancount:report`](../reference/commands/report.md) | An HTML report or an Excel workbook of the Testbuch. |
   | [`/beancount:assess`](../reference/commands/assess.md) | Trends and gaps in the Testbuch. |

5. Go back to your own book. Select the line that fits:

   | Your own book | Command |
   | --- | --- |
   | It is in the default folder `~/.beancount/main`, or you have no book yet | `/beancount:location default` |
   | It is in a different folder | `/beancount:location`, a space, and the folder from step 1, for example `/beancount:location /Users/<you>/Documents/Beancount` |

## Result

After step 2, the plugin works with the Testbuch. Each command uses the Testbuch until you go
back in step 5. After step 5, Claude shows the folder of your own book, and each command uses
your own book again. The Testbuch stays in its folder.

Details for the curious: Claude uses the MCP tool
[`create_demo_book`](../reference/mcp-tools.md#create_demo_book).
