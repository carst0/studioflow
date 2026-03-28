// ─── Design Tokens ─────────────────────────────────────────
// Ported from the prototype's warm stone/espresso palette.
// All values are react-native compatible (no CSS vars needed).

export const palette = {
  // Neutrals — warm stone family
  stone50: "#F7F4EF",
  stone100: "#EDE8E0",
  stone200: "#D9D0C4",
  stone300: "#C8BDB0",
  stone400: "#9C8E80",
  stone500: "#8C7B64",
  stone600: "#6B5A48",
  stone700: "#4A3F34",
  stone800: "#2C2420",
  stone900: "#1A1210",

  // Accent — warm browns
  warm500: "#6B3F2A",
  warm600: "#5C3317",
  warm400: "#7A4E3A",

  // Semantic
  white: "#FFFFFF",
  success: "#4A8A4A",
  successLight: "#4A8A4A18",
  warning: "#C08040",
  warningLight: "#C0804018",
  danger: "#B05040",
  dangerLight: "#B0504018",
  info: "#4A7A96",
  infoLight: "#4A7A9618",

  // Tag-specific
  vip: "#6B3F2A",
  colorClient: "#7A5F8A",
  birthday: "#C06070",
} as const;

export const fonts = {
  heading: "DMSerifDisplay",
  body: "DMSans-Regular",
  bodyMedium: "DMSans-Medium",
  bodyLight: "DMSans-Light",
} as const;

// ─── Light Theme ───────────────────────────────────────────

export const lightTheme = {
  colors: {
    background: palette.stone50,
    surface: palette.stone100,
    card: palette.white,
    cardHover: "#F0EBE3",

    border: palette.stone200,
    borderLight: palette.stone300,

    text: palette.stone800,
    textMuted: palette.stone600,
    textDim: palette.stone400,

    primary: palette.stone500,
    primaryDark: palette.stone600,
    accent: palette.warm500,

    success: palette.success,
    successLight: palette.successLight,
    warning: palette.warning,
    warningLight: palette.warningLight,
    danger: palette.danger,
    dangerLight: palette.dangerLight,
    info: palette.info,
    infoLight: palette.infoLight,

    // Component-specific
    tabBarBackground: palette.white,
    tabBarBorder: palette.stone200,
    tabBarActive: palette.stone500,
    tabBarInactive: palette.stone400,

    headerBackground: palette.stone50,
    headerText: palette.stone800,

    inputBackground: palette.stone100,
    inputBorder: palette.stone200,
    inputText: palette.stone800,
    inputPlaceholder: palette.stone400,

    buttonPrimary: palette.stone500,
    buttonPrimaryText: palette.white,
    buttonSecondary: "transparent",
    buttonSecondaryText: palette.stone600,
    buttonSecondaryBorder: palette.stone200,

    overlay: "rgba(44, 36, 32, 0.5)",
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    "2xl": 24,
    "3xl": 32,
    "4xl": 40,
  },

  radius: {
    xs: 4,
    sm: 7,
    md: 9,
    lg: 11,
    xl: 16,
    full: 9999,
  },

  typography: {
    h1: {
      fontFamily: fonts.heading,
      fontSize: 26,
      lineHeight: 32,
    },
    h2: {
      fontFamily: fonts.heading,
      fontSize: 20,
      lineHeight: 26,
    },
    h3: {
      fontFamily: fonts.heading,
      fontSize: 16,
      lineHeight: 22,
    },
    body: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
    },
    bodySmall: {
      fontFamily: fonts.body,
      fontSize: 12,
      lineHeight: 18,
    },
    caption: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      lineHeight: 14,
      letterSpacing: 0.5,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      lineHeight: 18,
    },
    stat: {
      fontFamily: fonts.heading,
      fontSize: 22,
      lineHeight: 28,
    },
    price: {
      fontFamily: fonts.heading,
      fontSize: 16,
      lineHeight: 22,
    },
  },

  shadows: {
    sm: {
      shadowColor: palette.stone700,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: palette.stone700,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    lg: {
      shadowColor: palette.stone700,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 16,
      elevation: 5,
    },
  },

  animation: {
    fast: 150,
    normal: 250,
    slow: 400,
  },
} as const;

// ─── Dark Theme (future) ──────────────────────────────────

export const darkTheme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    background: palette.stone900,
    surface: palette.stone800,
    card: palette.stone700,
    cardHover: palette.stone600,
    border: palette.stone600,
    borderLight: palette.stone700,
    text: palette.stone50,
    textMuted: palette.stone300,
    textDim: palette.stone400,
    headerBackground: palette.stone900,
    headerText: palette.stone50,
    tabBarBackground: palette.stone800,
    tabBarBorder: palette.stone700,
    inputBackground: palette.stone800,
    inputBorder: palette.stone600,
    inputText: palette.stone50,
    inputPlaceholder: palette.stone400,
    overlay: "rgba(0, 0, 0, 0.6)",
  },
};

// ─── Theme type ────────────────────────────────────────────

type ThemeColors = Record<keyof typeof lightTheme.colors, string>;
type ThemeSpacing = Record<keyof typeof lightTheme.spacing, number>;
type ThemeRadius = Record<keyof typeof lightTheme.radius, number>;
type ThemeTypography = Record<
  keyof typeof lightTheme.typography,
  {
    fontFamily: string;
    fontSize: number;
    lineHeight: number;
    letterSpacing?: number;
  }
>;
type ThemeShadows = typeof lightTheme.shadows;
type ThemeAnimation = Record<keyof typeof lightTheme.animation, number>;

export interface Theme {
  colors: ThemeColors;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
  typography: ThemeTypography;
  shadows: ThemeShadows;
  animation: ThemeAnimation;
}

// Tag color map — preserved from the prototype
export const tagColors: Record<string, { color: string; bg: string }> = {
  VIP: { color: palette.warm500, bg: `${palette.warm500}18` },
  "New Client": { color: palette.info, bg: palette.infoLight },
  "Color Client": { color: palette.colorClient, bg: `${palette.colorClient}18` },
  Beard: { color: palette.success, bg: palette.successLight },
  Referral: { color: palette.warm500, bg: `${palette.warm500}18` },
  "Win-back": { color: palette.danger, bg: palette.dangerLight },
  Birthday: { color: palette.birthday, bg: `${palette.birthday}18` },
  Lapsed: { color: palette.stone500, bg: `${palette.stone500}18` },
};
