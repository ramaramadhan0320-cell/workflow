import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronDown } from 'lucide-react-native'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { Field } from '../../components/Field'
import { OptionSheet } from '../../components/OptionSheet'
import { QrDialog } from '../../components/QrDialog'
import { TopBar } from '../../components/TopBar'
import { useAuth } from '../../auth/AuthContext'
import { api } from '../../api/services'
import { errorMessage } from '../../api/client'
import { mapProfile } from '../../api/mappers'
import { bankOptions, type Profile } from '../../data/mock'
import { qrPayload } from '../../utils/qr'
import { colors, fonts, radius, space } from '../../theme'

export default function ProfileScreen() {
  const { user } = useAuth()
  const { width } = useWindowDimensions()
  const wide = width >= 1024
  const [profile, setProfile] = useState<Profile>({ email: '', address: '', bank: '', accountNumber: '' })
  const [profileError, setProfileError] = useState<string | null>(null)
  const [bankSheet, setBankSheet] = useState(false)
  const [qrVisible, setQrVisible] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [profileNotice, setProfileNotice] = useState<string | null>(null)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwNotice, setPwNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.profile().then(
      (response) => {
        if (!cancelled) setProfile(mapProfile(response.data))
      },
      (error) => {
        if (!cancelled) setProfileError(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const saveProfile = async () => {
    const email = profile.email.trim()
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      setEmailError('Format email tidak valid.')
      setProfileNotice(null)
      return
    }
    setEmailError(null)
    try {
      const response = await api.updateProfile({
        email,
        alamat: profile.address,
        bank_tujuan: profile.bank,
        nomor_rekening: profile.accountNumber,
      })
      setProfile(mapProfile(response.data))
      setProfileError(null)
      setProfileNotice('Profil disimpan.')
    } catch (error) {
      setProfileError(errorMessage(error))
      setProfileNotice(null)
    }
  }

  const updatePassword = async () => {
    setPwError(null)
    setPwNotice(null)
    if (newPassword.length < 6) {
      setPwError('Password baru minimal 6 karakter.')
      return
    }
    try {
      await api.resetPassword(oldPassword, newPassword)
      setPwNotice('Password diperbarui.')
      setOldPassword('')
      setNewPassword('')
    } catch (error) {
      setPwError(errorMessage(error))
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="My Profile" meta={user?.username} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.cards, wide ? styles.cardsWide : null]}>
        <Card style={[styles.card, wide ? styles.cardHalf : null]}>
          <CardHeader title="Edit Profil" bleed />
          <Field
            label="Email"
            value={profile.email}
            onChangeText={(value) => {
              setProfile((prev) => ({ ...prev, email: value }))
              setEmailError(null)
              setProfileNotice(null)
            }}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            error={emailError}
          />
          <Field
            label="Alamat"
            value={profile.address}
            onChangeText={(value) => {
              setProfile((prev) => ({ ...prev, address: value }))
              setProfileNotice(null)
            }}
            placeholder="Alamat"
            multiline
            inputStyle={styles.multiline}
          />
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Bank / E-Wallet Tujuan</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Bank tujuan, sekarang ${profile.bank || 'belum dipilih'}`}
              onPress={() => setBankSheet(true)}
              style={({ pressed }) => [styles.select, pressed ? styles.selectPressed : null]}
            >
              <Text style={[styles.selectText, profile.bank ? null : styles.selectPlaceholder]}>
                {profile.bank || 'Pilih Bank / E-Wallet'}
              </Text>
              <ChevronDown size={16} color={colors.slate500} />
            </Pressable>
          </View>
          <Field
            label="Nomor Rekening / HP"
            value={profile.accountNumber}
            onChangeText={(value) => {
              setProfile((prev) => ({ ...prev, accountNumber: value.replace(/[^0-9]/g, '') }))
              setProfileNotice(null)
            }}
            placeholder="Nomor Rekening / HP"
            keyboardType="number-pad"
          />
          {profileError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {profileError}
            </Text>
          ) : null}
          {profileNotice ? (
            <Text style={styles.successText} accessibilityRole="alert">
              {profileNotice}
            </Text>
          ) : null}
          <View style={styles.buttonRow}>
            <Button label="Simpan Profil" onPress={saveProfile} style={styles.buttonHalf} />
            <Button
              label="Generate QR Saya"
              variant="outline"
              onPress={() => setQrVisible(true)}
              style={styles.buttonHalf}
            />
          </View>
        </Card>

        <Card style={styles.card}>
          <CardHeader title="Ganti Password" bleed />
          <Field
            label="Password Lama"
            value={oldPassword}
            onChangeText={(value) => {
              setOldPassword(value)
              setPwError(null)
              setPwNotice(null)
            }}
            placeholder="Password lama"
            secureTextEntry
          />
          <Field
            label="Password Baru (min 6 karakter)"
            value={newPassword}
            onChangeText={(value) => {
              setNewPassword(value)
              setPwError(null)
              setPwNotice(null)
            }}
            placeholder="Password baru (min 6 karakter)"
            secureTextEntry
            error={pwError}
          />
          {pwNotice ? (
            <Text style={styles.successText} accessibilityRole="alert">
              {pwNotice}
            </Text>
          ) : null}
          <Button label="Update Password" onPress={updatePassword} />
        </Card>
        </View>
      </ScrollView>

      <OptionSheet
        visible={bankSheet}
        title="Pilih Bank / E-Wallet"
        options={bankOptions}
        value={profile.bank || null}
        onSelect={(bank) => setProfile((prev) => ({ ...prev, bank }))}
        onClose={() => setBankSheet(false)}
      />

      <QrDialog
        visible={qrVisible}
        title="QR Saya"
        value={qrPayload(user?.id ?? 0)}
        caption="Payload placeholder sampai API terhubung."
        onClose={() => setQrVisible(false)}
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
  cards: {
    gap: space(6),
  },
  cardsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardHalf: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.slate900,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  fieldGroup: {
    gap: space(1.5),
  },
  fieldLabel: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.slate900,
  },
  select: {
    minHeight: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    paddingHorizontal: space(3),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectPressed: {
    backgroundColor: colors.slate50,
  },
  selectText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate900,
  },
  selectPlaceholder: {
    color: colors.slate500,
  },
  successText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.emerald700,
  },
  errorText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.red600,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: space(2),
  },
  buttonHalf: {
    flex: 1,
  },
})
