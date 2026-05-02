import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Dimensions,
  FlatList,
  LayoutChangeEvent,
  Modal,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { getFeed, Post } from '../../services/posts';
import FeedItem from '../../components/FeedItem';
import CommentSheet from '../../components/CommentSheet';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const ORANGE = '#FF8C00';
const fallbackHeight = Dimensions.get('window').height - 49;

const FeedScreen = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [containerHeight, setContainerHeight] = useState(0);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const postsRef = useRef<Post[]>([]);

  useEffect(() => {
    fetchFeed();
  }, []);

  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
        setActivePostId(null);
      };
    }, []),
  );

  const fetchFeed = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await getFeed();
      setPosts(data);
      setActiveIndex(0);
      setActivePostId(data[0]?.id ?? null);
    } catch (error) {
      console.error('Error fetching feed:', error);
      setError('内容加载失败，请重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const firstVisible = viewableItems[0];
      setActivePostId(firstVisible.item.id);
      setActiveIndex(firstVisible.index ?? 0);
    }
  }).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  const handleShowComments = (postId: string) => {
    setSelectedPostId(postId);
    setShowComments(true);
  };

  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;
    setContainerHeight(prevHeight => prevHeight === nextHeight ? prevHeight : nextHeight);
  }, []);

  const getItemLayout = useCallback((_: ArrayLike<Post | null> | null | undefined, index: number) => ({
    length: containerHeight || fallbackHeight,
    offset: (containerHeight || fallbackHeight) * index,
    index,
  }), [containerHeight]);

  const renderFeedSkeleton = () => (
    <View style={[styles.skeletonCard, { height: containerHeight || fallbackHeight }]}>
      <Skeleton height="100%" borderRadius={0} backgroundColor="#242424" />
      <View style={styles.skeletonOverlay}>
        <View style={styles.skeletonRightBar}>
          <Skeleton width={50} height={50} borderRadius={25} backgroundColor="#3A3A3A" />
          {[0, 1, 2].map((item) => (
            <View key={item} style={styles.skeletonAction}>
              <Skeleton width={38} height={38} borderRadius={19} backgroundColor="#3A3A3A" />
              <Skeleton width={28} height={10} borderRadius={5} backgroundColor="#3A3A3A" />
            </View>
          ))}
        </View>
        <View style={styles.skeletonBottom}>
          <Skeleton width={130} height={18} backgroundColor="#3A3A3A" />
          <Skeleton width={220} height={14} backgroundColor="#3A3A3A" />
        </View>
      </View>
    </View>
  );

  const preloadPost = posts[activeIndex + 1];
  const preloadVideoUri = preloadPost?.mediaType === 'video' ? preloadPost.mediaUrls[0] : null;

  return (
    <View style={styles.container} onLayout={handleContainerLayout}>
      {containerHeight > 0 && (
        <FlatList<Post | null>
          data={loading && posts.length === 0 ? [null, null] : posts}
          renderItem={({ item }) => item ? (
              <FeedItem
                post={item}
                isActive={isScreenFocused && item.id === activePostId}
                onShowComments={handleShowComments}
                itemHeight={containerHeight}
                shouldPreload={item.id === preloadPost?.id}
              />
            ) : renderFeedSkeleton()
          }
          keyExtractor={(item, index) => item?.id ?? `feed-skeleton-${index}`}
          getItemLayout={getItemLayout}
          snapToInterval={containerHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchFeed(true)}
              tintColor={ORANGE}
              colors={[ORANGE]}
            />
          }
          ListEmptyComponent={
            error ? (
              <ErrorState
                message={error}
                onRetry={() => fetchFeed()}
                style={[styles.stateContainer, { height: containerHeight || fallbackHeight }]}
              />
            ) : (
              <EmptyState
                icon="images-outline"
                message="还没有内容"
                style={[styles.stateContainer, { height: containerHeight || fallbackHeight }]}
              />
            )
          }
        />
      )}

      {preloadVideoUri && (
        <Video
          source={{ uri: preloadVideoUri }}
          style={styles.preloadVideo}
          resizeMode={ResizeMode.COVER}
          shouldPlay={false}
          isMuted
        />
      )}

      <Modal
        visible={showComments}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowComments(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedPostId && (
              <CommentSheet 
                postId={selectedPostId} 
                onClose={() => setShowComments(false)} 
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  stateContainer: {
    backgroundColor: '#fff',
  },
  skeletonCard: {
    width: '100%',
    backgroundColor: '#111',
  },
  skeletonOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 20,
  },
  skeletonRightBar: {
    position: 'absolute',
    right: 10,
    bottom: 100,
    alignItems: 'center',
  },
  skeletonAction: {
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  skeletonBottom: {
    gap: 12,
    marginBottom: 20,
  },
  preloadVideo: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '70%',
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
});

export default FeedScreen;
