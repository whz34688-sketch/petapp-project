import React, { useState, useEffect, useCallback } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getUserProfile, getUserPosts, getUserLikes, getUserFavorites } from '../../services/users';
import PostGrid from '../../components/PostGrid';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const ORANGE = '#FF8C00';

const ProfileScreen = () => {
  const { user: authUser } = useAuth();
  const navigation = useNavigation<any>();
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'posts' | 'favorites' | 'likes'>('posts');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (isRefresh = false) => {
    const userId = authUser?.id;
    if (!userId) return;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      // Fetch profile
      const fullProfile = await getUserProfile(userId);
      setUser(fullProfile);

      // Fetch tab data
      let result;
      if (activeTab === 'posts') result = await getUserPosts(userId);
      else if (activeTab === 'likes') result = await getUserLikes(userId);
      else if (activeTab === 'favorites') result = await getUserFavorites(userId);
      setData(result || []);
    } catch (error) {
      console.error('Error fetching profile data:', error);
      setError('个人主页加载失败，请重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authUser, activeTab]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const displayUser = user || authUser;
  const isGuest = displayUser?.authProvider === 'guest';
  const authBadgeText = isGuest ? '游客账号' : displayUser?.authProvider === 'phone' ? '手机号账号' : '账号';
  const emptyMessage = activeTab === 'posts' ? '还没有作品' : activeTab === 'favorites' ? '还没有收藏' : '还没有喜欢';

  const renderProfileSkeleton = () => (
    <View>
      <View style={styles.header}>
        <Skeleton width={80} height={80} borderRadius={40} />
        <View style={styles.statsContainer}>
          {[0, 1, 2].map((item) => (
            <View key={item} style={styles.statItem}>
              <Skeleton width={42} height={20} />
              <Skeleton width={28} height={12} style={styles.statSkeletonLabel} />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.infoSection}>
        <Skeleton width="40%" height={22} />
        <Skeleton width="62%" height={14} style={styles.skeletonGap} />
        <Skeleton height={36} borderRadius={5} style={styles.skeletonGap} />
      </View>
      {renderGridSkeleton()}
    </View>
  );

  const renderGridSkeleton = () => (
    <View style={styles.gridSkeleton}>
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <Skeleton key={item} width="32.8%" height={126} borderRadius={2} />
      ))}
    </View>
  );

  if (loading && !user) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.topBar}>
          <View />
          <TouchableOpacity onPress={() => navigation.navigate('Settings')} hitSlop={10}>
            <Ionicons name="settings-outline" size={24} color="#333" />
          </TouchableOpacity>
        </View>
        {renderProfileSkeleton()}
      </ScrollView>
    );
  }

  if (!displayUser) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="person-circle-outline"
          message="请先登录"
          ctaLabel="登录"
          onPress={() => navigation.navigate('Login')}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchData(true)}
          tintColor={ORANGE}
          colors={[ORANGE]}
        />
      }
    >
      <View style={styles.topBar}>
        <View />
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} hitSlop={10}>
          <Ionicons name="settings-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {isGuest && (
        <View style={styles.guestBanner}>
          <Text style={styles.guestBannerText}>登录后可同步数据，享受完整功能</Text>
          <TouchableOpacity style={styles.guestLoginBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.guestLoginText}>登录</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.header}>
        {displayUser.avatarUrl ? (
          <Image source={{ uri: displayUser.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Ionicons name="person" size={40} color="#999" />
          </View>
        )}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{displayUser.followingCount || 0}</Text>
            <Text style={styles.statLabel}>关注</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{displayUser.followerCount || 0}</Text>
            <Text style={styles.statLabel}>粉丝</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{displayUser.likedCount || 0}</Text>
            <Text style={styles.statLabel}>获赞</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.nickname}>{displayUser.nickname}</Text>
        <Text style={styles.bio}>{displayUser.bio || '暂无简介'}</Text>
        <View style={styles.authBadge}>
          <Text style={styles.authBadgeText}>{authBadgeText}</Text>
        </View>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate('EditProfile')}
        >
          <Text style={styles.editBtnText}>编辑资料</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'posts' && styles.activeTab]}
          onPress={() => setActiveTab('posts')}
        >
          <Text style={[styles.tabText, activeTab === 'posts' && styles.activeTabText]}>作品</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'favorites' && styles.activeTab]}
          onPress={() => setActiveTab('favorites')}
        >
          <Text style={[styles.tabText, activeTab === 'favorites' && styles.activeTabText]}>收藏</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'likes' && styles.activeTab]}
          onPress={() => setActiveTab('likes')}
        >
          <Text style={[styles.tabText, activeTab === 'likes' && styles.activeTabText]}>喜欢</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <ErrorState message={error} onRetry={() => fetchData()} />
      ) : loading ? (
        renderGridSkeleton()
      ) : data.length > 0 ? (
        <PostGrid posts={data} />
      ) : (
        <EmptyState icon="images-outline" message={emptyMessage} />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  topBar: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  guestBanner: {
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FFF7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guestBannerText: {
    flex: 1,
    color: '#A35A00',
    fontSize: 13,
  },
  guestLoginBtn: {
    marginLeft: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#FF8C00',
  },
  guestLoginText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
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
    backgroundColor: '#F0F0F0',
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
    marginBottom: 8,
  },
  authBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#F0F0F0',
    marginBottom: 15,
  },
  authBadgeText: {
    color: '#777',
    fontSize: 12,
  },
  editBtn: {
    backgroundColor: '#F0F0F0',
    borderRadius: 5,
    paddingVertical: 8,
    alignItems: 'center',
  },
  editBtnText: {
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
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
  tabText: {
    color: '#999',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#333',
  },
  statSkeletonLabel: {
    marginTop: 6,
  },
  skeletonGap: {
    marginTop: 10,
  },
  gridSkeleton: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    paddingTop: 2,
  },
});

export default ProfileScreen;
