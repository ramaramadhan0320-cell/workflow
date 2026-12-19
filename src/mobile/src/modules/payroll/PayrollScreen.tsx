import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2 } from 'lucide-react-native'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { MetricCard } from '../../components/MetricCard'
import { TopBar } from '../../components/TopBar'
import { type PayrollSummary } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapPayroll } from '../../api/mappers'
import { api } from '../../api/services'
import { formatRupiah } from '../../utils/currency'
import { colors, fonts, radius, space } from '../../theme'

const EMPTY_SUMMARY: PayrollSummary = {
  period: '-',
  payoutDate: '-',
  bank: null,
  accountNumber: null,
  baseSalary: 0,
  bonus: 0,
  cashbon: 0,
  attendanceDeduction: 0,
  sakitDays: 0,
  izinDays: 0,
}

export default function PayrollScreen() {
  const { width } = useWindowDimensions()
  const wide = width >= 640
  const metricBasis = width >= 1024 ? '18%' : width >= 640 ? '47%' : '100%'
  const [summary, setSummary] = useState<PayrollSummary>(EMPTY_SUMMARY)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const net = summary.baseSalary + summary.bonus - summary.cashbon - summary.attendanceDeduction

  useEffect(() => {
    let cancelled = false
    api.payrollSummary().then(
      (response) => {
        if (!cancelled) setSummary(mapPayroll(response.data))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const sendSlip = async () => {
    setSending(true)
    try {
      await api.sendPayrollSlip()
      setSent(true)
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setSending(false)
      setConfirming(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Payroll & Slip Gaji" meta={`Jadwal cair: ${summary.payoutDate}`} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <Card style={[styles.card, wide ? styles.cardWide : null]}>
          <View style={styles.infoText}>
            <Text style={styles.accountLine}>
              Rekening Pencairan: {summary.bank ? `${summary.bank} (${summary.accountNumber})` : '- (-)'}
            </Text>
            <Text style={styles.scheduleLine}>
              Jadwal pencairan bulan ini: {summary.payoutDate} · Sakit: {summary.sakitDays} hr · Izin/Alfa:{' '}
              {summary.izinDays} hr
            </Text>
          </View>
          {sent ? (
            <View style={styles.sentRow} accessibilityRole="alert">
              <CheckCircle2 size={16} color={colors.emerald700} />
              <Text style={styles.sentText}>Slip gaji sudah dikirim ke antrean verifikasi.</Text>
            </View>
          ) : (
            <Button label="Kirim Slip Gaji" onPress={() => setConfirming(true)} loading={sending} />
          )}
        </Card>

        <View style={styles.metricGrid}>
          <MetricCard label="Gaji Pokok" value={formatRupiah(summary.baseSalary)} style={{ flexBasis: metricBasis }} />
          <MetricCard label="Bonus (Bulan Ini)" value={`+ ${formatRupiah(summary.bonus)}`} tone="income" style={{ flexBasis: metricBasis }} />
          <MetricCard label="Cashbon" value={`- ${formatRupiah(summary.cashbon)}`} tone="expense" style={{ flexBasis: metricBasis }} />
          <MetricCard
            label="Pot. Kehadiran"
            value={`- ${formatRupiah(summary.attendanceDeduction)}`}
            tone="expense"
            style={{ flexBasis: metricBasis }}
          />
          <MetricCard label="Gaji Bersih (THP)" value={formatRupiah(net)} style={{ flexBasis: metricBasis }} />
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirming}
        title="Kirim slip gaji?"
        message="Slip gaji periode ini akan dikirim ke antrean verifikasi payment."
        confirmLabel="Kirim"
        onConfirm={sendSlip}
        onCancel={() => setConfirming(false)}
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
    gap: space(3),
  },
  cardWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  infoText: {
    gap: 2,
    flexShrink: 1,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(4),
  },
  accountLine: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate800,
  },
  scheduleLine: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.slate500,
  },
  sentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald200,
    borderRadius: radius.lg,
    padding: space(2.5),
  },
  sentText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.emerald700,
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
})
