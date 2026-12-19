import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native'
import { Card } from './Card'
import { colors, fonts, space } from '../theme'

interface MetricCardProps {
  label: string
  value: string
  tone?: 'default' | 'income' | 'expense'
  style?: StyleProp<ViewStyle>
}

// Small metric card from the reference: uppercase 12px label, 20px bold value.
export function MetricCard({ label, value, tone = 'default', style }: MetricCardProps) {
  return (
    <Card style={[styles.card, style]}>
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[
          styles.value,
          tone === 'income' ? styles.income : tone === 'expense' ? styles.expense : null,
        ]}
      >
        {value}
      </Text>
    </Card>
  )
}

const styles = StyleSheet.create({
  card: {
    padding: space(4),
    gap: space(4),
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.slate500,
    paddingBottom: space(2),
  },
  value: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.slate900,
  },
  income: {
    color: colors.emerald700,
  },
  expense: {
    color: colors.red700,
  },
})
