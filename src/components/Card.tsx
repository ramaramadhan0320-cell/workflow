import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radius, space } from '../theme'

interface CardProps {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
}

// Elevation is reserved for cards, which group content above the slate page
// background; nothing else in the app lifts off the surface.
export function Card({ children, style }: CardProps) {
  return <View style={[styles.card, style]}>{children}</View>
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: space(4),
  },
})
