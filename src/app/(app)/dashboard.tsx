import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { AlertCircle, Megaphone, Package, SquareCheckBig, Users } from 'lucide-react-native'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { StatCard } from '../../components/StatCard'
import { TopBar } from '../../components/TopBar'
import { statusTone } from '../../components/TaskStatusBadge'
import type { DashboardData } from '../../data/mock'
import { fetchDashboardData } from '../../api/dashboard'
import { colors, fonts, radius, space } from '../../theme'

type DashboardState =
  | { status: 'loading' }
  | { status: 'ready'; data: DashboardData }
  | { status: 'error' }

export default function DashboardScreen() {
  const router = useRouter()
  const { width } = useWindowDimensions()
  // Reference grid: 1 column on phones, 2 from sm, 4 from lg.
  const statBasis = width >= 1024 ? '23%' : width >= 640 ? '47%' : '100%'
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await fetchDashboardData()
      setState({ status: 'ready', data })
    } catch {
      setState({ status: 'error' })
    }
  }, [])

  const retry = useCallback(async () => {
    setState({ status: 'loading' })
    await load()
  }, [load])

  const refresh = useCallback(async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }, [load])

  useEffect(() => {
    let cancelled = false
    fetchDashboardData().then(
      (data) => {
        if (!cancelled) setState({ status: 'ready', data })
      },
      () => {
        if (!cancelled) setState({ status: 'error' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const openTasks = () => router.navigate('/module/task-management')
  const openAnnouncements = () => router.navigate('/module/announcements')

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Executive Dashboard" meta="Ringkasan operasional real-time" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.slate500} />
        }
        showsVerticalScrollIndicator={false}
      >
        {state.status === 'loading' ? <LoadingBlock /> : null}

        {state.status === 'error' ? (
          <Card style={styles.errorCard}>
            <View style={styles.errorIcon}>
              <AlertCircle size={22} color={colors.red600} />
            </View>
            <Text style={styles.errorTitle}>Gagal memuat ringkasan</Text>
            <Text style={styles.errorDescription}>
              Data dashboard tidak bisa diambil saat ini. Periksa koneksi lalu coba lagi.
            </Text>
            <Button label="Coba lagi" onPress={retry} variant="outline" />
          </Card>
        ) : null}

        {state.status === 'ready' ? (
          <View style={styles.ready}>
            <View style={styles.statGrid}>
              <StatCard
                label="Total Tasks"
                value={state.data.stats.totalTasks}
                icon={SquareCheckBig}
                tint="blue"
                onPress={openTasks}
                style={{ flexBasis: statBasis }}
              />
              <StatCard
                label="Active Employees"
                value={state.data.stats.activeEmployees}
                icon={Users}
                tint="emerald"
                onPress={() => router.navigate('/module/users-roles')}
                style={{ flexBasis: statBasis }}
              />
              <StatCard
                label="Announcements"
                value={state.data.stats.announcements}
                icon={Megaphone}
                tint="amber"
                onPress={openAnnouncements}
                style={{ flexBasis: statBasis }}
              />
              <StatCard
                label="Warehouse Items"
                value={state.data.stats.warehouseItems}
                icon={Package}
                tint="violet"
                onPress={() => router.navigate('/module/warehouse')}
                style={{ flexBasis: statBasis }}
              />
            </View>

            <Card style={styles.listCard}>
              <CardHeader
                title="Recent Tasks"
                actionLabel="View all"
                actionAccessibilityLabel="Lihat semua task"
                onAction={openTasks}
                bleed={false}
              />
              <View>
                {state.data.tasks.map((task, index) => (
                  <View
                    key={task.id}
                    style={[styles.taskRow, index > 0 ? styles.taskDivider : null]}
                  >
                    <View style={styles.taskText}>
                      <Text style={styles.taskName} numberOfLines={1}>
                        {task.name}
                      </Text>
                      <Text style={styles.taskMeta}>{task.consumer}</Text>
                    </View>
                    <Badge label={task.status} tone={statusTone(task.status)} />
                  </View>
                ))}
              </View>
            </Card>

            <Card style={styles.listCard}>
              <CardHeader
                title="Latest Announcements"
                actionLabel="View all"
                actionAccessibilityLabel="Lihat semua pengumuman"
                onAction={openAnnouncements}
                bleed={false}
              />
              {state.data.announcements.length === 0 ? (
                <Text style={styles.emptyText}>Belum ada pengumuman.</Text>
              ) : (
                <View>
                  {state.data.announcements.map((post, index) => (
                    <View
                      key={post.id}
                      style={[styles.announcementRow, index > 0 ? styles.taskDivider : null]}
                    >
                      <Text style={styles.announcementTitle}>{post.title}</Text>
                      <Text style={styles.announcementDate}>{post.date}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Card>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

function LoadingBlock() {
  return (
    <View style={styles.ready} accessible accessibilityLabel="Memuat ringkasan dashboard">
      <View style={styles.statGrid}>
        {[0, 1, 2, 3].map((key) => (
          <View key={key} style={styles.skeletonStat} />
        ))}
      </View>
      <View style={styles.skeletonCard}>
        <ActivityIndicator size="small" color={colors.slate400} />
        <Text style={styles.skeletonText}>Memuat ringkasan...</Text>
      </View>
    </View>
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
  },
  ready: {
    gap: space(6),
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(4),
  },
  skeletonStat: {
    minHeight: 108,
    borderRadius: radius.xl,
    backgroundColor: colors.slate200,
    opacity: 0.6,
  },
  skeletonCard: {
    minHeight: 120,
    borderRadius: radius.xl,
    backgroundColor: colors.slate200,
    opacity: 0.6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(3),
  },
  skeletonText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.slate500,
  },
  listCard: {
    paddingHorizontal: 0,
    paddingVertical: space(4),
    gap: space(4),
    overflow: 'hidden',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(3),
    paddingHorizontal: space(5),
    paddingVertical: space(3),
  },
  taskDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  taskText: {
    flex: 1,
    minWidth: 0,
  },
  taskName: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate900,
  },
  taskMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.slate500,
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate500,
    textAlign: 'center',
    paddingHorizontal: space(5),
    paddingVertical: space(8),
  },
  announcementRow: {
    paddingHorizontal: space(5),
    paddingVertical: space(3),
    gap: 2,
  },
  announcementTitle: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate900,
  },
  announcementDate: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.slate500,
  },
  errorCard: {
    alignItems: 'center',
    gap: space(2),
    paddingVertical: space(6),
  },
  errorIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.red50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.slate900,
  },
  errorDescription: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: colors.slate500,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: space(2),
  },
})
