import React from 'react';
import {TouchableOpacity, StyleSheet, View, Image} from 'react-native';
import Text from '../../../components/Text';

const CategoryCard = ({category, onPress}) => {
  return (
    <TouchableOpacity
      style={localStyles.card}
      onPress={() => onPress(category)}
      activeOpacity={0.7}>
      {/* Контейнер иконки */}
      <View style={localStyles.iconContainer}>
        <Image 
          source={category.icon} 
          style={localStyles.icon}
          resizeMode="contain"
        />
      </View>

      {/* Название категории */}
      <Text style={localStyles.title} numberOfLines={2}>
        {category.name}
      </Text>
    </TouchableOpacity>
  );
};

const localStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
    height: 110,
    // Shadow
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  icon: {
    width: 52,
    height: 52,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  title: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 17,
  },
});

export default CategoryCard;

