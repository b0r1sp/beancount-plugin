# Use the plugin from your phone

Record a payment or ask about your book from the Claude app on your phone. The Claude desktop app
on your computer does the work, with the plugin and the book on the computer.

This guide is not tested. It uses the help article
[Assign tasks from anywhere](https://support.claude.com/en/articles/13947068-assign-tasks-from-anywhere-in-claude-cowork)
of Claude. The feature of the Claude app is **Dispatch**.

## Before you start

- Learn: [Where the plugin works](../learn.md#where-the-plugin-works).
- The plugin is installed in the Claude desktop app on your computer. See the
  [quick start](../quick-start/claude-desktop.md).
- A book. See [`/beancount:init`](../reference/commands/init.md).
- A paid Claude plan. Dispatch is not available on the free plan.
- The Claude app on your phone (iOS or Android), signed in with the same account as the desktop
  app.

## Steps

1. On the computer, start the Claude desktop app. Keep it open.
2. Make sure that the computer stays awake. When the computer sleeps, the desktop app cannot do
   the task.
3. On the phone, open the Claude app. Give the task to Dispatch.
4. Type the task in your own words. Example: "Record a payment of 12.40 EUR for lunch at the
   bakery today." The guide [Record a payment in your own words](record-a-payment-in-your-own-words.md)
   shows what Claude does with the sentence.
5. Read the answer of Claude. If Claude shows a preview of the change, confirm it or correct it.

## Result

The desktop app on the computer records the change in the book. The answer of Claude is on your
phone. [`/beancount:status`](../reference/commands/status.md) on the computer shows the new entry.
To revert the change, see [Undo a change](undo-a-change.md).
