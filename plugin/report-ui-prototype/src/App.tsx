import { EuiBadge, EuiFlexGroup, EuiFlexItem, EuiPageTemplate, EuiText, EuiTitle } from '@elastic/eui';
import { book, isDemo } from './data';
import { Report } from './report/Report';

export function App() {
  const [y, m, d] = book.today.split('-').map(Number);

  return (
    <EuiPageTemplate panelled={false} restrictWidth={1400} grow>
      <EuiPageTemplate.Section paddingSize="l" color="transparent">
        <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiTitle size="m"><h1>{book.title}</h1></EuiTitle>
          </EuiFlexItem>
          {isDemo && (
            <EuiFlexItem grow={false}>
              <EuiBadge color="accent">Prototyp</EuiBadge>
            </EuiFlexItem>
          )}
        </EuiFlexGroup>
        <EuiText size="s" color="subdued">Stand {d}.{m}.{y} · Baseline v1</EuiText>
      </EuiPageTemplate.Section>
      <EuiPageTemplate.Section paddingSize="l" color="transparent">
        <Report book={book} />
      </EuiPageTemplate.Section>
    </EuiPageTemplate>
  );
}
