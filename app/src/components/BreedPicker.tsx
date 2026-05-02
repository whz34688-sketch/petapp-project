import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { searchBreeds, Breed } from '../services/breeds';
import { Ionicons } from '@expo/vector-icons';

interface BreedPickerProps {
  onSelect: (breed: Breed) => void;
  selectedBreed?: Breed;
}

const BreedPicker: React.FC<BreedPickerProps> = ({ onSelect, selectedBreed }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Breed[]>([]);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (query.length > 0) {
      handleSearch();
    } else {
      setResults([]);
    }
  }, [query]);

  const handleSearch = async () => {
    try {
      const data = await searchBreeds(query);
      setResults(data);
    } catch (error) {
      console.error('Search error in picker:', error);
    }
  };

  const select = (breed: Breed) => {
    onSelect(breed);
    setQuery(breed.nameZh);
    setShowResults(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>选择品种 (必选)</Text>
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="输入关键词搜索品种"
          value={selectedBreed ? selectedBreed.nameZh : query}
          onChangeText={(text) => {
            setQuery(text);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
        />
        {selectedBreed && (
          <Ionicons name="checkmark-circle" size={20} color="green" />
        )}
      </View>

      {showResults && results.length > 0 && (
        <View style={styles.resultsList}>
          <FlatList
            data={results}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.resultItem} onPress={() => select(item)}>
                <Text>{item.nameZh}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={item => item.id}
            keyboardShouldPersistTaps="handled"
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    zIndex: 100,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 45,
    backgroundColor: 'white',
  },
  input: {
    flex: 1,
  },
  resultsList: {
    position: 'absolute',
    top: 75,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    maxHeight: 200,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  resultItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
});

export default BreedPicker;
