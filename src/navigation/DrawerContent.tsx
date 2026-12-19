import { useRouter } from 'expo-router'
import { Sidebar } from './Sidebar'

// Structural subset of the drawer's props: expo-router ships its own
// react-navigation fork, so importing the upstream prop type conflicts.
interface DrawerContentProps {
  navigation: { closeDrawer: () => void }
}

export function DrawerContent({ navigation }: DrawerContentProps) {
  const router = useRouter()
  return (
    <Sidebar
      onNavigate={(path) => {
        navigation.closeDrawer()
        router.navigate(path)
      }}
    />
  )
}
