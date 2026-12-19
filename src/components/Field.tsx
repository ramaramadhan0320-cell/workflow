import { forwardRef, useState } from 'react'
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { colors, fonts, radius, space } from '../theme'

interface FieldProps extends TextInputProps {
  label: string
  error?: string | null
  inputStyle?: StyleProp<TextStyle>
  containerStyle?: StyleProp<ViewStyle>
  // The reference login and profile forms show labels, but its other forms
  // rely on placeholders alone. The label still feeds accessibilityLabel.
  hideLabel?: boolean
}

export const Field = forwardRef<React.ComponentRef<typeof TextInput>, FieldProps>(function Field(
  { label, error, inputStyle, containerStyle, hideLabel = false, onFocus, onBlur, ...inputProps },
  ref,
) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={[styles.wrapper, containerStyle]}>
      {hideLabel ? null : <Text style={styles.label}>{label}</Text>}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.slate500}
        {...inputProps}
        onFocus={(event) => {
          setFocused(true)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          onBlur?.(event)
        }}
        style={[styles.input, focused ? styles.inputFocused : null, error ? styles.inputError : null, inputStyle]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
})

const styles = StyleSheet.create({
  wrapper: {
    gap: space(1.5),
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.slate900,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    paddingHorizontal: space(3),
    paddingVertical: space(2),
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.slate900,
    backgroundColor: colors.white,
  },
  inputFocused: {
    borderColor: colors.blue600,
  },
  inputError: {
    borderColor: colors.red600,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.red600,
  },
})
