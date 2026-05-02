import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Image, Dimensions, TouchableOpacity } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Post, likePost, unlikePost, favoritePost, unfavoritePost } from '../services/posts';
import { useLoginGuard } from '../hooks/useLoginGuard';

const { width, height } = Dimensions.get('window');

interface FeedItemProps {
  post: Post;
  isActive: boolean;
  onShowComments: (postId: string) => void;
  itemHeight?: number;
  shouldPreload?: boolean;
}

const FeedItem: React.FC<FeedItemProps> = ({ post, isActive, onShowComments, itemHeight }) => {
  const navigation = useNavigation<any>();
  const { requireLogin } = useLoginGuard();
  const videoRef = useRef<Video>(null);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [isFavorited, setIsFavorited] = useState(post.isFavorited);
  const [favoriteCount, setFavoriteCount] = useState(post.favoriteCount);
  const [mediaError, setMediaError] = useState(false);
  const [isPausedByUser, setIsPausedByUser] = useState(false);

  useEffect(() => {
    if (post.mediaType !== 'video') return;

    const syncPlayback = async () => {
      try {
        if (isActive && !isPausedByUser) {
          await videoRef.current?.playAsync();
        } else {
          await videoRef.current?.pauseAsync();
        }
      } catch (error) {
        console.log('Video playback error:', error);
      }
    };

    syncPlayback();
  }, [isActive, isPausedByUser, post.mediaType]);

  useEffect(() => {
    if (!isActive && isPausedByUser) {
      setIsPausedByUser(false);
    }
  }, [isActive, isPausedByUser]);

  useEffect(() => {
    return () => {
      videoRef.current?.unloadAsync().catch(() => undefined);
    };
  }, []);

  const toggleLike = async () => {
    try {
      if (isLiked) {
        await unlikePost(post.id);
        setLikeCount(prev => prev - 1);
      } else {
        await likePost(post.id);
        setLikeCount(prev => prev + 1);
      }
      setIsLiked(!isLiked);
    } catch (error) {
      console.error('Like toggle error:', error);
    }
  };

  const toggleFavorite = async () => {
    try {
      if (isFavorited) {
        await unfavoritePost(post.id);
        setFavoriteCount(prev => prev - 1);
      } else {
        await favoritePost(post.id);
        setFavoriteCount(prev => prev + 1);
      }
      setIsFavorited(!isFavorited);
    } catch (error) {
      console.error('Favorite toggle error:', error);
    }
  };

  const toggleVideoPlayback = () => {
    if (post.mediaType === 'video' && isActive) {
      setIsPausedByUser(prev => !prev);
    }
  };

  return (
    <View style={[styles.container, { height: itemHeight || (height - 49) }]}>
      {post.mediaType === 'video' ? (
        <TouchableOpacity activeOpacity={1} onPress={toggleVideoPlayback} style={styles.media}>
          <Video
            ref={videoRef}
            source={{ uri: post.mediaUrls[0] }}
            style={styles.media}
            resizeMode={ResizeMode.COVER}
            shouldPlay={false}
            isLooping
            onError={(error) => {
              console.log('Video error:', error);
              setMediaError(true);
            }}
          />
          {mediaError && (
            <View style={[styles.media, styles.mediaPlaceholder, styles.absoluteMedia]}>
              <Ionicons name="videocam-off-outline" size={64} color="#666" />
              <Text style={{ color: '#666', marginTop: 10 }}>视频加载失败</Text>
            </View>
          )}
          {isActive && isPausedByUser && (
            <View style={styles.pauseOverlay}>
              <Ionicons name="play" size={34} color="white" />
            </View>
          )}
        </TouchableOpacity>
      ) : (
        mediaError ? (
          <View style={[styles.media, styles.mediaPlaceholder]}>
            <Ionicons name="image-outline" size={64} color="#666" />
            <Text style={{ color: '#666', marginTop: 10 }}>图片加载失败</Text>
          </View>
        ) : (
          <Image
            source={{ uri: post.mediaUrls[0] }}
            style={styles.media}
            onError={() => setMediaError(true)}
          />
        )
      )}

      <View style={styles.overlay}>
        <View style={styles.rightBar}>
          <TouchableOpacity
            style={styles.barItem}
            onPress={() => navigation.navigate('OtherProfile', { userId: post.userId })}
          >
            {post.author?.avatarUrl ? (
              <Image source={{ uri: post.author.avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={24} color="#999" />
              </View>
            )}
            <View style={styles.followBadge}>
              <Ionicons name="add" size={12} color="white" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.barItem} onPress={() => requireLogin(toggleLike)}>
            <Ionicons name={isLiked ? "heart" : "heart-outline"} size={35} color={isLiked ? "red" : "white"} />
            <Text style={styles.barText}>{likeCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.barItem} onPress={() => requireLogin(() => onShowComments(post.id))}>
            <Ionicons name="chatbubble-ellipses" size={35} color="white" />
            <Text style={styles.barText}>{post.commentCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.barItem} onPress={() => requireLogin(toggleFavorite)}>
            <Ionicons name={isFavorited ? "star" : "star-outline"} size={35} color={isFavorited ? "#FFD700" : "white"} />
            <Text style={styles.barText}>{favoriteCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.barItem}>
            <Ionicons name="share-social" size={35} color="white" />
            <Text style={styles.barText}>分享</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomInfo}>
          <Text style={styles.nickname}>@{post.author?.nickname || '未知用户'}</Text>
          <Text style={styles.description} numberOfLines={2}>{post.description}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: width,
    backgroundColor: 'black',
  },
  media: {
    width: width,
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  rightBar: {
    position: 'absolute',
    right: 10,
    bottom: 100,
    alignItems: 'center',
  },
  barItem: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'white',
  },
  avatarPlaceholder: {
    backgroundColor: '#666',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaPlaceholder: {
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  absoluteMedia: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  pauseOverlay: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 58,
    height: 58,
    marginLeft: -29,
    marginTop: -29,
    borderRadius: 29,
    backgroundColor: 'rgba(0,0,0,0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  followBadge: {
    position: 'absolute',
    bottom: -5,
    backgroundColor: '#FF8C00',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  barText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  bottomInfo: {
    width: width * 0.7,
    marginBottom: 20,
  },
  nickname: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  description: {
    color: 'white',
    fontSize: 14,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});

export default FeedItem;
