import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native'
import { colors, fonts, radius, space } from '../theme'

type Variant = 'primary' | 'outline' | 'destructive'

interface ButtonProps {
  label: string
  onPress: () => void
  variant?: Variant
  size?: 'md' | 'sm'
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

export function Button({ label, onPress, variant = 'primary', size = 'md', loading = false, disabled = false, style }: ButtonProps) {
  const isDisabled = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : null,
        variant === 'primary' ? styles.primary : variant === 'destructive' ? styles.destructive : styles.outline,
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'outline' ? colors.slate700 : colors.white} />
      ) : (
        <Text
          style={[
            styles.label,
            size === 'sm' ? styles.labelSm : null,
            variant === 'primary' ? styles.labelPrimary : variant === 'destructive' ? styles.labelPrimary : styles.labelOutline,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space(4),
  },
  sm: {
    paddingHorizontal: space(2.5),
  },
  primary: {
    backgroundColor: colors.slate900,
  },
  outline: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  destructive: {
    backgroundColor: colors.red600,
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  labelSm: {
    fontSize: 12,
  },
  labelPrimary: {
    color: colors.white,
  },
  labelOutline: {
    color: colors.slate700,
  },
})
