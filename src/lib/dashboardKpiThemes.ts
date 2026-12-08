/** Shared KPI card color themes — bar palettes align across admin, customer, and vendor dashboards.
 *  Surface/label colors come from CSS vars (`--kpi-*`) so dark theme remaps automatically. */
export const DASHBOARD_KPI_THEMES = {
  orange: {
    card: 'kpi-theme-orange',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#FFD4B8', '#FFB380', '#FF751F', '#FF8A3D', '#E8940A', '#FF751F'],
  },
  gold: {
    card: 'kpi-theme-gold',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#FDE6B0', '#F5C842', '#F5A623', '#E8940A', '#F5A623', '#D4920A'],
  },
  navy: {
    card: 'kpi-theme-navy',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#9BB8D1', '#6F94B8', '#4A7AA3', '#2C557A', '#1E4263', '#0A2942'],
  },
  green: {
    card: 'kpi-theme-green',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#B8E6C8', '#7DD4A0', '#22A35A', '#1B8A4A', '#22A35A', '#3BA066'],
  },
  cyan: {
    card: 'kpi-theme-cyan',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#CCFBF1', '#99F6E4', '#5EEAD4', '#2DD4BF', '#14B8A6', '#0F766E'],
  },
  rose: {
    card: 'kpi-theme-rose',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#F9D8DB', '#F3A8B0', '#E85D6C', '#C6303E', '#A82835', '#E85D6C'],
  },
  purple: {
    card: 'kpi-theme-purple',
    label: 'kpi-label',
    value: 'kpi-value',
    unit: 'kpi-unit',
    caption: 'kpi-caption',
    icon: 'kpi-icon',
    bars: ['#E0D6EE', '#C4B5DC', '#5B3E8C', '#4A3270', '#6B5094', '#5B3E8C'],
  },
} as const;

export type DashboardKpiTheme = (typeof DASHBOARD_KPI_THEMES)[keyof typeof DASHBOARD_KPI_THEMES];
