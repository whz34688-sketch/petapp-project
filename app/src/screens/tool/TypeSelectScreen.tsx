import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ImageBackground } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const TypeSelectScreen = () => {
  const navigation = useNavigation<any>();

  const selectType = (type: 'cat' | 'dog') => {
    navigation.navigate('MainTabs', {
      screen: 'Tools',
      params: { type }
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>请选择您的爱宠类型</Text>
      <View style={styles.cardsContainer}>
        <TouchableOpacity style={styles.card} onPress={() => selectType('dog')}>
          <View style={[styles.cardContent, { backgroundColor: '#E3F2FD' }]}>
            <Text style={styles.typeText}>狗狗</Text>
            <Text style={styles.subtitle}>忠诚的伙伴</Text>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.card} onPress={() => selectType('cat')}>
          <View style={[styles.cardContent, { backgroundColor: '#FFF3E0' }]}>
            <Text style={styles.typeText}>猫猫</Text>
            <Text style={styles.subtitle}>优雅的精灵</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 40,
  },
  cardsContainer: {
    flexDirection: 'column',
    gap: 20,
  },
  card: {
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
});

export default TypeSelectScreen;
