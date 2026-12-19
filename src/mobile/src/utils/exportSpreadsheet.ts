import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { buildXlsx, type CellValue } from './xlsx'

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export type ExportOutcome = 'downloaded' | 'shared' | 'unavailable'

// Web downloads the workbook; native writes it to the cache directory and
// hands it to the share sheet.
export async function exportSpreadsheet(rows: CellValue[][], filename: string): Promise<ExportOutcome> {
  const bytes = buildXlsx(rows)

  if (Platform.OS === 'web') {
    const buffer = new ArrayBuffer(bytes.length)
    new Uint8Array(buffer).set(bytes)
    const blob = new Blob([buffer], { type: XLSX_MIME })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return 'downloaded'
  }

  const file = new File(Paths.cache, filename)
  await file.write(bytes)
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: XLSX_MIME, dialogTitle: 'Bagikan laporan' })
    return 'shared'
  }
  return 'unavailable'
}
