import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';

interface FilterPanelProps {
  onApply: (filters: any) => void;
  onClose: () => void;
}

const FilterPanel: React.FC<FilterPanelProps> = ({ onApply, onClose }) => {
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedTraits, setSelectedTraits] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [exerciseLevel, setExerciseLevel] = useState<string>('');
  const [affectionLevel, setAffectionLevel] = useState<string>('');
  const [isBeginnerFriendly, setIsBeginnerFriendly] = useState(false);

  const sizes = ['小型', '中型', '大型'];
  const traits = ['可爱粘人', '慵懒高贵', '活泼好动', '聪明通人性', '温柔治愈', '帅气有气场', '呆萌搞怪'];
  const colors = ['白色', '黑色', '橘色', '灰色', '花色'];
  const levels = ['低', '中', '高'];

  const toggleSize = (size: string) => {
    setSelectedSizes(prev => 
      prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size]
    );
  };

  const toggleTrait = (trait: string) => {
    setSelectedTraits(prev => 
      prev.includes(trait) ? prev.filter(t => t !== trait) : [...prev, trait]
    );
  };

  const toggleColor = (color: string) => {
    setSelectedColors(prev => 
      prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color]
    );
  };

  const apply = () => {
    onApply({
      budgetMin: budgetMin ? parseInt(budgetMin) : undefined,
      budgetMax: budgetMax ? parseInt(budgetMax) : undefined,
      sizes: selectedSizes,
      traits: selectedTraits,
      colors: selectedColors,
      exerciseLevels: exerciseLevel ? [exerciseLevel] : [],
      affectionLevels: affectionLevel ? [affectionLevel] : [],
      beginnerFlags: isBeginnerFriendly ? [true] : [],
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView>
        <Text style={styles.sectionTitle}>预算区间</Text>
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            placeholder="最小"
            keyboardType="numeric"
            value={budgetMin}
            onChangeText={setBudgetMin}
          />
          <Text style={styles.separator}>-</Text>
          <TextInput
            style={styles.input}
            placeholder="最大"
            keyboardType="numeric"
            value={budgetMax}
            onChangeText={setBudgetMax}
          />
        </View>

        <Text style={styles.sectionTitle}>体型</Text>
        <View style={styles.badgeContainer}>
          {sizes.map(size => (
            <TouchableOpacity
              key={size}
              style={[styles.badge, selectedSizes.includes(size) && styles.badgeSelected]}
              onPress={() => toggleSize(size)}
            >
              <Text style={[styles.badgeText, selectedSizes.includes(size) && styles.badgeTextSelected]}>
                {size}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>特点 (Traits)</Text>
        <View style={styles.badgeContainer}>
          {traits.map(trait => (
            <TouchableOpacity
              key={trait}
              style={[styles.badge, selectedTraits.includes(trait) && styles.badgeSelected]}
              onPress={() => toggleTrait(trait)}
            >
              <Text style={[styles.badgeText, selectedTraits.includes(trait) && styles.badgeTextSelected]}>
                {trait}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>毛色</Text>
        <View style={styles.badgeContainer}>
          {colors.map(color => (
            <TouchableOpacity
              key={color}
              style={[styles.badge, selectedColors.includes(color) && styles.badgeSelected]}
              onPress={() => toggleColor(color)}
            >
              <Text style={[styles.badgeText, selectedColors.includes(color) && styles.badgeTextSelected]}>
                {color}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>运动量</Text>
        <View style={styles.badgeContainer}>
          {levels.map(level => (
            <TouchableOpacity
              key={level}
              style={[styles.badge, exerciseLevel === level && styles.badgeSelected]}
              onPress={() => setExerciseLevel(level === exerciseLevel ? '' : level)}
            >
              <Text style={[styles.badgeText, exerciseLevel === level && styles.badgeTextSelected]}>
                {level}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>粘人度</Text>
        <View style={styles.badgeContainer}>
          {levels.map(level => (
            <TouchableOpacity
              key={level}
              style={[styles.badge, affectionLevel === level && styles.badgeSelected]}
              onPress={() => setAffectionLevel(level === affectionLevel ? '' : level)}
            >
              <Text style={[styles.badgeText, affectionLevel === level && styles.badgeTextSelected]}>
                {level}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.sectionTitle}>适合新手</Text>
          <TouchableOpacity 
            style={[styles.switch, isBeginnerFriendly && styles.switchActive]}
            onPress={() => setIsBeginnerFriendly(!isBeginnerFriendly)}
          >
            <View style={[styles.switchKnob, isBeginnerFriendly && styles.switchKnobActive]} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.resetButton} onPress={onClose}>
          <Text>取消</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyButton} onPress={apply}>
          <Text style={styles.applyButtonText}>确定</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: 'white',
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 10,
  },
  separator: {
    marginHorizontal: 10,
  },
  badgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    marginRight: 8,
    marginBottom: 8,
  },
  badgeSelected: {
    backgroundColor: '#FF8C00',
  },
  badgeText: {
    color: '#666',
  },
  badgeTextSelected: {
    color: 'white',
  },
  footer: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 10,
  },
  resetButton: {
    flex: 1,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDD',
  },
  applyButton: {
    flex: 2,
    height: 45,
    backgroundColor: '#FF8C00',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  applyButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 30,
  },
  switch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DDD',
    padding: 2,
  },
  switchActive: {
    backgroundColor: '#FF8C00',
  },
  switchKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  switchKnobActive: {
    transform: [{ translateX: 22 }],
  },
});

export default FilterPanel;
