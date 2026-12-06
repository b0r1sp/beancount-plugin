import type { ReactNode } from 'react';
import { EuiPageHeader, EuiPageSection } from '@elastic/eui';

export const CONTENT_WIDTH = 1400;

/** Page title with actions over a full-width border, then the content. */
export function Page({ title, description, actions, children }: { title: ReactNode; description?: ReactNode; actions?: ReactNode[]; children: ReactNode }) {
  return (
    <>
      <EuiPageSection bottomBorder="extended" restrictWidth={CONTENT_WIDTH} paddingSize="l">
        <EuiPageHeader pageTitle={title} description={description} rightSideItems={actions} />
      </EuiPageSection>
      <EuiPageSection restrictWidth={CONTENT_WIDTH} paddingSize="l" color="transparent">
        {children}
      </EuiPageSection>
    </>
  );
}
