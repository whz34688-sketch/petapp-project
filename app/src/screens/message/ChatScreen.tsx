import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getMessages, sendMessage, Message } from '../../services/chat';
import { initSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import MessageBubble from '../../components/MessageBubble';
import { getPresignedUrl, uploadToCos } from '../../services/upload';
import { useLoginGuard } from '../../hooks/useLoginGuard';

const ChatScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { requireLogin } = useLoginGuard();
  const { conversationId, otherUser } = route.params ?? {};
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!conversationId) {
      Alert.alert('提示', '会话不存在，请返回重试', [
        { text: '确定', onPress: () => navigation.goBack() },
      ]);
      return;
    }

    fetchMessages();
    setupSocket();
    return () => {
      // Don't disconnect socket globally, maybe just remove listeners if needed
    };
  }, [conversationId]);

  const setupSocket = async () => {
    if (user) {
      const socket = await initSocket(user.id);
      if (socket) {
        socket.off('message:new');
        socket.on('message:new', (payload: { conversationId: string; message: Message } | Message) => {
          const incomingConversationId = payload.conversationId;
          const incomingMessage = 'message' in payload ? payload.message : payload;

          if (incomingConversationId === conversationId) {
            setMessages(prev => [...prev, incomingMessage]);
            setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
          }
        });
      }
    }
  };

  const fetchMessages = async () => {
    if (!conversationId) return;

    setLoading(true);
    try {
      const data = await getMessages(conversationId);
      setMessages(data);
      setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendText = () => {
    requireLogin(async () => {
      if (!input.trim()) return;
      if (!conversationId) return;

      try {
        const msg = await sendMessage(conversationId, input, 'text');
        setMessages(prev => [...prev, msg]);
        setInput('');
        setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
      } catch (error: any) {
        if (error.response?.status === 403) {
          const errorData = error.response?.data?.error;
          const fallbackMessage = errorData?.code === 'MESSAGE_LIMIT_REACHED'
            ? '对方未关注你，暂时只能发送1条消息'
            : '请先关注对方';
          Alert.alert('提示', errorData?.message || fallbackMessage);
        }
      }
    });
  };

  const handleSendImage = () => {
    requireLogin(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!result.canceled) {
        const uri = result.assets[0].uri;
        try {
          if (!conversationId) return;

          const fileName = uri.split('/').pop() || `chat-${Date.now()}`;
          const { url, publicUrl } = await getPresignedUrl(fileName, 'image/jpeg');
          await uploadToCos(url, uri, 'image/jpeg');
          
          const msg = await sendMessage(conversationId, publicUrl, 'image');
          setMessages(prev => [...prev, msg]);
          setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
        } catch (error) {
          console.error('Error sending image:', error);
        }
      }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>{otherUser?.nickname || '聊天'}</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={({ item }) => (
          <MessageBubble message={item} isMine={item.senderId === user?.id} />
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingVertical: 10 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          <TouchableOpacity onPress={handleSendImage}>
            <Ionicons name="image" size={28} color="#666" />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="发消息..."
            value={input}
            onChangeText={setInput}
            multiline
          />
          <TouchableOpacity onPress={handleSendText}>
            <Text style={styles.sendBtn}>发送</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: 'white',
  },
  input: {
    flex: 1,
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginHorizontal: 10,
    maxHeight: 100,
  },
  sendBtn: {
    color: '#0084FF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default ChatScreen;
