import { useState } from 'react';
import {
  EuiBadge,
  EuiButtonGroup,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPageTemplate,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { book, isDemo } from './data';
import { VariantA } from './variants/VariantA';
import { VariantB } from './variants/VariantB';
import { VariantC } from './variants/VariantC';

const VARIANTS = [
  { id: 'A', label: 'A · Jahresübersicht' },
  { id: 'B', label: 'B · Monatsfokus' },
  { id: 'C', label: 'C · Kontostand-Prognose' },
];

const initial = () => {
  const v = new URLSearchParams(location.search).get('v')?.toUpperCase();
  return VARIANTS.some((x) => x.id === v) ? v! : 'A';
};

export function App() {
  const [variant, setVariant] = useState(initial);
  const choose = (id: string) => {
    setVariant(id);
    history.replaceState(null, '', `?v=${id}`);
  };
  const [y, m, d] = book.today.split('-').map(Number);

  return (
    <EuiPageTemplate panelled={false} restrictWidth={1400} grow>
      <EuiPageTemplate.Section paddingSize="l" color="transparent">
        <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" wrap>
          <EuiFlexItem grow={false}>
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
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonGroup legend="Variante" options={VARIANTS} idSelected={variant} onChange={choose} />
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPageTemplate.Section>
      <EuiPageTemplate.Section paddingSize="l" color="transparent">
        {variant === 'A' && <VariantA book={book} />}
        {variant === 'B' && <VariantB book={book} />}
        {variant === 'C' && <VariantC book={book} />}
      </EuiPageTemplate.Section>
    </EuiPageTemplate>
  );
}
