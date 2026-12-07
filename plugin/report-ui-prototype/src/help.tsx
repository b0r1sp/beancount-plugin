import { useState, type ReactNode } from 'react';
import { EuiButtonIcon, EuiIconTip, EuiPopover, EuiPopoverTitle, EuiText } from '@elastic/eui';

/** Short definition of a term: question-mark icon with a tooltip (standard H-4 to H-6). */
export function Definition({ text, label }: { text: string; label: string }) {
  return <EuiIconTip type="question" color="primary" size="s" content={text} aria-label={`Erklärung: ${label}`} />;
}

/** A concept for one setting or area: info icon that opens a popover (standard H-7 to H-10). */
export function Concept({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <EuiPopover
      button={<EuiButtonIcon iconType="info" color="primary" size="xs" aria-label={title} onClick={() => setOpen(!open)} />}
      isOpen={open}
      closePopover={() => setOpen(false)}
      anchorPosition="downLeft"
    >
      <EuiPopoverTitle>{title}</EuiPopoverTitle>
      <EuiText size="s" style={{ maxWidth: 360 }}>{children}</EuiText>
    </EuiPopover>
  );
}
