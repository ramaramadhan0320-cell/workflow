import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2, Minus, Plus, X } from 'lucide-react-native'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { DataTable } from '../../components/DataTable'
import { Field } from '../../components/Field'
import { TopBar } from '../../components/TopBar'
import { type WarehouseItem } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapWarehouseItem } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

// The IoT scanner reports a color name, so the list shows it as a swatch.
// Unknown names fall back to a neutral dot instead of guessing.
const swatches: Record<string, string> = {
  hijau: '#00bb7f',
  ungu: '#7f22fe',
  biru: '#155dfc',
  merah: '#e40014',
  kuning: '#fee685',
  oranye: '#dd7400',
  hitam: '#020618',
  putih: '#ffffff',
  abu: '#90a1b9',
  pink: '#ec4899',
  coklat: '#92400e',
}

function swatchFor(colorCode: string): string {
  const key = colorCode.trim().toLowerCase().split(/\s+/)[0] ?? ''
  return swatches[key] ?? colors.slate400
}

export default function WarehouseScreen() {
  const { width } = useWindowDimensions()
  const fieldBasis = width >= 640 ? '23%' : '100%'
  const [items, setItems] = useState<WarehouseItem[]>([])
  const [name, setName] = useState('')
  const [colorCode, setColorCode] = useState('')
  const [qty, setQty] = useState('')
  const [errors, setErrors] = useState<{ name?: string; colorCode?: string; qty?: string }>({})
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.warehouseItems().then(
      (response) => {
        if (!cancelled) setItems(response.data.map(mapWarehouseItem))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const addItem = async () => {
    const nextErrors: typeof errors = {}
    const trimmedName = name.trim()
    const trimmedColor = colorCode.trim()
    const parsedQty = qty.trim() === '' ? 0 : Number(qty)

    if (!trimmedName) nextErrors.name = 'Nama barang wajib diisi.'
    if (!trimmedColor) nextErrors.colorCode = 'Kode warna wajib diisi.'
    if (!Number.isInteger(parsedQty) || parsedQty < 0) nextErrors.qty = 'Stok awal harus angka 0 atau lebih.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      const response = await api.createWarehouseItem(trimmedName, trimmedColor.toLowerCase(), parsedQty)
      const created = mapWarehouseItem(response.data)
      setItems((prev) => [created, ...prev])
      setName('')
      setColorCode('')
      setQty('')
      setNotice(`${created.name} ditambahkan ke gudang.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const adjustQty = async (id: number, delta: number) => {
    try {
      const response = await api.adjustWarehouseItem(id, delta)
      const updated = mapWarehouseItem(response.data)
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)))
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Stok Gudang" meta={`${items.length} items`} />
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
          <CardHeader title="+ Tambah Barang & Kode Warna Sensor IoT" bleed />
          <View style={styles.formFields}>
          <Field
            label="Nama Barang"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={name}
            onChangeText={(value) => {
              setName(value)
              setErrors((prev) => ({ ...prev, name: undefined }))
            }}
            placeholder="Nama Barang (mis. Bahan Baku A1)"
            error={errors.name}
          />
          <Field
            label="Kode Warna IoT"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={colorCode}
            onChangeText={(value) => {
              setColorCode(value)
              setErrors((prev) => ({ ...prev, colorCode: undefined }))
            }}
            placeholder="Kode Warna (mis. hijau, ungu)"
            autoCapitalize="none"
            error={errors.colorCode}
          />
          <Field
            label="Stok Awal"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={qty}
            onChangeText={(value) => {
              setQty(value.replace(/[^0-9]/g, ''))
              setErrors((prev) => ({ ...prev, qty: undefined }))
            }}
            placeholder="Stok Awal"
            keyboardType="number-pad"
            error={errors.qty}
          />
          <Button label="+ Barang" onPress={addItem} style={{ flexBasis: fieldBasis }} />
          </View>
        </Card>

        <Card style={styles.listCard}>
          <CardHeader title={`Master Stok Gudang (${items.length})`} bleed={false} />
          <DataTable
            columns={[
              {
                key: 'name',
                header: 'Nama Barang',
                width: 180,
                mobile: 'primary',
                render: (item) => (
                  <Text style={styles.cellName} numberOfLines={1}>
                    {item.name}
                  </Text>
                ),
              },
              {
                key: 'color',
                header: 'Kode Warna IoT',
                width: 150,
                mobile: 'meta',
                render: (item) => (
                  <View style={styles.colorRow}>
                    <View style={[styles.colorDot, { backgroundColor: swatchFor(item.colorCode) }]} />
                    <Text style={styles.cellText}>{item.colorCode}</Text>
                  </View>
                ),
              },
              {
                key: 'qty',
                header: 'Qty',
                width: 80,
                mobile: 'badge',
                render: (item) => (
                  <Text accessibilityLabel={`Stok ${item.name}: ${item.qty}`} style={styles.cellText}>
                    {item.qty}
                  </Text>
                ),
              },
              {
                key: 'adjust',
                header: 'Penyesuaian',
                width: 140,
                mobile: 'actions',
                render: (item) => (
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Kurangi stok ${item.name}`}
                      accessibilityState={{ disabled: item.qty === 0 }}
                      disabled={item.qty === 0}
                      onPress={() => adjustQty(item.id, -1)}
                      style={({ pressed }) => [
                        styles.stepButton,
                        pressed && item.qty > 0 ? styles.stepPressed : null,
                        item.qty === 0 ? styles.stepDisabled : null,
                      ]}
                    >
                      <Minus size={14} color={item.qty === 0 ? colors.slate400 : colors.slate700} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Tambah stok ${item.name}`}
                      onPress={() => adjustQty(item.id, 1)}
                      style={({ pressed }) => [styles.stepButton, pressed ? styles.stepPressed : null]}
                    >
                      <Plus size={14} color={colors.slate700} />
                    </Pressable>
                  </View>
                ),
              },
            ]}
            rows={items}
            keyExtractor={(item) => String(item.id)}
            emptyText="Belum ada barang di gudang."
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
  formFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(3),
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
  cellName: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate900,
  },
  cellText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate600,
    textTransform: 'capitalize',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  stepper: {
    flexDirection: 'row',
    gap: space(1),
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPressed: {
    backgroundColor: colors.slate100,
  },
  stepDisabled: {
    backgroundColor: colors.slate50,
    borderColor: colors.slate100,
  },
})
