import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Construction } from 'lucide-react-native'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TopBar } from '../../../components/TopBar'
import { findMenuItem } from '../../../navigation/menu'
import { moduleScreens } from '../../../modules/registry'
import { colors, fonts, radius, space } from '../../../theme'

export default function ModuleScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const router = useRouter()
  const item = slug ? findMenuItem(slug) : undefined
  const Icon = item?.icon
  const ModuleComponent = slug ? moduleScreens[slug] : undefined

  if (ModuleComponent) return <ModuleComponent />

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title={item?.label ?? 'Modul'} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.card}>
          <View style={styles.iconCircle}>
            {Icon ? (
              <Icon size={24} color={colors.slate600} />
            ) : (
              <Construction size={24} color={colors.slate600} />
            )}
          </View>
          <Badge label="Coming soon" tone="neutral" />
          <Text style={styles.cardTitle}>
            {item ? `${item.label} belum tersedia di aplikasi mobile` : 'Modul tidak ditemukan'}
          </Text>
          <Text style={styles.cardBody}>
            {item
              ? 'Halaman ini sudah ada di versi web. Versi mobile-nya sedang dikerjakan, sementara kamu bisa kembali ke dashboard.'
              : 'Menu yang kamu buka tidak dikenal. Kembali ke dashboard untuk memilih modul lain.'}
          </Text>
          <Button label="Kembali ke Dashboard" onPress={() => router.replace('/dashboard')} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  content: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    padding: space(4),
    gap: space(6),
  },
  card: {
    alignItems: 'center',
    gap: space(3),
    paddingVertical: space(6),
    paddingHorizontal: space(5),
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.slate900,
    textAlign: 'center',
  },
  cardBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: space(1),
  },
})
