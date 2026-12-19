import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CardHeader } from '../../components/CardHeader'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { TopBar } from '../../components/TopBar'
import { type Announcement } from '../../data/mock'
import { errorMessage } from '../../api/client'
import { mapAnnouncement } from '../../api/mappers'
import { api } from '../../api/services'
import { colors, fonts, radius, space } from '../../theme'

export default function AnnouncementsScreen() {
  const [posts, setPosts] = useState<Announcement[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [errors, setErrors] = useState<{ title?: string; body?: string }>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [publishing, setPublishing] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.announcements().then(
      (response) => {
        if (!cancelled) setPosts(response.data.map(mapAnnouncement))
      },
      (error) => {
        if (!cancelled) setNotice(errorMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  const publish = async () => {
    const nextErrors: typeof errors = {}
    if (!title.trim()) nextErrors.title = 'Judul pengumuman wajib diisi.'
    if (!body.trim()) nextErrors.body = 'Isi pengumuman wajib diisi.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setPublishing(true)
    try {
      const response = await api.createAnnouncement(title.trim(), body.trim())
      const created = mapAnnouncement(response.data)
      setPosts((prev) => [created, ...prev])
      setTitle('')
      setBody('')
      setNotice('Pengumuman dipublikasikan.')
    } catch (error) {
      setNotice(errorMessage(error))
    } finally {
      setPublishing(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopBar title="Announcements" meta={`${posts.length} posts`} />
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
          <CardHeader title="Buat Pengumuman" bleed />
          <Field
            label="Judul"
            hideLabel
            value={title}
            onChangeText={(value) => {
              setTitle(value)
              setErrors((prev) => ({ ...prev, title: undefined }))
            }}
            placeholder="Judul pengumuman..."
            error={errors.title}
          />
          <Field
            label="Isi"
            hideLabel
            value={body}
            onChangeText={(value) => {
              setBody(value)
              setErrors((prev) => ({ ...prev, body: undefined }))
            }}
            placeholder="Isi pengumuman..."
            multiline
            inputStyle={styles.multiline}
            error={errors.body}
          />
          <Button label="Publish" onPress={publish} loading={publishing} />
        </Card>

        <Card style={styles.card}>
          {posts.length === 0 ? (
            <EmptyState title="Belum ada pengumuman." />
          ) : (
            posts.map((post, index) => (
              <View key={post.id} style={[styles.postRow, index > 0 ? styles.postDivider : null]}>
                <Text style={styles.postTitle}>{post.title}</Text>
                <Text style={styles.postBody}>{post.body}</Text>
                <Text style={styles.postDate}>{post.date}</Text>
              </View>
            ))
          )}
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
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  postRow: {
    gap: space(1),
    paddingVertical: space(2),
  },
  postDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  postTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.slate900,
  },
  postBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate600,
  },
  postDate: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.slate500,
  },
})
