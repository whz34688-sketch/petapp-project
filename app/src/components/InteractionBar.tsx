import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { likePost, unlikePost, favoritePost, unfavoritePost } from '../services/posts';
import { useLoginGuard } from '../hooks/useLoginGuard';

interface InteractionBarProps {
  postId: string;
  likeCount: number;
  commentCount: number;
  favoriteCount: number;
  isLiked?: boolean;
  isFavorited?: boolean;
  onShowComments: () => void;
  onShare: () => void;
}

const InteractionBar: React.FC<InteractionBarProps> = ({ 
  postId, likeCount: initialLikeCount, commentCount, favoriteCount: initialFavoriteCount, 
  isLiked: initialIsLiked, isFavorited: initialIsFavorited,
  onShowComments, onShare 
}) => {
  const { requireLogin } = useLoginGuard();
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isFavorited, setIsFavorited] = useState(initialIsFavorited);
  const [favoriteCount, setFavoriteCount] = useState(initialFavoriteCount);

  const toggleLike = async () => {
    try {
      if (isLiked) {
        await unlikePost(postId);
        setLikeCount(prev => prev - 1);
      } else {
        await likePost(postId);
        setLikeCount(prev => prev + 1);
      }
      setIsLiked(!isLiked);
    } catch (error) {}
  };

  const toggleFavorite = async () => {
    try {
      if (isFavorited) {
        await unfavoritePost(postId);
        setFavoriteCount(prev => prev - 1);
      } else {
        await favoritePost(postId);
        setFavoriteCount(prev => prev + 1);
      }
      setIsFavorited(!isFavorited);
    } catch (error) {}
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.item} onPress={() => requireLogin(toggleLike)}>
        <Ionicons name={isLiked ? "heart" : "heart-outline"} size={24} color={isLiked ? "red" : "#666"} />
        <Text style={styles.count}>{likeCount}</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.item} onPress={() => requireLogin(onShowComments)}>
        <Ionicons name="chatbubble-outline" size={24} color="#666" />
        <Text style={styles.count}>{commentCount}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.item} onPress={() => requireLogin(toggleFavorite)}>
        <Ionicons name={isFavorited ? "star" : "star-outline"} size={24} color={isFavorited ? "#FFD700" : "#666"} />
        <Text style={styles.count}>{favoriteCount}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.item} onPress={onShare}>
        <Ionicons name="share-social-outline" size={24} color="#666" />
        <Text style={styles.count}>分享</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: 'white',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    marginLeft: 5,
    fontSize: 14,
    color: '#666',
  },
});

export default InteractionBar;
