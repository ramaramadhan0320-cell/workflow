import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as DocumentPicker from 'expo-document-picker'
import { FileText, Trash2, Upload } from 'lucide-react-native'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { EmptyState } from '../../components/EmptyState'
import { TopBar } from '../../components/TopBar'
import { type DocumentFile } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapBankFile } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function DocumentVaultScreen() {
  const { width } = useWindowDimensions()
  const wide = width >= 640
  const [files, setFiles] = useState<DocumentFile[]>([])
  const [picked, setPicked] = useState<DocumentPicker.DocumentPickerAsset | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DocumentFile | null>(null)

  useEffect(() => {
    let cancelled = false
    api.bankFiles().then(
      (response) => {
        if (!cancelled) setFiles(response.data.map(mapBankFile))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const pick = async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true })
    if (!result.canceled && result.assets?.[0]) {
      setPicked(result.assets[0])
      setNotice(null)
    }
  }

  const upload = async () => {
    if (!picked) return
    setUploading(true)
    try {
      const form = new FormData()
      if (picked.file) {
        form.append('file', picked.file)
      } else {
        form.append('file', {
          uri: picked.uri,
          name: picked.name,
          type: picked.mimeType ?? 'application/octet-stream',
        } as unknown as Blob)
      }
      const response = await api.uploadBankFile(form)
      setFiles((prev) => [
        {
          id: response.data.id,
          name: response.data.filename,
          size: picked.size ?? 0,
          uploadedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ])
      setNotice(`${response.data.filename} diunggah ke Document Vault.`)
      setPicked(null)
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteBankFile(deleteTarget.id)
      setFiles((prev) => prev.filter((file) => file.id !== deleteTarget.id))
      setNotice(`${deleteTarget.name} dihapus dari Document Vault.`)
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setDeleteTarget(null)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Document Vault" meta={`${files.length} files`} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {notice ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <Card style={styles.card}>
          <CardHeader title="Upload Dokumen" bleed />
          <View style={[styles.uploadRow, wide ? styles.uploadRowWide : null]}>
            <View style={styles.uploadField}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Pilih dokumen"
                onPress={pick}
                style={({ pressed }) => [styles.picker, pressed ? styles.pickerPressed : null]}
              >
                <Upload size={20} color={colors.slate500} />
                <Text style={styles.pickerText} numberOfLines={1}>
                  {picked ? picked.name : 'Pilih dokumen dari perangkat'}
                </Text>
              </Pressable>
              {picked ? <Text style={styles.pickedMeta}>{formatSize(picked.size ?? 0)}</Text> : null}
            </View>
            <Button label="Upload" onPress={upload} disabled={!picked} loading={uploading} />
          </View>
        </Card>

        <Card style={styles.card}>
          <CardHeader title={`Daftar File (${files.length})`} bleed />
          {files.length === 0 ? (
            <EmptyState title="Belum ada file di Bank File." />
          ) : (
            files.map((file, index) => (
              <View key={file.id} style={[styles.fileRow, index > 0 ? styles.fileDivider : null]}>
                <View style={styles.fileIcon}>
                  <FileText size={16} color={colors.slate600} />
                </View>
                <View style={styles.fileInfo}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {formatSize(file.size)} · {file.uploadedAt}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus file ${file.name}`}
                  onPress={() => setDeleteTarget(file)}
                  style={({ pressed }) => [styles.deleteButton, pressed ? styles.deletePressed : null]}
                >
                  <Trash2 size={15} color={colors.red600} />
                </Pressable>
              </View>
            ))
          )}
        </Card>
      </ScrollView>

      <ConfirmDialog
        visible={deleteTarget !== null}
        title="Hapus file?"
        message={deleteTarget ? `File ${deleteTarget.name} akan dihapus dari Document Vault.` : ''}
        confirmLabel="Hapus"
        destructive
        onConfirm={remove}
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
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.slate900,
  },
  picker: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.slate300,
    backgroundColor: colors.slate50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1.5),
    paddingHorizontal: space(3),
  },
  uploadRow: {
    gap: space(3),
  },
  uploadRowWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  uploadField: {
    flex: 1,
    gap: space(2),
  },
  pickerPressed: {
    backgroundColor: colors.slate100,
  },
  pickerText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.slate600,
    maxWidth: '100%',
  },
  pickedMeta: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.slate500,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2.5),
    paddingVertical: space(2.5),
  },
  fileDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  fileIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileInfo: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  fileName: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.slate900,
  },
  fileMeta: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.slate500,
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
