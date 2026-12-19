import { useRef, useState, type ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native'
import { Redirect, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AlertCircle, Building2, Eye, EyeOff, Lock, User, type LucideIcon } from 'lucide-react-native'
import { Button } from '../components/Button'
import { useAuth } from '../auth/AuthContext'
import { colors, fonts, radius, space } from '../theme'

export default function LoginScreen() {
  const router = useRouter()
  const { user, signIn } = useAuth()
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({})
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Redirect href="/dashboard" />

  const submit = async () => {
    const nextErrors: { username?: string; password?: string } = {}
    if (!username.trim()) nextErrors.username = 'Username wajib diisi.'
    if (!password) nextErrors.password = 'Password wajib diisi.'
    setFieldErrors(nextErrors)
    setError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const result = await signIn(username, password)
    setSubmitting(false)
    if (result.ok) {
      router.replace('/dashboard')
    } else {
      setError(result.message)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.brand}>
              <View style={styles.brandTile}>
                <Building2 size={22} color={colors.white} strokeWidth={2} />
              </View>
              <Text style={styles.brandName}>Workflow ERP</Text>
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>Masuk ke Workspace</Text>
              <Text style={styles.subtitle}>Gunakan akun perusahaan Anda untuk melanjutkan.</Text>
            </View>

            <View style={styles.form}>
              <AuthInput
                icon={User}
                placeholder="Username"
                value={username}
                onChangeText={(value) => {
                  setUsername(value)
                  setFieldErrors((prev) => ({ ...prev, username: undefined }))
                  setError(null)
                }}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                error={fieldErrors.username}
              />
              <AuthInput
                ref={passwordRef}
                icon={Lock}
                placeholder="Password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value)
                  setFieldErrors((prev) => ({ ...prev, password: undefined }))
                  setError(null)
                }}
                secureTextEntry={!showPassword}
                autoComplete="current-password"
                returnKeyType="go"
                onSubmitEditing={submit}
                error={fieldErrors.password}
                right={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    onPress={() => setShowPassword((value) => !value)}
                    style={styles.eyeButton}
                    hitSlop={4}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={colors.slate500} />
                    ) : (
                      <Eye size={18} color={colors.slate500} />
                    )}
                  </Pressable>
                }
              />

              {error ? (
                <View style={styles.errorBox} accessibilityRole="alert">
                  <AlertCircle size={16} color={colors.red700} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Button label="Masuk" onPress={submit} loading={submitting} style={styles.submit} />
            </View>

            <Text style={styles.footer}>© 2026 Workflow Enterprise Suite</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

interface AuthInputProps extends TextInputProps {
  icon: LucideIcon
  right?: ReactNode
  error?: string
}

const AuthInput = ({
  ref,
  icon: Icon,
  right,
  error,
  onFocus,
  onBlur,
  ...inputProps
}: AuthInputProps & { ref?: React.Ref<React.ComponentRef<typeof TextInput>> }) => {
  const [focused, setFocused] = useState(false)
  return (
    <View>
      <View style={[styles.inputWrap, focused ? styles.inputWrapFocused : null, error ? styles.inputWrapError : null]}>
        <Icon size={18} color={focused ? colors.slate900 : colors.slate500} />
        <TextInput
          ref={ref}
          accessibilityLabel={inputProps.placeholder}
          placeholderTextColor={colors.slate500}
          {...inputProps}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          style={styles.input}
        />
        {right}
      </View>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: space(6),
  },
  content: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    gap: space(8),
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2.5),
  },
  brandTile: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.blue600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontFamily: fonts.bold,
    fontSize: 17,
    letterSpacing: -0.3,
    color: colors.slate900,
  },
  heading: {
    gap: space(1.5),
    marginTop: space(2),
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 28,
    letterSpacing: -0.6,
    lineHeight: 34,
    color: colors.slate900,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate500,
  },
  form: {
    gap: space(3),
  },
  inputWrap: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2.5),
    paddingLeft: space(3.5),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
  },
  inputWrapFocused: {
    borderColor: colors.slate900,
  },
  inputWrapError: {
    borderColor: colors.red600,
  },
  input: {
    flex: 1,
    minHeight: 52,
    paddingVertical: space(3),
    paddingRight: space(3),
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.slate900,
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space(1),
  },
  fieldError: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.red600,
    marginTop: space(1.5),
    marginLeft: space(1),
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space(2),
    backgroundColor: colors.red50,
    borderWidth: 1,
    borderColor: colors.red200,
    borderRadius: radius.lg,
    padding: space(2.5),
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.red700,
  },
  submit: {
    minHeight: 52,
    marginTop: space(2),
  },
  footer: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.slate500,
    marginTop: space(4),
  },
})
