import React, { useState, useEffect } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getConversations, Conversation } from '../../services/chat';
import { Ionicons } from '@expo/vector-icons';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const ORANGE = '#FF8C00';

const ConversationListScreen = () => {
  const navigation = useNavigation<any>();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setError('消息加载失败，请重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const renderSkeletonItem = () => (
    <View style={styles.item}>
      <Skeleton width={50} height={50} borderRadius={25} />
      <View style={styles.content}>
        <Skeleton width="45%" height={16} />
        <Skeleton width="75%" height={14} style={styles.skeletonLine} />
      </View>
    </View>
  );

  const isInitialLoading = loading && conversations.length === 0 && !error;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>消息</Text>
      </View>

      <FlatList<Conversation | null>
        data={isInitialLoading ? [null, null, null, null, null] : conversations}
        renderItem={({ item }) => item ? (
            <TouchableOpacity
              style={styles.item}
              onPress={() => navigation.navigate('Chat', { conversationId: item.id, otherUser: item.peer })}
            >
              {item.peer?.avatarUrl ? (
                <Image source={{ uri: item.peer.avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPlaceholder]}>
                  <Ionicons name="person" size={24} color="#999" />
                </View>
              )}
              <View style={styles.content}>
                <View style={styles.itemHeader}>
                  <Text style={styles.nickname}>{item.peer?.nickname}</Text>
                  <Text style={styles.time}>{item.lastMessageAt ? new Date(item.lastMessageAt).toLocaleDateString() : ''}</Text>
                </View>
                <Text style={styles.lastMessage} numberOfLines={1}>
                  {item.lastMessage?.type === 'image' ? '[图片]' : item.lastMessage?.content}
                </Text>
              </View>
            </TouchableOpacity>
          ) : renderSkeletonItem()
        }
        keyExtractor={(item, index) => item?.id ?? `conversation-skeleton-${index}`}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchConversations(true)}
            tintColor={ORANGE}
            colors={[ORANGE]}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          error ? (
            <ErrorState message={error} onRetry={() => fetchConversations()} />
          ) : (
            <EmptyState icon="chatbubble-ellipses-outline" message="暂无消息" />
          )
        }
      />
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
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  item: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    marginLeft: 15,
    justifyContent: 'center',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  nickname: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  time: {
    fontSize: 12,
    color: '#999',
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
  },
  listContent: {
    flexGrow: 1,
  },
  skeletonLine: {
    marginTop: 10,
  },
});

export default ConversationListScreen;
