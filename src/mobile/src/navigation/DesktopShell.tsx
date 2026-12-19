import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { Slot, useRouter } from 'expo-router'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { Sidebar } from './Sidebar'
import { useSidebar } from './SidebarContext'
import { colors } from '../theme'

const RAIL_WIDTH = 256

// Desktop layout with an animated collapsible rail. The drawer navigator
// cannot animate its permanent mode, so the rail is animated directly here.
export function DesktopShell() {
  const { collapsed } = useSidebar()
  const router = useRouter()
  const progress = useSharedValue(collapsed ? 0 : 1)

  useEffect(() => {
    progress.value = withTiming(collapsed ? 0 : 1, {
      duration: 250,
      easing: Easing.inOut(Easing.cubic),
    })
  }, [collapsed, progress])

  const railStyle = useAnimatedStyle(() => ({ width: progress.value * RAIL_WIDTH }))

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.rail, railStyle]}>
        <View style={styles.railInner}>
          <Sidebar onNavigate={(path) => router.navigate(path)} />
        </View>
      </Animated.View>
      <View style={styles.content}>
        <Slot />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.slate50,
  },
  rail: {
    overflow: 'hidden',
    backgroundColor: colors.slate950,
  },
  railInner: {
    width: RAIL_WIDTH,
    flex: 1,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
})
