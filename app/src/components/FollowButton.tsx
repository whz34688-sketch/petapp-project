import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { followUser, unfollowUser } from '../services/posts';
import { useLoginGuard } from '../hooks/useLoginGuard';

interface FollowButtonProps {
  userId: string;
  initialIsFollowing: boolean;
}

const FollowButton: React.FC<FollowButtonProps> = ({ userId, initialIsFollowing }) => {
  const { requireLogin } = useLoginGuard();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);

  const handlePress = async () => {
    setLoading(true);
    try {
      if (isFollowing) {
        await unfollowUser(userId);
      } else {
        await followUser(userId);
      }
      setIsFollowing(!isFollowing);
    } catch (error) {
      console.error('Follow toggle error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity 
      style={[styles.btn, isFollowing ? styles.followingBtn : styles.followBtn]} 
      onPress={() => requireLogin(handlePress)}
      disabled={loading}
    >
      <Text style={[styles.text, isFollowing && styles.followingText]}>
        {isFollowing ? '已关注' : '关注'}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
  },
  followBtn: {
    backgroundColor: '#FF8C00',
    borderColor: '#FF8C00',
  },
  followingBtn: {
    backgroundColor: 'white',
    borderColor: '#DDD',
  },
  text: {
    fontWeight: 'bold',
    fontSize: 14,
    color: 'white',
  },
  followingText: {
    color: '#666',
  },
});

export default FollowButton;
