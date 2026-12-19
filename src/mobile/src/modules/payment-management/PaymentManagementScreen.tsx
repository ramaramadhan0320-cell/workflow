import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Check, Trash2 } from 'lucide-react-native'
import { Badge, type BadgeTone } from '../../components/Badge'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable } from '../../components/DataTable'
import { TopBar } from '../../components/TopBar'
import { type PaymentSlip, type SlipStatus } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapPaymentSlip } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

const statusTone: Record<SlipStatus, BadgeTone> = {
  acc: 'online',
  submitted: 'pending',
  rejected: 'danger',
  flushed: 'danger',
}

export default function PaymentManagementScreen() {
  const [slips, setSlips] = useState<PaymentSlip[]>([])
  const [target, setTarget] = useState<PaymentSlip | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.paymentSlips().then(
      (response) => {
        if (!cancelled) setSlips(response.data.map(mapPaymentSlip))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const approve = async (slip: PaymentSlip) => {
    try {
      await api.accSlip(slip.id)
      setSlips((prev) => prev.map((entry) => (entry.id === slip.id ? { ...entry, status: 'acc' } : entry)))
      setNotice(`Slip ${slip.storageKey} disetujui.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const flush = async () => {
    if (!target) return
    try {
      await api.flushSlip(target.id)
      setSlips((prev) => prev.filter((slip) => slip.id !== target.id))
      setNotice(`Slip ${target.storageKey} di-flush.`)
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setTarget(null)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Payment Management" meta={`${slips.length} slips`} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
        <Card style={styles.card}>
          <CardHeader title={`Antrean Verifikasi Slip Gaji (${slips.length})`} bleed={false} />
          <DataTable
            columns={[
              {
                key: 'file',
                header: 'File / Storage Key',
                width: 240,
                mobile: 'primary',
                render: (slip) => (
                  <Text style={styles.fileKey} numberOfLines={1}>
                    {slip.storageKey}
                  </Text>
                ),
              },
              {
                key: 'user',
                header: 'User ID',
                width: 90,
                mobile: 'meta',
                render: (slip) => <Text style={styles.cellText}>#{slip.userId}</Text>,
              },
              {
                key: 'status',
                header: 'Status',
                width: 130,
                mobile: 'badge',
                render: (slip) => <Badge label={slip.status} tone={statusTone[slip.status] ?? 'neutral'} />,
              },
              {
                key: 'actions',
                header: 'Actions',
                width: 160,
                mobile: 'actions',
                render: (slip) => (
                  <View style={styles.actionsCell}>
                    {slip.status === 'submitted' ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Acc slip ${slip.storageKey}`}
                        onPress={() => approve(slip)}
                        style={({ pressed }) => [styles.accButton, pressed ? styles.accPressed : null]}
                      >
                        <Check size={12} color={colors.emerald700} />
                        <Text style={styles.accLabel}>Acc</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Flush slip ${slip.storageKey}`}
                      onPress={() => setTarget(slip)}
                      style={({ pressed }) => [styles.flushButton, pressed ? styles.flushPressed : null]}
                    >
                      <Trash2 size={12} color={colors.red600} />
                      <Text style={styles.flushLabel}>Flush</Text>
                    </Pressable>
                  </View>
                ),
              },
            ]}
            rows={slips}
            keyExtractor={(slip) => String(slip.id)}
            emptyText="Antrean verifikasi kosong."
          />
        </Card>
      </ScrollView>

      <ConfirmDialog
        visible={target !== null}
        title="Flush slip gaji?"
        message={target ? `Slip ${target.storageKey} akan dihapus dari antrean verifikasi.` : ''}
        confirmLabel="Flush"
        destructive
        onConfirm={flush}
        onCancel={() => setTarget(null)}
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
  card: {
    paddingHorizontal: 0,
    paddingVertical: space(4),
    gap: space(4),
    overflow: 'hidden',
  },
  fileKey: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.slate900,
  },
  cellText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate600,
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
  actionsCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
  },
  accButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2.5),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.emerald200,
    backgroundColor: colors.white,
  },
  accPressed: {
    backgroundColor: colors.emerald50,
  },
  accLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.emerald700,
  },
  flushButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2.5),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.red200,
    backgroundColor: colors.white,
  },
  flushPressed: {
    backgroundColor: colors.red50,
  },
  flushLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.red600,
  },
})
