import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2, ChevronDown, CreditCard, Trash2, X } from 'lucide-react-native'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable } from '../../components/DataTable'
import { Field } from '../../components/Field'
import { OptionSheet } from '../../components/OptionSheet'
import { TopBar } from '../../components/TopBar'
import { taskStatuses, type Task, type TaskStatus } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapTask, taskStatusToApi } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

type PendingAction = { kind: 'delete'; task: Task } | null

const paymentMethods = ['transfer', 'cash', 'e-wallet'] as const
type PaymentMethod = (typeof paymentMethods)[number]

export default function TaskManagementScreen() {
  const { width } = useWindowDimensions()
  const wide = width >= 640
  const [tasks, setTasks] = useState<Task[]>([])
  const [name, setName] = useState('')
  const [consumer, setConsumer] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [statusTarget, setStatusTarget] = useState<Task | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)
  const [paymentTarget, setPaymentTarget] = useState<Task | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer')
  const [methodSheet, setMethodSheet] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.tasks().then(
      (response) => {
        if (!cancelled) setTasks(response.data.map(mapTask))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const addTask = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Nama task wajib diisi.')
      return
    }
    try {
      const response = await api.createTask(trimmed, consumer.trim())
      const created = mapTask(response.data)
      setTasks((prev) => [created, ...prev])
      setName('')
      setConsumer('')
      setNameError(null)
      setNotice(`Task #${created.id} ditambahkan.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const updateStatus = async (id: number, status: TaskStatus) => {
    try {
      await api.updateTaskStatus(id, taskStatusToApi(status))
      setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, status } : task)))
      setNotice(`Status task #${id} diubah ke ${status}.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const confirmAction = async () => {
    if (!pendingAction) return
    try {
      await api.deleteTask(pendingAction.task.id)
      setTasks((prev) => prev.filter((task) => task.id !== pendingAction.task.id))
      setNotice(`Task #${pendingAction.task.id} dihapus.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
    setPendingAction(null)
  }

  const submitPayment = async () => {
    if (!paymentTarget) return
    const amount = Number(paymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice('Nominal pembayaran harus lebih dari 0.')
      return
    }
    try {
      const response = await api.storePayment({
        task_id: paymentTarget.id,
        amount,
        payment_method: paymentMethod,
        status: 'paid',
      })
      setTasks((prev) =>
        prev.map((task) =>
          task.id === paymentTarget.id ? { ...task, paymentConfirmed: true, status: 'Proses' } : task,
        ),
      )
      setNotice(response.message ?? `Pembayaran task #${paymentTarget.id} tercatat.`)
      setPaymentTarget(null)
      setPaymentAmount('')
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Task Management" meta={`${tasks.length} records`} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <CheckCircle2 size={16} color={colors.emerald700} />
            <Text style={styles.noticeText}>{notice}</Text>
            <Pressable
              onPress={() => setNotice(null)}
              accessibilityRole="button"
              accessibilityLabel="Tutup notifikasi"
              style={styles.noticeClose}
            >
              <X size={14} color={colors.emerald700} />
            </Pressable>
          </View>
        ) : null}

        <Card style={styles.formCard}>
          <CardHeader title="Tambah Task Baru" bleed />
          <View style={[styles.formRow, wide ? styles.formRowWide : null]}>
            <View style={styles.formField}>
              <Field
                label="Nama task"
                hideLabel
                value={name}
                onChangeText={(value) => {
                  setName(value)
                  setNameError(null)
                }}
                placeholder="Nama task..."
                error={nameError}
                returnKeyType="next"
              />
            </View>
            <View style={styles.formField}>
              <Field
                label="Consumer / Klien"
                hideLabel
                value={consumer}
                onChangeText={setConsumer}
                placeholder="Consumer / Klien (opsional)"
                returnKeyType="done"
                onSubmitEditing={addTask}
              />
            </View>
            <Button label="Tambah" onPress={addTask} />
          </View>
        </Card>

        {paymentTarget ? (
          <Card style={styles.formCard}>
            <CardHeader title={`Konfirmasi Pembayaran Task #${paymentTarget.id}`} bleed />
            <View style={[styles.formRow, wide ? styles.formRowWide : null]}>
              <View style={styles.formField}>
                <Field
                  label="Nominal pembayaran"
                  hideLabel
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  placeholder="Nominal pembayaran..."
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.formField}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Metode pembayaran, sekarang ${paymentMethod}`}
                  onPress={() => setMethodSheet(true)}
                  style={styles.statusButton}
                >
                  <Text style={styles.statusText}>{paymentMethod}</Text>
                  <ChevronDown size={14} color={colors.slate400} />
                </Pressable>
              </View>
              <Button label="Bayar" onPress={submitPayment} />
              <Button label="Batal" variant="outline" onPress={() => setPaymentTarget(null)} />
            </View>
          </Card>
        ) : null}

        <Card style={styles.listCard}>
          <CardHeader title={`All Tasks (${tasks.length})`} bleed={false} />
          <DataTable
            columns={[
              {
                key: 'id',
                header: 'ID',
                width: 64,
                mobile: 'meta',
                render: (task) => <Text style={styles.cellId}>#{task.id}</Text>,
              },
              {
                key: 'name',
                header: 'Task Name',
                width: 190,
                mobile: 'primary',
                render: (task) => (
                  <Text style={styles.cellName} numberOfLines={1}>
                    {task.name}
                  </Text>
                ),
              },
              {
                key: 'consumer',
                header: 'Consumer',
                width: 120,
                mobile: 'meta',
                render: (task) => <Text style={styles.cellText}>{task.consumer}</Text>,
              },
              {
                key: 'date',
                header: 'Entry Date',
                width: 120,
                mobile: 'meta',
                render: (task) => <Text style={styles.cellText}>{task.entryDate}</Text>,
              },
              {
                key: 'status',
                header: 'Status',
                width: 170,
                mobile: 'badge',
                render: (task) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ubah status task ${task.name}, sekarang ${task.status}`}
                    onPress={() => setStatusTarget(task)}
                    style={({ pressed }) => [styles.statusButton, pressed ? styles.statusPressed : null]}
                  >
                    <Text style={styles.statusText}>{task.status}</Text>
                    <ChevronDown size={14} color={colors.slate400} />
                  </Pressable>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                width: 210,
                mobile: 'actions',
                render: (task) => (
                  <View style={styles.actionsCell}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={task.paymentConfirmed ? 'Pembayaran dikonfirmasi' : 'Konfirmasi Pembayaran'}
                      accessibilityState={{ disabled: Boolean(task.paymentConfirmed) }}
                      disabled={Boolean(task.paymentConfirmed)}
                      onPress={() => {
                        setPaymentTarget(task)
                        setPaymentAmount('')
                      }}
                      style={({ pressed }) => [
                        styles.actionOutline,
                        pressed ? styles.actionPressed : null,
                        task.paymentConfirmed ? styles.actionDisabled : null,
                      ]}
                    >
                      <CreditCard size={12} color={colors.slate600} />
                      <Text style={styles.actionOutlineText} numberOfLines={1}>
                        {task.paymentConfirmed ? 'Pembayaran dikonfirmasi' : 'Konfirmasi Pembayaran'}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus task ${task.name}`}
                      onPress={() => setPendingAction({ kind: 'delete', task })}
                      style={({ pressed }) => [styles.actionDanger, pressed ? styles.actionDangerPressed : null]}
                    >
                      <Trash2 size={12} color={colors.red600} />
                      <Text style={styles.actionDangerText}>Delete</Text>
                    </Pressable>
                  </View>
                ),
              },
            ]}
            rows={tasks}
            keyExtractor={(task) => String(task.id)}
            emptyText="Belum ada task."
          />
        </Card>
      </ScrollView>

      <OptionSheet
        visible={statusTarget !== null}
        title="Ubah status"
        options={taskStatuses}
        value={statusTarget?.status ?? null}
        onSelect={(status) => {
          if (statusTarget) updateStatus(statusTarget.id, status)
        }}
        onClose={() => setStatusTarget(null)}
      />

      <OptionSheet
        visible={methodSheet}
        title="Metode pembayaran"
        options={paymentMethods}
        value={paymentMethod}
        onSelect={(method) => {
          setPaymentMethod(method)
          setMethodSheet(false)
        }}
        onClose={() => setMethodSheet(false)}
      />

      <ConfirmDialog
        visible={pendingAction !== null}
        title={pendingAction?.kind === 'delete' ? 'Hapus task?' : 'Konfirmasi pembayaran?'}
        message={
          pendingAction?.kind === 'delete'
            ? `Task "${pendingAction.task.name}" akan dihapus dari daftar.`
            : `Tandai pembayaran untuk task "${pendingAction?.task.name ?? ''}" sudah dikonfirmasi.`
        }
        confirmLabel={pendingAction?.kind === 'delete' ? 'Hapus' : 'Konfirmasi'}
        destructive={pendingAction?.kind === 'delete'}
        onConfirm={confirmAction}
        onCancel={() => setPendingAction(null)}
      />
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
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald200,
    borderRadius: radius.lg,
    paddingHorizontal: space(3),
    paddingVertical: space(2),
  },
  noticeText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.emerald700,
  },
  noticeClose: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    gap: space(3),
  },
  formRow: {
    gap: space(3),
  },
  formRowWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  formField: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.slate900,
  },
  listCard: {
    paddingHorizontal: 0,
    paddingVertical: space(4),
    gap: space(4),
    overflow: 'hidden',
  },
  cellId: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.slate500,
  },
  cellName: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate900,
  },
  cellText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate600,
  },
  statusButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(2),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    paddingHorizontal: space(2.5),
  },
  statusPressed: {
    backgroundColor: colors.slate50,
  },
  statusText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.slate800,
  },
  actionsCell: {
    gap: space(1.5),
  },
  actionOutline: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2.5),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
  },
  actionPressed: {
    backgroundColor: colors.slate50,
  },
  actionDisabled: {
    opacity: 0.55,
  },
  actionOutlineText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.slate700,
  },
  actionDanger: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2.5),
    borderRadius: radius.lg,
  },
  actionDangerPressed: {
    backgroundColor: colors.red50,
  },
  actionDangerText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.red600,
  },
})
