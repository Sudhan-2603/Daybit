export interface CustomThemeConfig {
  enabled: boolean;
  appBg: string;
  moduleBg: string;
  cardBg: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  accentTextColor: string;
}

export const DEFAULT_CUSTOM_THEME: CustomThemeConfig = {
  enabled: false,
  appBg: '#09090b',
  moduleBg: '#111114',
  cardBg: '#18181b',
  borderColor: '#27272a',
  textColor: '#f4f4f5',
  accentColor: '#ffffff',
  accentTextColor: '#000000',
};

export function getCustomThemeKey(userId?: string | null): string {
  return `daybit.custom_theme.${userId || 'default'}`;
}

export function loadCustomTheme(userId?: string | null): CustomThemeConfig {
  try {
    const raw = localStorage.getItem(getCustomThemeKey(userId));
    if (raw) {
      return { ...DEFAULT_CUSTOM_THEME, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_CUSTOM_THEME;
}

export function applyCustomTheme(theme: CustomThemeConfig): void {
  const styleId = 'daybit-custom-theme-style';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;

  if (!theme.enabled) {
    if (styleEl) styleEl.remove();
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    html, body, #root, #root > div {
      background-color: ${theme.appBg} !important;
      color: ${theme.textColor} !important;
    }
    section, aside, header, nav, .frosted-glass {
      background-color: ${theme.moduleBg} !important;
      border-color: ${theme.borderColor} !important;
      color: ${theme.textColor} !important;
    }
    article, .frosted-card, [class*="rounded-2xl"], [class*="rounded-3xl"] {
      background-color: ${theme.cardBg} !important;
      border-color: ${theme.borderColor} !important;
      color: ${theme.textColor} !important;
    }
    input, textarea, select {
      background-color: ${theme.appBg} !important;
      border-color: ${theme.borderColor} !important;
      color: ${theme.textColor} !important;
    }
    button[type="submit"], button.bg-black, button[class*="bg-black"], a[class*="bg-black"] {
      background-color: ${theme.accentColor} !important;
      color: ${theme.accentTextColor} !important;
      border-color: ${theme.accentColor} !important;
    }
    h1, h2, h3, h4, p, span, td, th, label {
      color: ${theme.textColor};
    }
  `;
}

export function saveCustomTheme(userId: string | null | undefined, theme: CustomThemeConfig): void {
  localStorage.setItem(getCustomThemeKey(userId), JSON.stringify(theme));
  applyCustomTheme(theme);
}
