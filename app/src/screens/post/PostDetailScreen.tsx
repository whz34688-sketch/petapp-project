import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Dimensions, Modal, TextInput } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { getPostDetail, Post, addComment, getComments } from '../../services/posts';
import InteractionBar from '../../components/InteractionBar';
import CommentSheet from '../../components/CommentSheet';
import ShareSheet from '../../components/ShareSheet';
import FollowButton from '../../components/FollowButton';
import { config } from '../../config';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { useLoginGuard } from '../../hooks/useLoginGuard';

const { width, height } = Dimensions.get('window');

const PostDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { postId } = route.params;
  const { requireLogin } = useLoginGuard();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    fetchPost();
  }, [postId]);

  const fetchPost = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [data, commentList] = await Promise.all([
        getPostDetail(postId),
        getComments(postId),
      ]);
      setPost(data);
      setComments(commentList || []);
    } catch (error) {
      console.error('Error fetching post detail:', error);
      setError('帖子详情加载失败，请重试');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleAddComment = () => {
    requireLogin(async () => {
      if (!newComment.trim() || !post) return;
      try {
        await addComment(post.id, newComment);
        setNewComment('');
        fetchPost(true);
      } catch (error) {
        console.error('Error adding comment:', error);
      }
    });
  };

  const renderSkeleton = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>详情</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Skeleton width={width} height={height * 0.5} borderRadius={0} />
        <View style={styles.content}>
          <View style={styles.authorBar}>
            <View style={styles.authorInfo}>
              <Skeleton width={40} height={40} borderRadius={20} style={{ marginRight: 10 }} />
              <Skeleton width={96} height={18} />
            </View>
            <Skeleton width={62} height={30} borderRadius={15} />
          </View>
          <Skeleton width="92%" height={16} />
          <Skeleton width="65%" height={16} style={styles.skeletonGap} />
          <Skeleton width={92} height={28} borderRadius={14} style={styles.skeletonGap} />
          <View style={styles.commentsPreview}>
            <Skeleton width={76} height={20} />
            {[0, 1, 2].map((item) => (
              <View key={item} style={styles.commentSkeletonItem}>
                <Skeleton width={30} height={30} borderRadius={15} />
                <View style={styles.commentSkeletonText}>
                  <Skeleton width="35%" height={12} />
                  <Skeleton width="80%" height={14} style={styles.skeletonGapSmall} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );

  if (loading && !post) {
    return renderSkeleton();
  }

  if (error && !post) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>详情</Text>
          <View style={{ width: 24 }} />
        </View>
        <ErrorState message={error} onRetry={() => fetchPost()} style={styles.errorState} />
      </View>
    );
  }

  if (!post) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>详情</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.mediaContainer}>
          {post.mediaType === 'video' ? (
            <Video
              source={{ uri: post.mediaUrls[0] }}
              style={styles.media}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay
              isLooping
              useNativeControls
            />
          ) : (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {post.mediaUrls.map((url, index) => (
                <Image key={index} source={{ uri: url }} style={styles.media} resizeMode="contain" />
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.authorBar}>
            <TouchableOpacity 
              style={styles.authorInfo}
              onPress={() => navigation.navigate('OtherProfile', { userId: post.userId })}
            >
              {post.author?.avatarUrl ? (
                <Image source={{ uri: post.author.avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPlaceholder]}>
                  <Ionicons name="person" size={20} color="#999" />
                </View>
              )}
              <Text style={styles.nickname}>{post.author?.nickname || '未知用户'}</Text>
            </TouchableOpacity>
            <FollowButton userId={post.userId} initialIsFollowing={post.isFollowing || false} />
          </View>

          <Text style={styles.description}>{post.description}</Text>
          
          <TouchableOpacity 
            style={styles.breedTag}
            onPress={() => navigation.navigate('BreedDetail', { breedId: post.breedId })}
          >
            <Ionicons name="paw" size={14} color="#FF8C00" />
            <Text style={styles.breedTagText}>相关品种</Text>
          </TouchableOpacity>

          <View style={styles.commentsPreview}>
            <View style={styles.commentsHeader}>
              <Text style={styles.commentsTitle}>评论</Text>
              <TouchableOpacity onPress={() => setShowComments(true)}>
                <Text style={styles.commentsMore}>查看全部</Text>
              </TouchableOpacity>
            </View>
            {comments.length > 0 ? (
              comments.slice(0, 3).map((comment) => (
                <View key={comment.id} style={styles.commentItem}>
                  {comment.author?.avatarUrl ? (
                    <Image source={{ uri: comment.author.avatarUrl }} style={styles.commentAvatar} />
                  ) : (
                    <View style={[styles.commentAvatar, styles.avatarPlaceholder]}>
                      <Ionicons name="person" size={16} color="#999" />
                    </View>
                  )}
                  <View style={styles.commentBody}>
                    <Text style={styles.commentAuthor}>{comment.author?.nickname || '用户'}</Text>
                    <Text style={styles.commentText}>{comment.content}</Text>
                  </View>
                </View>
              ))
            ) : (
              <EmptyState icon="chatbubble-outline" message="还没有评论" style={styles.commentEmpty} />
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="说点什么..."
            value={newComment}
            onChangeText={setNewComment}
          />
          <TouchableOpacity onPress={handleAddComment}>
            <Text style={styles.sendText}>发布</Text>
          </TouchableOpacity>
        </View>
        <InteractionBar 
          postId={post.id}
          likeCount={post.likeCount}
          commentCount={post.commentCount}
          favoriteCount={post.favoriteCount}
          isLiked={post.isLiked}
          isFavorited={post.isFavorited}
          onShowComments={() => setShowComments(true)}
          onShare={() => setShowShare(true)}
        />
      </View>

      <Modal visible={showComments} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <CommentSheet postId={post.id} onClose={() => setShowComments(false)} />
          </View>
        </View>
      </Modal>

      <ShareSheet 
        visible={showShare} 
        onClose={() => setShowShare(false)} 
        shareUrl={`${config.shareBaseUrl}/posts/${post.id}`} 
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
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorState: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scrollContent: {
    paddingBottom: 150,
  },
  mediaContainer: {
    width: width,
    height: height * 0.5,
    backgroundColor: '#F0F0F0',
  },
  media: {
    width: width,
    height: '100%',
  },
  content: {
    padding: 15,
  },
  authorBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  avatarPlaceholder: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nickname: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
    marginBottom: 15,
  },
  breedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5E6',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  breedTagText: {
    color: '#FF8C00',
    fontSize: 12,
    marginLeft: 5,
  },
  commentsPreview: {
    marginTop: 22,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  commentsTitle: {
    color: '#222',
    fontSize: 17,
    fontWeight: '700',
  },
  commentsMore: {
    color: '#FF8C00',
    fontSize: 13,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  commentAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 10,
  },
  commentBody: {
    flex: 1,
  },
  commentAuthor: {
    color: '#777',
    fontSize: 12,
    marginBottom: 3,
  },
  commentText: {
    color: '#333',
    fontSize: 14,
    lineHeight: 20,
  },
  commentEmpty: {
    paddingVertical: 24,
  },
  skeletonGap: {
    marginTop: 10,
  },
  skeletonGapSmall: {
    marginTop: 6,
  },
  commentSkeletonItem: {
    flexDirection: 'row',
    marginTop: 14,
  },
  commentSkeletonText: {
    flex: 1,
    marginLeft: 10,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  input: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 15,
    height: 36,
    marginRight: 10,
  },
  sendText: {
    color: '#FF8C00',
    fontWeight: 'bold',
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

export default PostDetailScreen;
