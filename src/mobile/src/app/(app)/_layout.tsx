import { useMemo, useState } from 'react'
import { Redirect } from 'expo-router'
import { Drawer } from 'expo-router/drawer'
import { useWindowDimensions } from 'react-native'
import { DrawerContent } from '../../navigation/DrawerContent'
import { DesktopShell } from '../../navigation/DesktopShell'
import { SidebarContext } from '../../navigation/SidebarContext'
import { useAuth } from '../../auth/AuthContext'
import { colors } from '../../theme'

export default function AppLayout() {
  const { user, initializing } = useAuth()
  const { width } = useWindowDimensions()
  const [collapsed, setCollapsed] = useState(false)
  const sidebar = useMemo(
    () => ({ collapsed, toggle: () => setCollapsed((value) => !value) }),
    [collapsed],
  )

  if (initializing) return null
  if (!user) return <Redirect href="/login" />

  return (
    <SidebarContext.Provider value={sidebar}>
      {width >= 768 ? (
        <DesktopShell />
      ) : (
        <Drawer
          drawerContent={(props) => <DrawerContent {...props} />}
          screenOptions={{
            headerShown: false,
            drawerType: 'front',
            drawerStyle: { width: 280, backgroundColor: colors.slate950 },
            overlayColor: 'rgba(2, 6, 24, 0.6)',
          }}
        >
          <Drawer.Screen name="dashboard" options={{ title: 'Dashboard' }} />
          <Drawer.Screen
            name="module/[slug]"
            options={{ title: 'Modul', drawerItemStyle: { display: 'none' } }}
          />
        </Drawer>
      )}
    </SidebarContext.Provider>
  )
}
