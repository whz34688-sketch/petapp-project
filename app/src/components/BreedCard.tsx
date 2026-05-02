import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Breed } from '../services/breeds';

interface BreedCardProps {
  breed: Breed;
  onPress: (breed: Breed) => void;
}

const BreedCard: React.FC<BreedCardProps> = ({ breed, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(breed)}>
      <Image source={{ uri: breed.coverUrl || undefined }} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.name}>{breed.nameZh}</Text>
        <Text style={styles.recommendReason} numberOfLines={1}>{breed.recommendReason}</Text>
        <View style={styles.traitsContainer}>
          {breed.traits.slice(0, 3).map((trait, index) => (
            <View key={index} style={styles.traitBadge}>
              <Text style={styles.traitText}>{trait}</Text>
            </View>
          ))}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    margin: 8,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    flex: 1,
  },
  image: {
    width: '100%',
    height: 150,
    resizeMode: 'cover',
  },
  content: {
    padding: 10,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  recommendReason: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  traitsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  traitBadge: {
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 4,
    marginBottom: 4,
  },
  traitText: {
    fontSize: 10,
    color: '#333',
  },
});

export default BreedCard;
