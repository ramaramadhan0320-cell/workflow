import { useEffect, useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ExternalLink, Trash2 } from 'lucide-react-native'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable } from '../../components/DataTable'
import { Field } from '../../components/Field'
import { TopBar } from '../../components/TopBar'
import { type ModularApp } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapModule } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

export default function ModularAppsScreen() {
  const { width } = useWindowDimensions()
  const fieldBasis = width >= 640 ? '31%' : '100%'
  const [apps, setApps] = useState<ModularApp[]>([])
  const [name, setName] = useState('')
  const [targetUrl, setTargetUrl] = useState('')
  const [errors, setErrors] = useState<{ name?: string; targetUrl?: string }>({})
  const [deleteTarget, setDeleteTarget] = useState<ModularApp | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.modules().then(
      (response) => {
        if (!cancelled) setApps(response.data.map(mapModule))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const addApp = async () => {
    const nextErrors: typeof errors = {}
    if (!name.trim()) nextErrors.name = 'Nama modul wajib diisi.'
    if (!/^https?:\/\/\S+$/i.test(targetUrl.trim()))
      nextErrors.targetUrl = 'URL harus diawali http:// atau https://.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      const response = await api.createModule(name.trim(), targetUrl.trim())
      setApps((prev) => [mapModule(response.data), ...prev])
      setName('')
      setTargetUrl('')
      setNotice('Modul modular ditambahkan.')
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const openApp = async (app: ModularApp) => {
    try {
      await Linking.openURL(app.targetUrl)
    } catch {
      setNotice('URL modul tidak bisa dibuka.')
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Modular Apps" meta={`${apps.length} modules`} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <Card style={styles.card}>
          <CardHeader title="Tambah Modul Modular (Iframe)" bleed />
          <View style={styles.formFields}>
          <Field
            label="Nama modul"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={name}
            onChangeText={(value) => {
              setName(value)
              setErrors((prev) => ({ ...prev, name: undefined }))
            }}
            placeholder="Nama modul (mis. Inventory)"
            error={errors.name}
          />
          <Field
            label="URL target"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={targetUrl}
            onChangeText={(value) => {
              setTargetUrl(value)
              setErrors((prev) => ({ ...prev, targetUrl: undefined }))
            }}
            placeholder="URL target (http://... atau https://...)"
            autoCapitalize="none"
            keyboardType="url"
            error={errors.targetUrl}
          />
          <Button label="Tambah Modul" onPress={addApp} style={{ flexBasis: fieldBasis }} />
          </View>
        </Card>

        <Card style={styles.tableCard}>
          <CardHeader title={`Modul Terpasang (${apps.length})`} bleed={false} />
          <DataTable
            columns={[
              {
                key: 'name',
                header: 'Nama',
                width: 150,
                mobile: 'primary',
                render: (app) => <Text style={styles.cellName}>{app.name}</Text>,
              },
              {
                key: 'route',
                header: 'Route',
                width: 120,
                mobile: 'meta',
                render: (app) => <Text style={styles.cellRoute}>{app.route}</Text>,
              },
              {
                key: 'url',
                header: 'Target URL',
                width: 220,
                mobile: 'meta',
                render: (app) => (
                  <Text style={styles.cellText} numberOfLines={1}>
                    {app.targetUrl}
                  </Text>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                width: 130,
                mobile: 'actions',
                render: (app) => (
                  <View style={styles.actionsCell}>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`Buka ${app.name}`}
                      onPress={() => openApp(app)}
                      style={({ pressed }) => [styles.tableAction, pressed ? styles.iconPressed : null]}
                    >
                      <ExternalLink size={14} color={colors.slate700} />
                      <Text style={styles.tableActionText}>Buka</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus modul ${app.name}`}
                      onPress={() => setDeleteTarget(app)}
                      style={({ pressed }) => [styles.tableAction, pressed ? styles.deletePressed : null]}
                    >
                      <Trash2 size={14} color={colors.red600} />
                      <Text style={styles.tableActionDanger}>Hapus</Text>
                    </Pressable>
                  </View>
                ),
              },
            ]}
            rows={apps}
            keyExtractor={(app) => String(app.id)}
            emptyText="Belum ada modul modular. Tambahkan di form atas."
          />
        </Card>
      </ScrollView>

      <ConfirmDialog
        visible={deleteTarget !== null}
        title="Hapus modul?"
        message={deleteTarget ? `Modul ${deleteTarget.name} akan dihapus.` : ''}
        confirmLabel="Hapus"
        destructive
        onConfirm={async () => {
          if (!deleteTarget) return
          try {
            await api.deleteModule(deleteTarget.id)
            setApps((prev) => prev.filter((app) => app.id !== deleteTarget.id))
            setNotice(`Modul ${deleteTarget.name} dihapus.`)
          } catch (error) {
            setNotice(errorMessage(error))
          } finally {
            setDeleteTarget(null)
          }
        }}
        onCancel={() => setDeleteTarget(null)}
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
  card: {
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
  cellRoute: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.blue700,
  },
  cellText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate600,
  },
  actionsCell: {
    gap: space(1.5),
  },
  tableAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2.5),
    borderRadius: radius.lg,
  },
  tableActionText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.slate700,
  },
  tableActionDanger: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.red600,
  },
  iconPressed: {
    backgroundColor: colors.slate100,
  },
  deletePressed: {
    backgroundColor: colors.red50,
  },
})
