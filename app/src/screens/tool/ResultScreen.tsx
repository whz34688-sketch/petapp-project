import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { filterBreeds, Breed } from '../../services/breeds';
import BreedCard from '../../components/BreedCard';

const ResultScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { filters, type } = route.params;
  const [results, setResults] = useState<Breed[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    handleFilter();
  }, [filters, type]);

  const handleFilter = async () => {
    setLoading(true);
    try {
      const data = await filterBreeds({ ...filters, type });
      setResults(data);
    } catch (error) {
      console.error('Filter error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>筛选结果</Text>
      </View>

      <FlatList
        data={results}
        renderItem={({ item }) => (
          <BreedCard 
            breed={item} 
            onPress={(b) => navigation.navigate('BreedDetail', { breedId: b.id })} 
          />
        )}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={handleFilter}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>未找到符合条件的品种</Text>
          </View>
        )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 15,
  },
  listContent: {
    padding: 8,
  },
  emptyContainer: {
    marginTop: 100,
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
  },
});

export default ResultScreen;
