import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, radius } from '../theme'

interface AvatarProps {
  initials: string
  size?: number
}

// Initials stand in for a profile photo until real avatars exist.
export function Avatar({ initials, size = 32 }: AvatarProps) {
  return (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: radius.full }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{initials}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: colors.blue600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: fonts.semibold,
    color: colors.white,
    letterSpacing: 0.5,
  },
})
