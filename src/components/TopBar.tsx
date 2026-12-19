import { useNavigation } from 'expo-router'
import { DrawerActions } from '@react-navigation/native'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { PanelLeft } from 'lucide-react-native'
import { Badge } from './Badge'
import { useSidebar } from '../navigation/SidebarContext'
import { colors, fonts, radius, space } from '../theme'

interface TopBarProps {
  title: string
  // Last part of the breadcrumb; defaults to the title.
  breadcrumb?: string
  // Record count or short summary; the reference hides it on phone widths.
  meta?: string
  online?: boolean
}

// Mirrors the reference header: menu button, breadcrumb + 18px title, and the
// Online pill on the right. The drawer replaces the web sidebar.
export function TopBar({ title, breadcrumb, meta, online = true }: TopBarProps) {
  const navigation = useNavigation()
  const { width } = useWindowDimensions()
  const { collapsed, toggle } = useSidebar()
  const showMeta = width >= 640

  const onMenuPress = () => {
    if (width < 768) {
      navigation.dispatch(DrawerActions.openDrawer())
      return
    }
    toggle()
  }

  return (
    <View style={[styles.bar, width >= 640 ? styles.barWide : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={width >= 768 ? (collapsed ? 'Tampilkan sidebar' : 'Sembunyikan sidebar') : 'Buka menu navigasi'}
        onPress={onMenuPress}
        style={({ pressed }) => [styles.menuButton, pressed ? styles.menuPressed : null]}
        hitSlop={4}
      >
        <PanelLeft size={20} color={colors.slate600} />
      </Pressable>
      <View style={styles.heading}>
        <View style={styles.breadcrumbRow}>
          <Text style={styles.breadcrumb}>Workflow ERP</Text>
          <Text style={styles.breadcrumb}>/</Text>
          <Text style={[styles.breadcrumb, styles.breadcrumbActive]} numberOfLines={1}>
            {breadcrumb ?? title}
          </Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <View style={styles.right}>
        {meta && showMeta ? <Text style={styles.meta}>{meta}</Text> : null}
        {online ? <Badge label="Online" tone="online" /> : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    paddingHorizontal: space(4),
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  barWide: {
    paddingHorizontal: space(6),
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -space(2),
  },
  menuPressed: {
    backgroundColor: colors.slate100,
  },
  heading: {
    flex: 1,
    minWidth: 0,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
  },
  breadcrumb: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.slate500,
  },
  breadcrumbActive: {
    fontFamily: fonts.medium,
    color: colors.slate900,
    flexShrink: 1,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    letterSpacing: -0.45,
    color: colors.slate900,
    lineHeight: 28,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.slate500,
  },
})
