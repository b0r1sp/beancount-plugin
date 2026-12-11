import { describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../test/chartSize';
import { renderWithEui } from '../test/renderWithEui';
import { SPARKLINE_MAX_VALUES, Sparkline } from './Sparkline';

stubChartSize(128, 32);

const LABEL = 'Verlauf der Ausgaben bei Supermarkt Nord, Jänner 2026 bis Dezember 2026';

describe('Sparkline', () => {
  it('has an accessible name (D-31)', () => {
    const { container } = renderWithEui(<Sparkline values={[1, 2, 3]} ariaLabel={LABEL} />);
    const chart = container.querySelector('figure[aria-labelledby]');
    expect(chart).not.toBeNull();
    expect(chart).toHaveAccessibleName(LABEL);
  });

  it('shows no legend, axis or tooltip (C-20)', () => {
    const { container } = renderWithEui(<Sparkline values={[1, 2, 3]} ariaLabel={LABEL} />);
    expect(container.querySelector('.echLegend')).toBeNull();
    expect(container.querySelector('.echAxis')).toBeNull();
    expect(container.querySelector('.echTooltip')).toBeNull();
  });

  it('accepts 12 values (C-19, BU-3)', () => {
    expect(SPARKLINE_MAX_VALUES).toBe(12);
    expect(() => renderWithEui(<Sparkline values={Array.from({ length: 12 }, (_, i) => i)} ariaLabel={LABEL} />)).not.toThrow();
  });

  it('throws for 13 values (C-19, BU-3)', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderWithEui(<Sparkline values={Array.from({ length: 13 }, (_, i) => i)} ariaLabel={LABEL} />)).toThrow(
      /12 values or fewer/,
    );
    error.mockRestore();
  });
});
