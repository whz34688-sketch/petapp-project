import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { getUserProfile, getUserPosts } from '../../services/users';
import { followUser, unfollowUser } from '../../services/posts';
import { createConversation } from '../../services/chat';
import PostGrid from '../../components/PostGrid';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useLoginGuard } from '../../hooks/useLoginGuard';

const OtherProfileScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { requireLogin } = useLoginGuard();
  const { userId } = route.params;
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    fetchData();
  }, [userId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [profile, userPosts] = await Promise.all([
        getUserProfile(userId),
        getUserPosts(userId)
      ]);
      setUser(profile);
      setPosts(userPosts);
      setIsFollowing(profile.isFollowing);
    } catch (error) {
      console.error('Error fetching other user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = () => {
    requireLogin(async () => {
      try {
        if (isFollowing) {
          await unfollowUser(userId);
        } else {
          await followUser(userId);
        }
        setIsFollowing(!isFollowing);
      } catch (error) {
        console.error('Follow error:', error);
      }
    });
  };

  const handleMessage = () => {
    requireLogin(async () => {
      try {
        const conversation = await createConversation(userId);
        navigation.navigate('Chat', {
          conversationId: conversation.id,
          otherUser: conversation.peer || user,
        });
      } catch (error) {
        console.error('Create conversation error:', error);
        Alert.alert('提示', '无法创建会话，请稍后重试');
      }
    });
  };

  if (loading || !user) return <View style={styles.loading}><Text>加载中...</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        {user.avatarUrl ? (
          <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Ionicons name="person" size={40} color="#999" />
          </View>
        )}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{user.followingCount}</Text>
            <Text style={styles.statLabel}>关注</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{user.followerCount}</Text>
            <Text style={styles.statLabel}>粉丝</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{user.likedCount}</Text>
            <Text style={styles.statLabel}>获赞</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.nickname}>{user.nickname}</Text>
        <Text style={styles.bio}>{user.bio || '暂无简介'}</Text>
        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.actionBtn, isFollowing ? styles.unfollowBtn : styles.followBtn]}
            onPress={handleFollow}
          >
            <Text style={[styles.actionBtnText, isFollowing && styles.unfollowBtnText]}>
              {isFollowing ? '已关注' : '关注'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleMessage}>
            <Text style={styles.actionBtnText}>私信</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabs}>
        <View style={[styles.tab, styles.activeTab]}>
          <Text style={styles.activeTabText}>作品</Text>
        </View>
      </View>

      <PostGrid posts={posts} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBar: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  infoSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  nickname: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  bio: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 36,
    borderRadius: 5,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  followBtn: {
    backgroundColor: '#FF8C00',
  },
  unfollowBtn: {
    backgroundColor: '#F0F0F0',
  },
  actionBtnText: {
    fontWeight: 'bold',
    color: '#333',
  },
  unfollowBtnText: {
    color: '#999',
  },
  tabs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    marginTop: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#333',
  },
  activeTabText: {
    color: '#333',
    fontWeight: 'bold',
  },
});

export default OtherProfileScreen;
