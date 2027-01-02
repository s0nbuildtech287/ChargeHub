import { Heart, MessageSquare, Plus, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChargeHubHeader } from '@/components/ChargeHubHeader';
import { mobileApi } from '@/lib/api';
import { useTheme } from '@/lib/ThemeContext';
import type { ForumPost } from '@/lib/types';

export default function ForumScreen() {
  const { colors } = useTheme();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = () => {
    setLoading(true);
    mobileApi
      .listForumPosts()
      .then(setPosts)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const submitPost = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tiêu đề và nội dung.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await mobileApi.createForumPost(title.trim(), content.trim());
      setPosts((prev) => [created, ...prev]);
      setTitle('');
      setContent('');
      setShowCreate(false);
    } catch (e) {
      Alert.alert(
        'Cần đăng nhập',
        e instanceof Error ? e.message : 'Vui lòng đăng nhập ở biểu tượng Tài khoản góc trên phải.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ChargeHubHeader />
      <View
        style={[
          styles.topBar,
          { borderBottomColor: colors.border, backgroundColor: colors.surface },
        ]}
      >
        <Text style={[styles.pageTitle, { color: colors.text }]}>Diễn đàn Cộng đồng EV</Text>
        <Pressable onPress={() => setShowCreate(true)} style={styles.newBtn}>
          <Plus color="#ffffff" size={15} />
          <Text style={styles.newBtnText}>Đăng bài</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#059669" />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 90 }}
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.author}>{item.authorName}</Text>
                <Text style={[styles.cat, { color: colors.textMuted }]}>{item.category}</Text>
              </View>
              <Text style={[styles.postTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.postContent, { color: colors.textMuted }]} numberOfLines={3}>
                {item.content}
              </Text>
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Heart color={colors.textMuted} size={14} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>
                    {item.likeCount}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <MessageSquare color={colors.textMuted} size={14} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>
                    {item.commentCount} bình luận
                  </Text>
                </View>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={showCreate} animationType="slide" transparent>
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Đăng bài mới</Text>
              <Pressable onPress={() => setShowCreate(false)}>
                <X color={colors.textMuted} size={20} />
              </Pressable>
            </View>
            <TextInput
              style={[styles.input, { backgroundColor: colors.cardAlt, color: colors.text }]}
              placeholder="Tiêu đề bài viết"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.cardAlt, color: colors.text, height: 110, textAlignVertical: 'top' },
              ]}
              placeholder="Chia sẻ kinh nghiệm sạc xe, cung đường..."
              placeholderTextColor={colors.textMuted}
              multiline
              value={content}
              onChangeText={setContent}
            />
            <Pressable
              disabled={submitting}
              onPress={() => void submitPost()}
              style={styles.submitBtn}
            >
              <Text style={styles.submitText}>
                {submitting ? 'Đang đăng...' : 'Đăng bài'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  pageTitle: { fontSize: 16, fontWeight: '800' },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  newBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, borderRadius: 14, padding: 13, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { fontSize: 12, fontWeight: '700', color: '#10b981' },
  cat: { fontSize: 11 },
  postTitle: { fontSize: 15, fontWeight: '800' },
  postContent: { fontSize: 13, lineHeight: 18 },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  input: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  submitBtn: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});
