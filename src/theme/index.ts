import { Platform, type TextStyle } from 'react-native';

/** Cobalt Noir, from the brand guide. The app is dark only for now. */
export const colors = {
  noir: '#111318',
  navy: '#17264F',
  silver: '#B7C1CC',
  /** One action or accent per screen. Never use it for small text on Noir. */
  cobalt: '#315BC3',
  white: '#FFFFFF',
  /** Silver at low opacity, so cards keep an edge where shadows fade into Noir. */
  hairline: 'rgba(183, 193, 204, 0.14)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { md: 12, lg: 20, full: 9999 } as const;

export const shadows = {
  card: '0 8px 20px rgba(0, 0, 0, 0.45)',
  floating: '0 10px 24px rgba(0, 0, 0, 0.55)',
} as const;

/** Durations in milliseconds. */
export const motion = { press: 120, fade: 250 } as const;

const heading = Platform.select({ web: 'Poppins_600SemiBold, sans-serif', default: 'Poppins_600SemiBold' });
const headingBold = Platform.select({ web: 'Poppins_700Bold, sans-serif', default: 'Poppins_700Bold' });

/** Poppins for headings, the system font for everything else. */
export const type = {
  title: { fontFamily: headingBold, fontSize: 28, lineHeight: 38, color: colors.white },
  heading: { fontFamily: heading, fontSize: 18, lineHeight: 27, color: colors.white },
  body: { fontSize: 16, lineHeight: 24, color: colors.silver },
  strong: { fontSize: 16, lineHeight: 24, color: colors.white },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.silver },
} as const satisfies Record<string, TextStyle>;
