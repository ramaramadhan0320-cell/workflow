import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FileDown, Trash2 } from 'lucide-react-native'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable } from '../../components/DataTable'
import { Field } from '../../components/Field'
import { MetricCard } from '../../components/MetricCard'
import { TopBar } from '../../components/TopBar'
import { type LedgerEntry, type LedgerType } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapReport } from '../../api/mappers'
import { api } from '../../api/services'
import { formatRupiah } from '../../utils/currency'
import { exportSpreadsheet } from '../../utils/exportSpreadsheet'
import type { CellValue } from '../../utils/xlsx'
import { colors, fonts, radius, space } from '../../theme'

export default function FinancialReportScreen() {
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [openingBalance, setOpeningBalance] = useState(0)
  const [manpower, setManpower] = useState({ total: 0, present: 0, sickOrLeave: 0, notCheckedIn: 0 })
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [type, setType] = useState<LedgerType>('Pengeluaran')
  const [errors, setErrors] = useState<{ name?: string; amount?: string }>({})
  const [target, setTarget] = useState<LedgerEntry | null>(null)
  const [exportNotice, setExportNotice] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.reportSummary().then(
      (response) => {
        if (cancelled) return
        setEntries(response.data.reports.map(mapReport))
        setOpeningBalance(response.data.modal_awal)
        setManpower({
          total: response.data.manpower.total,
          present: response.data.manpower.present,
          sickOrLeave: response.data.manpower.sick_or_leave,
          notCheckedIn: response.data.manpower.not_checked_in,
        })
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const today = new Date().toISOString().slice(0, 10)
  const { width } = useWindowDimensions()
  const metricBasis = width >= 1024 ? '23%' : width >= 640 ? '47%' : '100%'
  const fieldBasis = width >= 640 ? '23%' : '100%'
  const income = entries.filter((entry) => entry.type === 'Pemasukan').reduce((sum, entry) => sum + entry.amount, 0)
  const expense = entries.filter((entry) => entry.type === 'Pengeluaran').reduce((sum, entry) => sum + entry.amount, 0)
  const balance = openingBalance + income - expense

  const downloadReport = async () => {
    const rows: CellValue[][] = [
      ['Laporan Keuangan Harian', today],
      [],
      ['Modal Awal', openingBalance],
      ['Uang Masuk', income],
      ['Uang Keluar', expense],
      ['Balance Hari Ini', balance],
      [],
      ['Manpower', 'Total', 'Hadir', 'Sakit/Izin', 'Belum Absen'],
      ['', manpower.total, manpower.present, manpower.sickOrLeave, manpower.notCheckedIn],
      [],
      ['Transaksi', 'Tipe', 'Nominal'],
      ...entries.map((entry) => [entry.name, entry.type, entry.amount] as CellValue[]),
    ]
    const outcome = await exportSpreadsheet(rows, `laporan-keuangan-${today}.xlsx`)
    if (outcome === 'unavailable') setExportNotice('Berbagi file tidak tersedia di perangkat ini.')
  }

  const save = async () => {
    const nextErrors: typeof errors = {}
    const parsedAmount = Number(amount)
    if (!name.trim()) nextErrors.name = 'Nama transaksi wajib diisi.'
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) nextErrors.amount = 'Nominal harus lebih dari 0.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      const response = await api.addTransaction({
        nama_transaksi: name.trim(),
        harga: type === 'Pengeluaran' ? parsedAmount : 0,
        harga_masuk: type === 'Pemasukan' ? parsedAmount : 0,
        tipe_transaksi: type.toLowerCase(),
      })
      setEntries((prev) => [mapReport(response.data), ...prev])
      setName('')
      setAmount('')
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Financial Report (Harian)" meta={today} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.manpowerBar}>
          <Text style={styles.manpowerText}>
            Manpower ({today}):{' '}
            <Text style={styles.manpowerStrong}>{manpower.total}</Text> Total ·{' '}
            <Text style={styles.manpowerPresent}>{manpower.present} Hadir</Text> ·{' '}
            <Text style={styles.manpowerLeave}>{manpower.sickOrLeave} Sakit/Izin</Text> ·{' '}
            <Text style={styles.manpowerAbsent}>{manpower.notCheckedIn} Belum Absen</Text>
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Download Laporan (.xlsx)"
            onPress={downloadReport}
            style={({ pressed }) => [styles.downloadButton, pressed ? styles.downloadPressed : null]}
          >
            <FileDown size={14} color={colors.slate700} />
            <Text style={styles.downloadLabel}>Download Laporan (.xlsx)</Text>
          </Pressable>
        </View>
        {exportNotice ? <Text style={styles.exportNotice}>{exportNotice}</Text> : null}
        {notice ? <Text style={styles.exportNotice}>{notice}</Text> : null}

        <View style={styles.metricGrid}>
          <MetricCard label="Modal Awal" value={formatRupiah(openingBalance)} style={{ flexBasis: metricBasis }} />
          <MetricCard label="Uang Masuk" value={`+ ${formatRupiah(income)}`} tone="income" style={{ flexBasis: metricBasis }} />
          <MetricCard label="Uang Keluar" value={`- ${formatRupiah(expense)}`} tone="expense" style={{ flexBasis: metricBasis }} />
          <MetricCard label="Balance Hari Ini" value={formatRupiah(balance)} style={{ flexBasis: metricBasis }} />
        </View>

        <Card style={styles.card}>
          <CardHeader title="Catat Transaksi Baru" bleed />
          <View style={styles.formFields}>
          <View style={[styles.typeToggle, { flexBasis: fieldBasis }]}>
            {(['Pengeluaran', 'Pemasukan'] as LedgerType[]).map((option) => {
              const selected = type === option
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Tipe ${option}`}
                  onPress={() => setType(option)}
                  style={({ pressed }) => [
                    styles.typeOption,
                    selected ? styles.typeOptionSelected : null,
                    pressed && !selected ? styles.typeOptionPressed : null,
                  ]}
                >
                  <Text style={[styles.typeLabel, selected ? styles.typeLabelSelected : null]}>
                    {option}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          <Field
            label="Nama transaksi"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={name}
            onChangeText={(value) => {
              setName(value)
              setErrors((prev) => ({ ...prev, name: undefined }))
            }}
            placeholder="Nama transaksi..."
            error={errors.name}
          />
          <Field
            label="Nominal (Rp)"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={amount}
            onChangeText={(value) => {
              setAmount(value.replace(/[^0-9]/g, ''))
              setErrors((prev) => ({ ...prev, amount: undefined }))
            }}
            placeholder="Nominal (Rp)"
            keyboardType="number-pad"
            error={errors.amount}
          />
          <Button label="Simpan" onPress={save} style={{ flexBasis: fieldBasis }} />
          </View>
        </Card>

        <Card style={styles.tableCard}>
          <CardHeader title={`Ledger Transaksi (${entries.length})`} bleed={false} />
          <DataTable
            columns={[
              {
                key: 'name',
                header: 'Transaksi',
                width: 170,
                mobile: 'primary',
                render: (entry) => (
                  <Text style={styles.cellName} numberOfLines={1}>
                    {entry.name}
                  </Text>
                ),
              },
              {
                key: 'type',
                header: 'Tipe',
                width: 130,
                mobile: 'badge',
                render: (entry) => (
                  <Badge label={entry.type} tone={entry.type === 'Pemasukan' ? 'online' : 'danger'} />
                ),
              },
              {
                key: 'amount',
                header: 'Nominal',
                width: 140,
                mobile: 'meta',
                render: (entry) => (
                  <Text
                    style={[
                      styles.cellAmount,
                      { color: entry.type === 'Pemasukan' ? colors.emerald700 : colors.red700 },
                    ]}
                  >
                    {entry.type === 'Pemasukan' ? '+' : '-'} {formatRupiah(entry.amount)}
                  </Text>
                ),
              },
              {
                key: 'action',
                header: 'Action',
                width: 80,
                mobile: 'actions',
                render: (entry) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus transaksi ${entry.name}`}
                    onPress={() => setTarget(entry)}
                    style={({ pressed }) => [styles.deleteButton, pressed ? styles.deletePressed : null]}
                  >
                    <Trash2 size={15} color={colors.red600} />
                  </Pressable>
                ),
              },
            ]}
            rows={entries}
            keyExtractor={(entry) => String(entry.id)}
            emptyText="Belum ada transaksi."
          />
        </Card>
      </ScrollView>

      <ConfirmDialog
        visible={target !== null}
        title="Hapus transaksi?"
        message={target ? `Transaksi "${target.name}" akan dihapus dari ledger.` : ''}
        confirmLabel="Hapus"
        destructive
        onConfirm={async () => {
          if (!target) return
          try {
            await api.deleteTransaction(target.id)
            setEntries((prev) => prev.filter((entry) => entry.id !== target.id))
          } catch (error) {
            setNotice(errorMessage(error))
          } finally {
            setTarget(null)
          }
        }}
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
    gap: space(3),
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(4),
  },
  manpowerBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(3),
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    paddingHorizontal: space(4),
    paddingVertical: space(3),
  },
  manpowerText: {
    flexShrink: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate600,
  },
  manpowerStrong: {
    fontFamily: fonts.bold,
    color: colors.slate900,
  },
  manpowerPresent: {
    fontFamily: fonts.medium,
    color: colors.emerald700,
  },
  manpowerLeave: {
    fontFamily: fonts.medium,
    color: colors.amber700,
  },
  manpowerAbsent: {
    color: colors.slate500,
  },
  downloadButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(3),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
  },
  downloadPressed: {
    backgroundColor: colors.slate50,
  },
  downloadLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.slate700,
  },
  exportNotice: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.red600,
    marginTop: space(-3),
  },
  formFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(3),
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.slate100,
    borderRadius: radius.lg,
    padding: space(1),
    gap: space(1),
  },
  typeOption: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeOptionSelected: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  typeOptionPressed: {
    backgroundColor: colors.slate200,
  },
  typeLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.slate600,
  },
  typeLabelSelected: {
    fontFamily: fonts.semibold,
    color: colors.slate900,
  },
  tableCard: {
    paddingHorizontal: 0,
    paddingVertical: space(4),
    gap: space(4),
    overflow: 'hidden',
  },
  cellName: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate900,
  },
  cellAmount: {
    fontFamily: fonts.mono,
    fontSize: 12,
  },
  deleteButton: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deletePressed: {
    backgroundColor: colors.red50,
  },
})
