import { useState } from 'react'
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { TopBar } from '../../components/TopBar'
import { colors, fonts, space } from '../../theme'

// The reference deployment has no gateway URL configured, so discovery can
// only ever report offline until IOT_GATEWAY_URL exists.

export default function IotHubScreen() {
  const { width } = useWindowDimensions()
  const wide = width >= 640
  const [checking, setChecking] = useState(false)
  const [lastChecked, setLastChecked] = useState<string | null>(null)

  const refreshDiscovery = async () => {
    setChecking(true)
    await new Promise((resolve) => setTimeout(resolve, 700))
    setChecking(false)
    setLastChecked(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    )
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="IoT Gateway Discovery" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={[styles.card, wide ? styles.cardWide : null]}>
          <View style={styles.infoText}>
            <Text style={styles.message}>IOT_GATEWAY_URL belum dikonfigurasi di .env</Text>
            <View style={styles.statusRow}>
              <Badge label="offline" tone="danger" />
              {lastChecked ? <Text style={styles.lastChecked}>Terakhir dicek pukul {lastChecked}</Text> : null}
            </View>
          </View>
          <Button
            label="Refresh Discovery"
            onPress={refreshDiscovery}
            loading={checking}
            variant="outline"
            style={styles.refreshButton}
          />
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
    paddingBottom: space(8),
    gap: space(6),
  },
  card: {
    alignItems: 'flex-start',
    gap: space(3),
    paddingVertical: space(4),
    paddingHorizontal: space(4),
  },
  cardWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  infoText: {
    gap: space(1),
    flexShrink: 1,
  },
  message: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate800,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
  },
  lastChecked: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.slate500,
  },
  refreshButton: {
    alignSelf: 'stretch',
  },
})
