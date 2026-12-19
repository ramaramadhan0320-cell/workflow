import { useCallback, useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { TopBar } from '../../components/TopBar'
import { errorMessage } from '../../api/client'
import { api, type ApiIotDevice } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

export default function IotHubScreen() {
  const { width } = useWindowDimensions()
  const wide = width >= 640
  const [checking, setChecking] = useState(false)
  const [lastChecked, setLastChecked] = useState<string | null>(null)
  const [online, setOnline] = useState<boolean | null>(null)
  const [devices, setDevices] = useState<ApiIotDevice[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [sendingCommand, setSendingCommand] = useState<string | null>(null)

  const applyDevices = useCallback((response: Awaited<ReturnType<typeof api.iotDevices>>) => {
    setOnline(response.online)
    setDevices(response.devices)
    setError(response.error ?? null)
    setLastChecked(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    )
  }, [])

  const applyError = useCallback((err: unknown) => {
    setOnline(false)
    setDevices([])
    setError(errorMessage(err))
    setLastChecked(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    )
  }, [])

  useEffect(() => {
    let cancelled = false
    api.iotDevices().then(
      (response) => {
        if (!cancelled) applyDevices(response)
      },
      (err) => {
        if (!cancelled) applyError(err)
      },
    )
    return () => {
      cancelled = true
    }
  }, [applyDevices, applyError])

  const refreshDiscovery = useCallback(async () => {
    setChecking(true)
    try {
      applyDevices(await api.iotDevices())
    } catch (err) {
      applyError(err)
    } finally {
      setChecking(false)
    }
  }, [applyDevices, applyError])

  const sendCommand = async (device: ApiIotDevice, command: string) => {
    setSendingCommand(`${device.device_id}:${command}`)
    try {
      const response = await api.sendIotCommand(device.device_id, command)
      setNotice(response.message ?? `Command ${command} dikirim ke ${device.name}.`)
    } catch (err) {
      setNotice(errorMessage(err))
    } finally {
      setSendingCommand(null)
    }
  }

  const statusLabel = online === null ? 'unknown' : online ? 'online' : 'offline'
  const statusTone = online === null ? 'neutral' : online ? 'online' : 'danger'
  const message =
    online === null
      ? 'Menghubungi gateway IoT...'
      : online
        ? 'Gateway IoT terhubung.'
        : error ?? 'Gateway IoT tidak dapat dijangkau.'

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="IoT Gateway Discovery" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <Card style={[styles.card, wide ? styles.cardWide : null]}>
          <View style={styles.infoText}>
            <Text style={styles.message}>{message}</Text>
            <View style={styles.statusRow}>
              <Badge label={statusLabel} tone={statusTone} />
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

        <Card style={styles.card}>
          <CardHeader title={`Perangkat Terdeteksi (${devices.length})`} bleed />
          {devices.length === 0 ? (
            <Text style={styles.emptyText}>Belum ada perangkat yang terdeteksi.</Text>
          ) : (
            devices.map((device, index) => (
              <View key={device.device_id} style={[styles.deviceRow, index > 0 ? styles.deviceDivider : null]}>
                <View style={styles.deviceInfo}>
                  <Text style={styles.deviceName}>{device.name}</Text>
                  <Text style={styles.deviceMeta}>
                    {device.device_id} · {device.adapter} · {device.mode}
                  </Text>
                </View>
                {device.actions.length > 0 ? (
                  <View style={styles.deviceActions}>
                    {device.actions.map((action) => (
                      <Button
                        key={action.command}
                        label={action.label}
                        size="sm"
                        variant="outline"
                        onPress={() => sendCommand(device, action.command)}
                        loading={sendingCommand === `${device.device_id}:${action.command}`}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            ))
          )}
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
  notice: {
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald200,
    borderRadius: radius.lg,
    paddingHorizontal: space(3),
    paddingVertical: space(2),
  },
  noticeText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.emerald700,
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate500,
    textAlign: 'center',
    paddingVertical: space(6),
  },
  deviceRow: {
    gap: space(2),
    paddingVertical: space(2.5),
  },
  deviceDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  deviceInfo: {
    gap: 2,
  },
  deviceName: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate900,
  },
  deviceMeta: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.slate500,
  },
  deviceActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(2),
  },
})
