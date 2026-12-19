import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts, space } from '../theme'

interface CardHeaderProps {
  title: string
  actionLabel?: string
  actionAccessibilityLabel?: string
  onAction?: () => void
  // Cancels the parent Card's horizontal padding so the band spans the card,
  // while staying 16px below its top edge like the reference.
  bleed?: boolean
}

// Grey band header used by the reference cards.
export function CardHeader({
  title,
  actionLabel,
  actionAccessibilityLabel,
  onAction,
  bleed = true,
}: CardHeaderProps) {
  return (
    <View style={[styles.header, bleed ? styles.bleed : null]}>
      <Text style={styles.title}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={actionAccessibilityLabel ?? actionLabel}
          onPress={onAction}
          hitSlop={8}
        >
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(1),
    paddingHorizontal: space(4),
    paddingTop: space(3.5),
    paddingBottom: space(4),
    backgroundColor: 'rgba(248, 250, 252, 0.6)',
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  bleed: {
    marginHorizontal: -space(4),
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.slate900,
  },
  action: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.blue600,
  },
})
