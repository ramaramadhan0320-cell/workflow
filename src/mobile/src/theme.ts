// Palette and type taken from the reference web app (Tailwind slate scale,
// blue-600 accent, Geist typeface, 10px base radius).

export const colors = {
  white: '#ffffff',
  slate50: '#f8fafc',
  slate100: '#f1f5f9',
  slate200: '#e2e8f0',
  slate300: '#cad5e2',
  slate400: '#90a1b9',
  slate500: '#62748e',
  slate600: '#45556c',
  slate700: '#314158',
  slate800: '#1d293d',
  slate900: '#0f172b',
  slate950: '#020618',
  blue50: '#eff6ff',
  blue200: '#bedbff',
  blue400: '#54a2ff',
  blue600: '#155dfc',
  blue700: '#1447e6',
  emerald50: '#ecfdf5',
  emerald200: '#a4f4cf',
  emerald500: '#00bb7f',
  emerald600: '#009767',
  emerald700: '#007956',
  amber50: '#fffbeb',
  amber200: '#fee685',
  amber600: '#dd7400',
  amber700: '#b75000',
  amber800: '#953d00',
  red50: '#fef2f2',
  red200: '#ffcaca',
  red600: '#e40014',
  red700: '#bf000f',
  violet50: '#f5f3ff',
  violet200: '#ddd6fe',
  violet600: '#7f22fe',
} as const

export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
  mono: 'GeistMono_400Regular',
} as const

export const radius = {
  sm: 4,
  md: 8,
  lg: 10,
  xl: 14,
  full: 999,
} as const

// 4px base step, matching Tailwind's default spacing scale.
export const space = (steps: number) => steps * 4
