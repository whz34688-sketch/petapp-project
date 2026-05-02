import React, { useState, useEffect } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getBreeds, filterBreeds, Breed } from '../../services/breeds';
import BreedCard from '../../components/BreedCard';
import FilterPanel from '../../components/FilterPanel';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const traits = ['首页', '筛选', '可爱粘人', '慵懒高贵', '活泼好动', '聪明通人性', '温柔治愈', '帅气有气场', '呆萌搞怪'];
const ORANGE = '#FF8C00';
const cardWidth = (Dimensions.get('window').width - 24) / 2;

const MainScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [petType, setPetType] = useState<'dog' | 'cat'>('dog');
  const [selectedTrait, setSelectedTrait] = useState('首页');
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFilterVisible, setIsFilterVisible] = useState(false);

  useEffect(() => {
    if (route.params?.type) {
      setPetType(route.params.type);
    }
  }, [route.params?.type]);

  useEffect(() => {
    fetchBreeds();
    setSelectedTrait('首页');
  }, [petType]);

  const fetchBreeds = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await getBreeds(petType);
      setBreeds(data);
    } catch (error) {
      console.error('Error fetching breeds:', error);
      setError('品种加载失败，请重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onTraitPress = async (trait: string) => {
    if (trait === '筛选') {
      setIsFilterVisible(true);
    } else if (trait === '首页') {
      setSelectedTrait(trait);
      fetchBreeds();
    } else {
      setSelectedTrait(trait);
      setLoading(true);
      setError(null);
      try {
        const data = await filterBreeds({ type: petType, traits: [trait] });
        setBreeds(data);
      } catch (error) {
        console.error('Error filtering breeds:', error);
        setError('筛选失败，请重试');
      } finally {
        setLoading(false);
      }
    }
  };

  const refreshCurrentList = async () => {
    if (selectedTrait === '首页' || selectedTrait === '筛选') {
      await fetchBreeds(true);
      return;
    }

    setRefreshing(true);
    setError(null);
    try {
      const data = await filterBreeds({ type: petType, traits: [selectedTrait] });
      setBreeds(data);
    } catch (error) {
      console.error('Error refreshing breeds:', error);
      setError('品种加载失败，请重试');
    } finally {
      setRefreshing(false);
    }
  };

  const renderBreedSkeleton = () => (
    <View style={styles.skeletonCard}>
      <Skeleton height={cardWidth * 0.72} borderRadius={8} />
      <Skeleton width="70%" height={16} style={styles.skeletonLine} />
      <Skeleton width="46%" height={12} />
    </View>
  );

  const isInitialLoading = loading && breeds.length === 0 && !error;

  const handleFilterApply = (filters: any) => {
    setIsFilterVisible(false);
    navigation.navigate('Result', { filters, type: petType });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.searchBar} 
          onPress={() => navigation.navigate('Search', { type: petType })}
        >
          <Ionicons name="search" size={20} color="#999" />
          <Text style={styles.searchText}>搜索品种...</Text>
        </TouchableOpacity>
        
        <View style={styles.typeToggle}>
          <TouchableOpacity 
            style={[styles.toggleBtn, petType === 'dog' && styles.toggleBtnActive]}
            onPress={() => setPetType('dog')}
          >
            <Text style={[styles.toggleText, petType === 'dog' && styles.toggleTextActive]}>狗</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.toggleBtn, petType === 'cat' && styles.toggleBtnActive]}
            onPress={() => setPetType('cat')}
          >
            <Text style={[styles.toggleText, petType === 'cat' && styles.toggleTextActive]}>猫</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.traitsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {traits.map(trait => (
            <TouchableOpacity 
              key={trait} 
              style={[styles.traitItem, selectedTrait === trait && styles.traitItemActive]}
              onPress={() => onTraitPress(trait)}
            >
              <Text style={[styles.traitText, selectedTrait === trait && styles.traitTextActive]}>
                {trait}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList<Breed | null>
        data={isInitialLoading ? [null, null, null, null, null, null] : breeds}
        renderItem={({ item }) => item ? (
            <BreedCard
              breed={item}
              onPress={(b) => navigation.navigate('BreedDetail', { breedId: b.id })}
            />
          ) : renderBreedSkeleton()
        }
        keyExtractor={(item, index) => item?.id ?? `breed-skeleton-${index}`}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshCurrentList}
            tintColor={ORANGE}
            colors={[ORANGE]}
          />
        }
        ListEmptyComponent={
          error ? (
            <ErrorState message={error} onRetry={refreshCurrentList} />
          ) : (
            <EmptyState icon="paw-outline" message="暂无品种" />
          )
        }
      />

      <Modal
        visible={isFilterVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsFilterVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBlur} onPress={() => setIsFilterVisible(false)} />
          <FilterPanel 
            onApply={handleFilterApply} 
            onClose={() => setIsFilterVisible(false)} 
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    height: 40,
    backgroundColor: '#EEE',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginRight: 10,
  },
  searchText: {
    color: '#999',
    marginLeft: 8,
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: '#EEE',
    borderRadius: 20,
    padding: 2,
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 18,
  },
  toggleBtnActive: {
    backgroundColor: 'white',
  },
  toggleText: {
    fontSize: 14,
    color: '#666',
  },
  toggleTextActive: {
    color: '#FF8C00',
    fontWeight: 'bold',
  },
  traitsBar: {
    height: 40,
    marginBottom: 10,
  },
  traitItem: {
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  traitItemActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#FF8C00',
  },
  traitText: {
    fontSize: 14,
    color: '#666',
  },
  traitTextActive: {
    color: '#FF8C00',
    fontWeight: 'bold',
  },
  listContent: {
    padding: 8,
    flexGrow: 1,
  },
  skeletonCard: {
    width: cardWidth,
    margin: 4,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
  },
  skeletonLine: {
    marginTop: 12,
    marginBottom: 8,
    marginLeft: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalBlur: {
    flex: 1,
  },
});

export default MainScreen;
