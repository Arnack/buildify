import React from 'react';
import {TouchableOpacity, StyleSheet, View, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';

/**
 * Карточка направления работ для выбора
 * Использует тот же дизайн, что и CategoryCard на главном экране заказчика
 */
const DirectionCard = ({direction, isSelected, onPress}) => {
  return (
    <TouchableOpacity
      style={[
        localStyles.card,
        isSelected && localStyles.cardSelected,
      ]}
      onPress={() => onPress(direction)}
      activeOpacity={0.7}>
      {/* Контейнер иконки */}
      <View style={[
        localStyles.iconContainer,
        isSelected && localStyles.iconContainerSelected,
      ]}>
        <Image 
          source={direction.icon} 
          style={localStyles.icon}
          resizeMode="contain"
        />
      </View>

      {/* Название категории */}
      <Text 
        style={[
          localStyles.title,
          isSelected && localStyles.titleSelected,
        ]} 
        numberOfLines={2}>
        {direction.name}
      </Text>

      {/* Галочка выбора */}
      {isSelected && (
        <View style={localStyles.checkmark}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
        </View>
      )}
    </TouchableOpacity>
  );
};

const localStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
    height: 110,
    position: 'relative',
    // Shadow
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardSelected: {
    borderColor: '#10B981',
    backgroundColor: '#D1FAE5',
    borderWidth: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconContainerSelected: {
    backgroundColor: '#F0FDF4',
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
  titleSelected: {
    fontWeight: '600',
    color: '#065F46',
  },
  checkmark: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
});

export default DirectionCard;

