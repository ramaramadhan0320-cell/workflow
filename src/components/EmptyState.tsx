import { StyleSheet, Text } from 'react-native'
import { colors, fonts, space } from '../theme'

interface EmptyStateProps {
  title: string
}

// Plain centred line, matching the reference tables' empty rows.
export function EmptyState({ title }: EmptyStateProps) {
  return <Text style={styles.text}>{title}</Text>
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate500,
    textAlign: 'center',
    paddingHorizontal: space(5),
    paddingVertical: space(8),
  },
})
