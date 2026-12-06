import type { ReactNode } from 'react';
import { EuiPage, EuiPageBody } from '@elastic/eui';
import { Header, type Crumb } from './Header';

/** Header on top, then the page. Every page renders its own <Page>. */
export function AppShell({ crumbs, children }: { crumbs: Crumb[]; children: ReactNode }) {
  return (
    <>
      <Header crumbs={crumbs} />
      {/* The fixed header does not push the page down outside EuiPageTemplate. */}
      <EuiPage grow paddingSize="none" style={{ paddingTop: 'var(--euiFixedHeadersOffset, 48px)' }}>
        <EuiPageBody>{children}</EuiPageBody>
      </EuiPage>
    </>
  );
}
