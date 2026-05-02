import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, FlatList, TouchableOpacity, Dimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

interface Post {
  id: string;
  mediaUrls: string[];
  mediaType: 'image' | 'video';
  coverUrl?: string;
}

interface PostGridProps {
  posts: Post[];
  onRefresh?: () => void;
  refreshing?: boolean;
}

const { width } = Dimensions.get('window');
const itemSize = width / 3 - 2;

const GridItem = ({ item, navigation }: { item: Post, navigation: any }) => {
  const [error, setError] = useState(false);

  return (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
    >
      {error ? (
        <View style={[styles.image, styles.placeholder]}>
          <Ionicons name="image-outline" size={32} color="#999" />
        </View>
      ) : (
        <Image
          source={{ uri: item.coverUrl || (item.mediaUrls && item.mediaUrls[0]) }}
          style={styles.image}
          onError={() => setError(true)}
        />
      )}
      {item.mediaType === 'video' && (
        <View style={styles.videoIcon}>
          <Ionicons name="play" size={16} color="white" />
        </View>
      )}
    </TouchableOpacity>
  );
};

const PostGrid: React.FC<PostGridProps> = ({ posts, onRefresh, refreshing }) => {
  const navigation = useNavigation<any>();

  if (!posts || posts.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>暂无内容</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={posts}
      renderItem={({ item }) => <GridItem item={item} navigation={navigation} />}
      keyExtractor={item => item.id}
      numColumns={3}
      onRefresh={onRefresh}
      refreshing={refreshing}
      scrollEnabled={false}
    />
  );
};

const styles = StyleSheet.create({
  item: {
    width: itemSize,
    height: itemSize,
    margin: 1,
    position: 'relative',
    backgroundColor: '#F5F5F5',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EEE',
  },
  videoIcon: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    padding: 2,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 14,
  },
});

export default PostGrid;
