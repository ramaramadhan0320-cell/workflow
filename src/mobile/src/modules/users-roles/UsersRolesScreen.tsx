import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2, ChevronDown, QrCode, Trash2, X } from 'lucide-react-native'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable } from '../../components/DataTable'
import { Field } from '../../components/Field'
import { OptionSheet } from '../../components/OptionSheet'
import { QrDialog } from '../../components/QrDialog'
import { TopBar } from '../../components/TopBar'
import { type RoleUser, type UserRole } from '../../data/mock'
import { useAuth } from '../../auth/AuthContext'
import { errorMessage } from '../../api/client'
import { mapRoleUser } from '../../api/mappers'
import { api } from '../../api/services'
import { qrPayload } from '../../utils/qr'
import { colors, fonts, radius, space } from '../../theme'

const roles: UserRole[] = ['Karyawan', 'Admin']

export default function UsersRolesScreen() {
  const { user: sessionUser } = useAuth()
  const { width } = useWindowDimensions()
  const fieldBasis = width >= 1024 ? '15%' : width >= 640 ? '31%' : '100%'
  const [users, setUsers] = useState<RoleUser[]>([])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [salary, setSalary] = useState('')
  const [rfid, setRfid] = useState('')
  const [role, setRole] = useState<UserRole>('Karyawan')
  const [roleSheet, setRoleSheet] = useState(false)
  const [errors, setErrors] = useState<{ username?: string; password?: string; salary?: string }>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [qrTarget, setQrTarget] = useState<RoleUser | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RoleUser | null>(null)

  useEffect(() => {
    let cancelled = false
    api.roleUsers().then(
      (response) => {
        if (!cancelled) setUsers(response.data.map(mapRoleUser))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const addUser = async () => {
    const nextErrors: typeof errors = {}
    const trimmed = username.trim()
    if (!trimmed) nextErrors.username = 'Username wajib diisi.'
    else if (users.some((entry) => entry.username.toLowerCase() === trimmed.toLowerCase()))
      nextErrors.username = 'Username sudah dipakai.'
    if (password.length < 6) nextErrors.password = 'Password minimal 6 karakter.'
    const parsedSalary = salary === '' ? 0 : Number(salary)
    if (!Number.isFinite(parsedSalary) || parsedSalary < 0) nextErrors.salary = 'Gaji pokok harus angka 0 atau lebih.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      const response = await api.createRoleUser({
        username: trimmed,
        password,
        role: role.toLowerCase(),
        gaji_total: parsedSalary,
        rfid_id: rfid.trim() || undefined,
      })
      const created = mapRoleUser(response.data)
      setUsers((prev) => [...prev, created])
      setUsername('')
      setPassword('')
      setSalary('')
      setRfid('')
      setNotice(`Pengguna ${created.username} ditambahkan.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const switchRole = async (target: RoleUser) => {
    const nextRole: UserRole = target.role === 'Admin' ? 'Karyawan' : 'Admin'
    try {
      const response = await api.updateRoleUser(target.id, { role: nextRole.toLowerCase() })
      const updated = mapRoleUser(response.data)
      setUsers((prev) => prev.map((entry) => (entry.id === target.id ? updated : entry)))
      setNotice(`Role ${target.username} diubah ke ${updated.role}.`)
    } catch (error) {
      setNotice(errorMessage(error))
    }
  }

  const requestDelete = (target: RoleUser) => {
    if (sessionUser && target.username === sessionUser.username) {
      setNotice('Tidak bisa menghapus akun yang sedang dipakai.')
      return
    }
    setDeleteTarget(target)
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Users & Roles" meta={`${users.length} active users`} />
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

        <Card style={styles.card}>
          <CardHeader title="Tambah Pengguna Baru" bleed />
          <View style={styles.formFields}>
          <Field
            label="Username"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={username}
            onChangeText={(value) => {
              setUsername(value)
              setErrors((prev) => ({ ...prev, username: undefined }))
            }}
            placeholder="Username"
            autoCapitalize="none"
            error={errors.username}
          />
          <Field
            label="Password"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={password}
            onChangeText={(value) => {
              setPassword(value)
              setErrors((prev) => ({ ...prev, password: undefined }))
            }}
            placeholder="Password (min 6)"
            secureTextEntry
            error={errors.password}
          />
          <Field
            label="Gaji Pokok (Rp)"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={salary}
            onChangeText={(value) => {
              setSalary(value.replace(/[^0-9]/g, ''))
              setErrors((prev) => ({ ...prev, salary: undefined }))
            }}
            placeholder="Gaji Pokok (Rp)"
            keyboardType="number-pad"
            error={errors.salary}
          />
          <Field
            label="RFID ID (opsional)"
            hideLabel
            containerStyle={{ flexBasis: fieldBasis }}
            value={rfid}
            onChangeText={setRfid}
            placeholder="RFID ID (opsional)"
            autoCapitalize="none"
          />
          <View style={[styles.fieldGroup, { flexBasis: fieldBasis }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Role, sekarang ${role}`}
              onPress={() => setRoleSheet(true)}
              style={({ pressed }) => [styles.roleSelect, pressed ? styles.roleSelectPressed : null]}
            >
              <Text style={styles.roleSelectText}>{role}</Text>
              <ChevronDown size={16} color={colors.slate500} />
            </Pressable>
          </View>
          <Button label="Tambah" onPress={addUser} style={{ flexBasis: fieldBasis }} />
          </View>
        </Card>

        <Card style={styles.tableCard}>
          <CardHeader title={`Directory Pengguna (${users.length})`} bleed={false} />
          <DataTable
            columns={[
              {
                key: 'id',
                header: 'ID',
                width: 60,
                mobile: 'meta',
                render: (entry) => <Text style={styles.cellId}>#{entry.id}</Text>,
              },
              {
                key: 'username',
                header: 'Username',
                width: 120,
                mobile: 'primary',
                render: (entry) => <Text style={styles.cellName}>{entry.username}</Text>,
              },
              {
                key: 'email',
                header: 'Email',
                width: 200,
                mobile: 'meta',
                render: (entry) => (
                  <Text style={styles.cellText} numberOfLines={1}>
                    {entry.email}
                  </Text>
                ),
              },
              {
                key: 'role',
                header: 'Role',
                width: 100,
                mobile: 'badge',
                render: (entry) => (
                  <Badge label={entry.role} tone={entry.role === 'Admin' ? 'info' : 'neutral'} />
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                width: 210,
                mobile: 'actions',
                render: (entry) => (
                  <View style={styles.actionsCell}>
                    <Button
                      label="Switch Role"
                      size="sm"
                      variant="outline"
                      onPress={() => switchRole(entry)}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Generate QR ${entry.username}`}
                      onPress={() => setQrTarget(entry)}
                      style={({ pressed }) => [styles.tableAction, pressed ? styles.iconPressed : null]}
                    >
                      <QrCode size={14} color={colors.slate700} />
                      <Text style={styles.tableActionText}>Generate QR</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus pengguna ${entry.username}`}
                      onPress={() => requestDelete(entry)}
                      style={({ pressed }) => [styles.tableAction, pressed ? styles.deletePressed : null]}
                    >
                      <Trash2 size={14} color={colors.red600} />
                      <Text style={styles.tableActionDanger}>Delete</Text>
                    </Pressable>
                  </View>
                ),
              },
            ]}
            rows={users}
            keyExtractor={(entry) => String(entry.id)}
            emptyText="Belum ada pengguna."
          />
        </Card>
      </ScrollView>

      <OptionSheet
        visible={roleSheet}
        title="Pilih role"
        options={roles}
        value={role}
        onSelect={setRole}
        onClose={() => setRoleSheet(false)}
      />

      <QrDialog
        visible={qrTarget !== null}
        title={qrTarget ? `QR ${qrTarget.username}` : 'QR'}
        value={qrPayload(qrTarget?.id ?? 0)}
        caption="Payload placeholder sampai API terhubung."
        onClose={() => setQrTarget(null)}
      />

      <ConfirmDialog
        visible={deleteTarget !== null}
        title="Hapus pengguna?"
        message={deleteTarget ? `Akun ${deleteTarget.username} akan dihapus dari direktori.` : ''}
        confirmLabel="Hapus"
        destructive
        onConfirm={async () => {
          if (!deleteTarget) return
          try {
            await api.deleteRoleUser(deleteTarget.id)
            setUsers((prev) => prev.filter((entry) => entry.id !== deleteTarget.id))
            setNotice(`Pengguna ${deleteTarget.username} dihapus.`)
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
  card: {
    gap: space(3),
  },
  formFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(3),
  },
  fieldGroup: {
    gap: space(1.5),
  },
  roleSelect: {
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
  roleSelectPressed: {
    backgroundColor: colors.slate50,
  },
  roleSelectText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate900,
  },
  tableCard: {
    paddingHorizontal: 0,
    paddingVertical: space(4),
    gap: space(4),
    overflow: 'hidden',
  },
  cellId: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.slate500,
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
