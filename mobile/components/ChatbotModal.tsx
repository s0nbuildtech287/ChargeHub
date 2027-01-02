import { Bot, MessageCircle, Send, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { mobileApi } from '@/lib/api';
import { useTheme } from '@/lib/ThemeContext';

type Msg = { id: string; role: 'user' | 'bot'; text: string };

export function FloatingChatbot() {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'init',
      role: 'bot',
      text: 'Xin chào! Tôi là Trợ lý ChargeHub. Bạn cần tìm trạm sạc, tủ đổi pin hay tư vấn dòng xe VinFast nào?',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { id: String(Date.now()), role: 'user', text }]);
    setSending(true);
    try {
      const res = await mobileApi.chat(text);
      setMessages((prev) => [
        ...prev,
        { id: String(Date.now() + 1), role: 'bot', text: res.reply },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: 'bot',
          text: e instanceof Error ? e.message : 'Không kết nối được máy chủ AI.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={styles.fab}>
        <MessageCircle color="#ffffff" size={22} />
      </Pressable>

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.sheetHeader}>
              <View style={styles.headerLeft}>
                <Bot color="#ffffff" size={20} />
                <View>
                  <Text style={styles.headerTitle}>Trợ lý ChargeHub AI</Text>
                  <Text style={styles.headerSub}>● AI Online</Text>
                </View>
              </View>
              <Pressable onPress={() => setOpen(false)} style={{ padding: 6 }}>
                <X color="#ffffff" size={20} />
              </Pressable>
            </View>

            <FlatList
              data={messages}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 14, gap: 10 }}
              renderItem={({ item }) => (
                <View
                  style={[
                    styles.bubble,
                    item.role === 'user'
                      ? styles.userBubble
                      : [
                          styles.botBubble,
                          { backgroundColor: colors.cardAlt, borderColor: colors.border },
                        ],
                  ]}
                >
                  <Text
                    style={{
                      color: item.role === 'user' ? '#ffffff' : colors.text,
                      fontSize: 13.5,
                      lineHeight: 19,
                    }}
                  >
                    {item.text}
                  </Text>
                </View>
              )}
            />

            <View
              style={[
                styles.inputRow,
                { borderTopColor: colors.border, backgroundColor: colors.bg },
              ]}
            >
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.cardAlt, color: colors.text },
                ]}
                placeholder="Hỏi về trạm sạc, xe VinFast..."
                placeholderTextColor={colors.textMuted}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={() => void send()}
              />
              <Pressable disabled={sending} onPress={() => void send()} style={styles.sendBtn}>
                {sending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Send color="#ffffff" size={17} />
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 14,
    bottom: 74,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 50,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '82%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sheetHeader: {
    backgroundColor: '#059669',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  headerSub: { color: '#d1fae5', fontSize: 11, fontWeight: '600' },
  bubble: { maxWidth: '85%', borderRadius: 16, padding: 11 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#059669' },
  botBubble: { alignSelf: 'flex-start', borderWidth: 1 },
  inputRow: {
    flexDirection: 'row',
    padding: 10,
    gap: 8,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
