import React, { useState, useEffect } from 'react';
import {
  Dimensions,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getBreedDetail, getBreedPosts, Breed } from '../../services/breeds';
import PostGrid from '../../components/PostGrid';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const { width } = Dimensions.get('window');
const ORANGE = '#FF8C00';

const BreedDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { breedId } = route.params;
  const [breed, setBreed] = useState<Breed | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [breedId]);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [breedData, postsData] = await Promise.all([
        getBreedDetail(breedId),
        getBreedPosts(breedId)
      ]);
      setBreed(breedData);
      setPosts(postsData);
    } catch (error) {
      console.error('Error fetching breed details:', error);
      setError('品种详情加载失败，请重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const renderSkeleton = () => (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchData(true)}
          tintColor={ORANGE}
          colors={[ORANGE]}
        />
      }
    >
      <Skeleton width={width} height={width} borderRadius={0} />
      <View style={styles.infoSection}>
        <Skeleton width="48%" height={28} />
        <Skeleton width="36%" height={16} style={styles.skeletonGap} />
        <View style={styles.traitsContainer}>
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} width={72} height={24} borderRadius={4} style={styles.traitSkeleton} />
          ))}
        </View>
        <Skeleton height={120} borderRadius={12} style={styles.skeletonGap} />
        <Skeleton width="35%" height={20} style={styles.skeletonGap} />
        <View style={styles.gridSkeleton}>
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} width={(width - 44) / 3} height={(width - 44) / 3} borderRadius={4} />
          ))}
        </View>
      </View>
    </ScrollView>
  );

  if (loading && !breed) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
        </View>
        {renderSkeleton()}
      </View>
    );
  }

  if (error && !breed) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
        </View>
        <ErrorState message={error} onRetry={() => fetchData()} style={styles.errorState} />
      </View>
    );
  }

  if (!breed) return null;

  const formatPrice = (min: number, max: number) => {
    if (min === 0 && max === 0) return '免费/领养';
    if (min === max) return `￥${min}`;
    return `￥${min} - ${max}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchData(true)}
            tintColor={ORANGE}
            colors={[ORANGE]}
          />
        }
      >
        <Image source={{ uri: breed.coverUrl || undefined }} style={styles.coverImage} />
        
        <View style={styles.infoSection}>
          <Text style={styles.nameZh}>{breed.nameZh}</Text>
          <Text style={styles.nameEn}>{breed.nameEn}</Text>
          
          <View style={styles.traitsContainer}>
            {breed.traits.map(trait => (
              <View key={trait} style={styles.traitBadge}>
                <Text style={styles.traitText}>{trait}</Text>
              </View>
            ))}
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>体型</Text>
              <Text style={styles.detailValue}>{breed.size || '未知'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>价格预算</Text>
              <Text style={styles.detailValue}>{formatPrice(breed.priceMin, breed.priceMax)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>运动量</Text>
              <Text style={styles.detailValue}>{breed.exerciseLevel || '未知'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>粘人程度</Text>
              <Text style={styles.detailValue}>{breed.affectionLevel || '未知'}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>养护说明</Text>
          <View style={styles.careGrid}>
            <View style={styles.careItem}>
              <Text style={styles.careLabel}>被毛护理</Text>
              <Text style={styles.careValue}>{breed.careHair}</Text>
            </View>
            <View style={styles.careItem}>
              <Text style={styles.careLabel}>掉毛情况</Text>
              <Text style={styles.careValue}>{breed.careShedding}</Text>
            </View>
            <View style={styles.careItem}>
              <Text style={styles.careLabel}>美容需求</Text>
              <Text style={styles.careValue}>{breed.careGrooming}</Text>
            </View>
            <View style={styles.careItem}>
              <Text style={styles.careLabel}>运动需求</Text>
              <Text style={styles.careValue}>{breed.careExercise}</Text>
            </View>
          </View>
          
          <Text style={styles.subSectionTitle}>性格特点</Text>
          <Text style={styles.sectionContent}>{breed.careCharacter}</Text>
          
          <Text style={styles.subSectionTitle}>健康说明</Text>
          <Text style={styles.sectionContent}>{breed.careHealth}</Text>

          <Text style={styles.sectionTitle}>适合人群</Text>
          <View style={styles.suitableContainer}>
            {breed.suitableFor.map((item, index) => (
              <View key={index} style={styles.suitableBadge}>
                <Text style={styles.suitableText}>{item}</Text>
              </View>
            ))}
            {breed.goodForBeginner && (
              <View style={[styles.suitableBadge, { backgroundColor: '#E0FFE0' }]}>
                <Text style={[styles.suitableText, { color: '#008000' }]}>适合新手</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.postSection}>
          <Text style={styles.sectionTitle}>该品种的用户内容</Text>
          {posts.length > 0 ? (
            <PostGrid posts={posts} />
          ) : (
            <EmptyState icon="images-outline" message="暂无相关帖子" style={styles.compactEmpty} />
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorState: {
    flex: 1,
    paddingTop: 120,
  },
  header: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
  },
  backBtn: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 8,
  },
  coverImage: {
    width: width,
    height: width,
    resizeMode: 'cover',
  },
  infoSection: {
    padding: 20,
  },
  nameZh: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  nameEn: {
    fontSize: 16,
    color: '#666',
    marginBottom: 15,
  },
  traitsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  traitBadge: {
    backgroundColor: '#FFF0E0',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 8,
  },
  traitText: {
    color: '#FF8C00',
    fontSize: 12,
  },
  traitSkeleton: {
    marginRight: 8,
    marginBottom: 8,
  },
  detailCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 15,
    marginBottom: 25,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  detailLabel: {
    color: '#666',
  },
  detailValue: {
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 10,
  },
  subSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 5,
    marginBottom: 5,
    color: '#333',
  },
  sectionContent: {
    fontSize: 14,
    lineHeight: 22,
    color: '#444',
    marginBottom: 20,
  },
  careGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  careItem: {
    width: '48%',
    backgroundColor: '#F5F7FA',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  careLabel: {
    fontSize: 12,
    color: '#909399',
    marginBottom: 4,
  },
  careValue: {
    fontSize: 13,
    color: '#303133',
    fontWeight: '500',
  },
  suitableContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  suitableBadge: {
    backgroundColor: '#F0F2F5',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 8,
  },
  suitableText: {
    color: '#606266',
    fontSize: 12,
  },
  postSection: {
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  skeletonGap: {
    marginTop: 12,
  },
  gridSkeleton: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    marginTop: 12,
  },
  compactEmpty: {
    paddingVertical: 28,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 20,
  },
});

export default BreedDetailScreen;
