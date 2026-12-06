import { LIGHT_THEME, type PartialTheme } from '@elastic/charts';

export const baseTheme = LIGHT_THEME;

// Calm, few colours: actual in the primary colour, plan as a neutral line.
export const COLORS = {
  actual: '#0B64DD',
  actualLight: '#A6C8F5',
  plan: '#516381',
  income: '#008A5E',
  over: '#C61E25',
  warn: '#C61E25',
  neutral: '#98A2B3',
};

export const theme: PartialTheme = {
  chartMargins: { top: 8, right: 8, bottom: 0, left: 0 },
  axes: { gridLine: { horizontal: { visible: true, stroke: '#E3E8F2', dash: [] }, vertical: { visible: false } } },
  barSeriesStyle: { rect: { widthRatio: 0.7 } },
  lineSeriesStyle: { line: { strokeWidth: 2 }, point: { visible: 'never' } },
};
