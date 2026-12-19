import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { ArrowRight, type LucideIcon } from 'lucide-react-native'
import { colors, fonts, radius, space } from '../theme'

type Tint = 'blue' | 'emerald' | 'amber' | 'violet'

interface StatCardProps {
  label: string
  value: number
  icon: LucideIcon
  tint: Tint
  onPress: () => void
  style?: StyleProp<ViewStyle>
}

// Same anatomy as the reference stat card: uppercase label with a tinted icon
// tile, a 30px value, and an arrow that hints the card opens its module.
const tints: Record<Tint, { bg: string; fg: string }> = {
  blue: { bg: colors.blue50, fg: colors.blue600 },
  emerald: { bg: colors.emerald50, fg: colors.emerald600 },
  amber: { bg: colors.amber50, fg: colors.amber600 },
  violet: { bg: colors.violet50, fg: colors.violet600 },
}

export function StatCard({ label, value, icon: Icon, tint, onPress, style }: StatCardProps) {
  const palette = tints[tint]
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, style, pressed ? styles.pressed : null]}
    >
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.iconTile, { backgroundColor: palette.bg }]}>
          <Icon size={16} color={palette.fg} />
        </View>
      </View>
      <View style={styles.content}>
        <Text style={styles.value}>{value}</Text>
        <ArrowRight size={16} color={colors.slate400} />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: space(4),
    gap: space(4),
  },
  pressed: {
    borderColor: colors.slate300,
    backgroundColor: colors.slate50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(2),
    paddingBottom: space(2),
  },
  label: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.slate500,
  },
  iconTile: {
    padding: space(2),
    borderRadius: radius.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  value: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.75,
    color: colors.slate900,
  },
})
