import { StyleSheet, Text, View } from 'react-native'
import { Building2 } from 'lucide-react-native'
import { colors, fonts, radius, space } from '../theme'

interface BrandMarkProps {
  subtitle?: string
  size?: 'md' | 'lg'
  onDark?: boolean
}

export function BrandMark({ subtitle, size = 'md', onDark = false }: BrandMarkProps) {
  const tile = size === 'lg' ? 48 : 40
  const icon = size === 'lg' ? 24 : 20
  return (
    <View style={styles.row} accessible accessibilityLabel="Workflow ERP" accessibilityRole="header">
      <View style={[styles.tile, { width: tile, height: tile }]}>
        <Building2 size={icon} color={colors.white} strokeWidth={2} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.name, size === 'lg' ? styles.nameLg : null, onDark ? styles.nameOnDark : null]}>
          Workflow ERP
        </Text>
        {subtitle ? <Text style={[styles.subtitle, onDark ? styles.subtitleOnDark : null]}>{subtitle}</Text> : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
  },
  tile: {
    backgroundColor: colors.blue600,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flexShrink: 1,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.25,
    color: colors.slate900,
  },
  nameLg: {
    fontSize: 18,
  },
  nameOnDark: {
    color: colors.white,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.slate500,
  },
  subtitleOnDark: {
    color: colors.slate400,
  },
})
