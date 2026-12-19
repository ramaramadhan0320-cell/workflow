import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Check, X } from 'lucide-react-native'
import { colors, fonts, radius, space } from '../theme'

interface OptionSheetProps<T extends string> {
  visible: boolean
  title: string
  options: readonly T[]
  value: T | null
  onSelect: (option: T) => void
  onClose: () => void
}

export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
}: OptionSheetProps<T>) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup pilihan"
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space(3) }]}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
              style={styles.close}
            >
              <X size={18} color={colors.slate500} />
            </Pressable>
          </View>
          {options.map((option) => {
            const selected = option === value
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={option}
                onPress={() => {
                  onSelect(option)
                  onClose()
                }}
                style={({ pressed }) => [styles.option, pressed ? styles.optionPressed : null]}
              >
                <Text style={[styles.optionLabel, selected ? styles.optionLabelSelected : null]}>
                  {option}
                </Text>
                {selected ? <Check size={16} color={colors.blue600} /> : null}
              </Pressable>
            )
          })}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2, 6, 24, 0.6)',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space(4),
    paddingTop: space(3),
    gap: space(1),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space(2),
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.slate900,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    minHeight: 48,
    borderRadius: radius.lg,
    paddingHorizontal: space(3),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionPressed: {
    backgroundColor: colors.slate100,
  },
  optionLabel: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate700,
  },
  optionLabelSelected: {
    fontFamily: fonts.semibold,
    color: colors.slate900,
  },
})
