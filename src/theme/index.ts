import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** VELA brand palette. */
export const colors = {
  ivory: '#FAF6EE',
  champagne: '#EAD9BC',
  taupe: '#A89580',
  chocolate: '#3B2A20',
  white: '#FFFFFF',
  blush: '#F3E6DC',
  sand: '#F3ECDF',
  line: '#E7DDCC',
  muted: '#7A6A5C',
  danger: '#A23B2C',
  success: '#5E7A4E',
  overlay: 'rgba(59, 42, 32, 0.45)',
} as const;

export const fonts = {
  serif: 'CormorantGaramond_500Medium',
  serifSemiBold: 'CormorantGaramond_600SemiBold',
  serifItalic: 'CormorantGaramond_400Regular_Italic',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 } as const;

export const shadow: ViewStyle = Platform.select<ViewStyle>({
  web: { boxShadow: '0 8px 24px rgba(59, 42, 32, 0.08)' } as ViewStyle,
  default: {
    shadowColor: colors.chocolate,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
})!;

export const type = {
  display: { fontFamily: fonts.serif, fontSize: 40, lineHeight: 44, color: colors.chocolate, letterSpacing: 0.2 },
  h1: { fontFamily: fonts.serif, fontSize: 32, lineHeight: 38, color: colors.chocolate },
  h2: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 30, color: colors.chocolate },
  h3: { fontFamily: fonts.serifSemiBold, fontSize: 20, lineHeight: 26, color: colors.chocolate },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.chocolate },
  small: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.muted },
  label: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.taupe,
  },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
