import { EuiBadge, useEuiTheme } from '@elastic/eui';

/** The six levels of health and severity (standard HS-0 to HS-5). */
export type Level = 'unknown' | 'success' | 'neutral' | 'warning' | 'risk' | 'danger';

/** A badge in the severity color of the theme. */
export function LevelBadge({ level, children }: { level: Level; children: string }) {
  const { euiTheme } = useEuiTheme();
  return <EuiBadge color={euiTheme.colors.severity[level]}>{children}</EuiBadge>;
}
