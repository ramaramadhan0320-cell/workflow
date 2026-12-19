import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, radius, space } from '../theme'

export type BadgeTone = 'online' | 'pending' | 'neutral' | 'info' | 'violet' | 'danger'

interface BadgeProps {
  label: string
  tone?: BadgeTone
}

// Border + fill + text, matching the reference pill; the dot always comes with
// its label so it never carries the state alone.
const tones: Record<BadgeTone, { bg: string; fg: string; border: string; dot?: string }> = {
  online: { bg: colors.emerald50, fg: colors.emerald700, border: colors.emerald200, dot: colors.emerald500 },
  pending: { bg: colors.amber50, fg: colors.amber800, border: colors.amber200, dot: colors.amber600 },
  neutral: { bg: colors.slate100, fg: colors.slate600, border: colors.slate200 },
  info: { bg: colors.blue50, fg: colors.blue700, border: colors.blue200 },
  violet: { bg: colors.violet50, fg: colors.violet600, border: colors.violet200 },
  danger: { bg: colors.red50, fg: colors.red700, border: colors.red200 },
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const palette = tones[tone]
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {palette.dot ? <View style={[styles.dot, { backgroundColor: palette.dot }]} /> : null}
        <Text numberOfLines={1} style={[styles.label, { color: palette.fg }]}>
          {label}
        </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2.5),
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
})
