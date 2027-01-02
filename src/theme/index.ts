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
  hairline: 'rgba(183, 193, 204, 0.18)',
  /** Darkens whatever is behind it. For fields and rows set into the glass. */
  recess: 'rgba(8, 10, 16, 0.42)',
} as const;

/** Cobalt Noir as light and glass. Cobalt stays strongest on the one main action. */
export const gradients = {
  backdrop: {
    home: [
      'radial-gradient(circle at 100% 0%, rgba(49, 91, 195, 0.5) 0%, rgba(49, 91, 195, 0) 60%)',
      'radial-gradient(circle at 0% 75%, rgba(49, 91, 195, 0.26) 0%, rgba(49, 91, 195, 0) 60%)',
      'linear-gradient(180deg, #17264F 0%, #111318 70%)',
    ].join(', '),
    inner: [
      'radial-gradient(circle at 100% 100%, rgba(49, 91, 195, 0.4) 0%, rgba(49, 91, 195, 0) 65%)',
      'linear-gradient(180deg, #111318 0%, #17264F 100%)',
    ].join(', '),
  },
  glass: 'linear-gradient(145deg, rgba(183, 193, 204, 0.18) 0%, rgba(183, 193, 204, 0.06) 100%)',
  /** For the one card that should stand out. */
  glassTinted: 'linear-gradient(145deg, rgba(49, 91, 195, 0.62) 0%, rgba(49, 91, 195, 0.18) 100%)',
  action: 'linear-gradient(160deg, #3F69D0 0%, #315BC3 50%, #264AA6 100%)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { md: 12, lg: 20, full: 9999 } as const;

export const shadows = {
  /** The inset line is light catching the top edge of the glass. */
  glass: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 10px 24px rgba(0, 0, 0, 0.28)',
  action: 'inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 10px 26px rgba(49, 91, 195, 0.5)',
  floating: '0 10px 24px rgba(0, 0, 0, 0.55)',
} as const;

/** Durations in milliseconds. */
export const motion = { press: 120, fade: 250 } as const;

const heading = Platform.select({ web: 'Poppins_600SemiBold, sans-serif', default: 'Poppins_600SemiBold' });
const headingBold = Platform.select({ web: 'Poppins_700Bold, sans-serif', default: 'Poppins_700Bold' });

/** Poppins for headings, the system font for everything else. */
export const type = {
  title: { fontFamily: headingBold, fontSize: 28, lineHeight: 38, color: colors.white },
  quote: { fontFamily: heading, fontSize: 21, lineHeight: 31, color: colors.white },
  heading: { fontFamily: heading, fontSize: 18, lineHeight: 27, color: colors.white },
  body: { fontSize: 16, lineHeight: 24, color: colors.silver },
  strong: { fontSize: 16, lineHeight: 24, color: colors.white },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.silver },
} as const satisfies Record<string, TextStyle>;
