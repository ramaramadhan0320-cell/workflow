import { Modal, StyleSheet, Text, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { Button } from './Button'
import { colors, fonts, radius, space } from '../theme'

interface QrDialogProps {
  visible: boolean
  title: string
  value: string
  caption?: string
  onClose: () => void
}

export function QrDialog({ visible, title, value, caption, onClose }: QrDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.qrBox}>
            <QRCode value={value} size={180} color={colors.slate900} backgroundColor={colors.white} />
          </View>
          <Text style={styles.value} numberOfLines={1}>
            {value}
          </Text>
          {caption ? <Text style={styles.caption}>{caption}</Text> : null}
          <Button label="Tutup" variant="outline" onPress={onClose} style={styles.close} />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 24, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space(6),
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: space(5),
    alignItems: 'center',
    gap: space(2),
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.slate900,
  },
  qrBox: {
    padding: space(3),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginVertical: space(1),
  },
  value: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.slate700,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.slate500,
    textAlign: 'center',
  },
  close: {
    alignSelf: 'stretch',
    marginTop: space(2),
  },
})
