// Catalog page for a component that a later ticket of spec #41 adds.
// EUI pages (CR-15, IM-1): components/templates/page-template/ and its guidelines tab
// (a fully empty page uses EuiPageTemplate.EmptyPrompt without a page header),
// components/display/empty-prompt/, components/navigation/buttons/button/.
// Rules: ST-1 (empty state with title, description and action), CR-2 (verb and noun).
import { EuiButton, EuiPageTemplate } from '@elastic/eui';

export function NotAvailablePage({ homeHash }: { homeHash: string }) {
  return (
    <EuiPageTemplate.EmptyPrompt
      title={<h2>Komponente noch nicht verfügbar</h2>}
      body={<p>Ein späteres Ticket fügt diese Komponente dem Katalog hinzu.</p>}
      actions={
        <EuiButton fill href={homeHash}>
          Rahmen öffnen
        </EuiButton>
      }
    />
  );
}
