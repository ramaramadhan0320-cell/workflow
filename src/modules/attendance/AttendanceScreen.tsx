import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2 } from 'lucide-react-native'
import { Badge, type BadgeTone } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { DataTable } from '../../components/DataTable'
import { TopBar } from '../../components/TopBar'
import { type AttendanceLog, type AttendanceStatus } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapAttendance } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

const statusTone: Record<AttendanceStatus, BadgeTone> = {
  Hadir: 'online',
  Izin: 'pending',
  Sakit: 'danger',
}

export default function AttendanceScreen() {
  const [logs, setLogs] = useState<AttendanceLog[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const today = new Date().toISOString().slice(0, 10)
  const todayLog = logs.find((log) => log.date === today)

  useEffect(() => {
    let cancelled = false
    api.attendance().then(
      (response) => {
        if (!cancelled) setLogs(response.data.map(mapAttendance))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const record = async (status: AttendanceStatus) => {
    try {
      await api.submitAttendance(status.toLowerCase())
      setLogs((prev) => {
        const existing = prev.find((log) => log.date === today)
        if (existing) return prev.map((log) => (log.date === today ? { ...log, status } : log))
        const nextId = prev.length ? Math.max(...prev.map((log) => log.id)) + 1 : 1
        return [{ id: nextId, date: today, status }, ...prev]
      })
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Attendance" meta={`${logs.length} logs`} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
        <Card style={styles.card}>
          <CardHeader title="Absensi Hari Ini" bleed />
          {todayLog ? (
            <View style={styles.recorded} accessibilityRole="summary">
              <CheckCircle2 size={18} color={colors.emerald600} />
              <Text style={styles.recordedText}>
                Absensi hari ini sudah tercatat: <Text style={styles.recordedStatus}>{todayLog.status}</Text>
              </Text>
            </View>
          ) : (
            <View style={styles.actionRow}>
              <Button label="Absen Hadir" onPress={() => record('Hadir')} style={styles.actionPrimary} />
              <Button label="Izin" variant="outline" onPress={() => record('Izin')} style={styles.actionHalf} />
              <Button label="Sakit" variant="outline" onPress={() => record('Sakit')} style={styles.actionHalf} />
            </View>
          )}
        </Card>

        <Card style={styles.listCard}>
          <CardHeader title="Riwayat Kehadiran" bleed={false} />
          <DataTable
            columns={[
              {
                key: 'date',
                header: 'Tanggal',
                width: 140,
                mobile: 'primary',
                render: (log) => <Text style={styles.cellText}>{log.date}</Text>,
              },
              {
                key: 'status',
                header: 'Status',
                width: 120,
                mobile: 'badge',
                render: (log) => <Badge label={log.status} tone={statusTone[log.status]} />,
              },
            ]}
            rows={logs}
            keyExtractor={(log) => String(log.id)}
            emptyText="Belum ada riwayat kehadiran."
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
    gap: space(3),
  },
  notice: {
    backgroundColor: colors.red50,
    borderWidth: 1,
    borderColor: colors.red200,
    borderRadius: radius.lg,
    paddingHorizontal: space(3),
    paddingVertical: space(2),
  },
  noticeText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.red700,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.slate900,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(2),
  },
  actionPrimary: {
    flexGrow: 2,
  },
  actionHalf: {
    flexGrow: 1,
  },
  recorded: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space(2),
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald200,
    borderRadius: radius.lg,
    padding: space(3),
  },
  recordedText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.emerald700,
  },
  recordedStatus: {
    fontFamily: fonts.semibold,
  },
  listCard: {
    paddingHorizontal: 0,
    paddingVertical: space(4),
    gap: space(4),
    overflow: 'hidden',
  },
  cellText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate600,
  },
})
