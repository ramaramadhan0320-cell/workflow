import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePathname, useRouter } from 'expo-router'
import { LogOut } from 'lucide-react-native'
import { BrandMark } from '../components/BrandMark'
import { useAuth } from '../auth/AuthContext'
import { menuSections } from './menu'
import { colors, fonts, radius, space } from '../theme'

interface SidebarProps {
  onNavigate: (path: string) => void
}

// The dark rail from the reference sidebar. Shared by the mobile drawer and
// the collapsible desktop shell.
export function Sidebar({ onNavigate }: SidebarProps) {
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const router = useRouter()
  const { user, signOut } = useAuth()

  const pathFor = (slug: string) => (slug === 'dashboard' ? '/dashboard' : `/module/${slug}`)
  const isActive = (slug: string) => pathname === pathFor(slug)

  const handleSignOut = () => {
    signOut()
    router.replace('/login')
  }

  return (
    <View style={styles.sheet}>
      <View style={[styles.header, { paddingTop: insets.top + space(4) }]}>
        <BrandMark subtitle="Enterprise Operations" onDark />
      </View>

      <ScrollView contentContainerStyle={styles.menu} showsVerticalScrollIndicator={false}>
        {menuSections.map((section) => (
          <View key={section.label} style={styles.section}>
            <Text style={styles.sectionLabel}>{section.label}</Text>
            {section.items.map((item) => {
              const active = isActive(item.slug)
              const Icon = item.icon
              return (
                <Pressable
                  key={item.slug}
                  accessibilityRole="button"
                  accessibilityLabel={item.built ? item.label : `${item.label}, segera hadir`}
                  accessibilityState={{ selected: active }}
                  onPress={() => onNavigate(pathFor(item.slug))}
                  hitSlop={{ top: 2, bottom: 2 }}
                  style={({ pressed }) => [
                    styles.item,
                    active ? styles.itemActive : null,
                    pressed ? styles.itemPressed : null,
                  ]}
                >
                  <Icon
                    size={17}
                    color={active ? colors.blue400 : colors.slate400}
                    strokeWidth={active ? 2.2 : 2}
                  />
                  <Text style={[styles.itemLabel, active ? styles.itemLabelActive : null]}>{item.label}</Text>
                  {item.built ? null : <Text style={styles.soon}>Soon</Text>}
                </Pressable>
              )
            })}
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space(3) }]}>
        <View style={styles.userRow}>
          <View style={styles.userAvatar}>
            <Text style={styles.userInitials}>{user?.initials ?? '?'}</Text>
          </View>
          <View style={styles.userText}>
            <Text style={styles.userName}>{user?.username ?? '-'}</Text>
            <Text style={styles.userRole}>{user?.role ?? '-'}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign Out"
          onPress={handleSignOut}
          style={({ pressed }) => [styles.signOut, pressed ? styles.signOutPressed : null]}
        >
          <LogOut size={16} color={colors.slate300} />
          <Text style={styles.signOutLabel}>Sign Out</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    backgroundColor: colors.slate950,
    borderRightWidth: 1,
    borderRightColor: colors.slate800,
  },
  header: {
    paddingHorizontal: space(5),
    paddingBottom: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.slate800,
  },
  menu: {
    paddingVertical: space(3),
    paddingHorizontal: space(3),
  },
  section: {
    marginBottom: space(5),
    gap: space(0.5),
  },
  sectionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.slate400,
    paddingHorizontal: space(3),
    marginBottom: space(1),
  },
  item: {
    minHeight: 40,
    borderRadius: radius.md,
    paddingHorizontal: space(3),
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2.5),
  },
  itemActive: {
    backgroundColor: colors.slate800,
  },
  itemPressed: {
    backgroundColor: colors.slate900,
  },
  itemLabel: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate300,
  },
  itemLabelActive: {
    color: colors.white,
  },
  soon: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.slate300,
    backgroundColor: colors.slate800,
    borderRadius: radius.full,
    paddingHorizontal: space(2),
    paddingVertical: 2,
    overflow: 'hidden',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.slate800,
    paddingHorizontal: space(3),
    paddingTop: space(3),
    gap: space(2),
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2.5),
    backgroundColor: colors.slate900,
    borderRadius: radius.md,
    paddingHorizontal: space(3),
    paddingVertical: space(2),
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: 'rgba(21, 93, 252, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInitials: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.blue400,
  },
  userText: {
    flexShrink: 1,
    minWidth: 0,
  },
  userName: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.white,
  },
  userRole: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.slate400,
    textTransform: 'capitalize',
  },
  signOut: {
    minHeight: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    paddingHorizontal: space(2.5),
  },
  signOutPressed: {
    backgroundColor: colors.slate900,
  },
  signOutLabel: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate300,
  },
})
