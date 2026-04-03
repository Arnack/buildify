import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Компонент отображения рейтинга
 * 
 * @component
 * @example
 * <RatingDisplay
 *   rating={4.5}
 *   reviewsCount={120}
 *   size="medium"
 *   onPress={() => navigation.navigate('Reviews')}
 * />
 */
export default function RatingDisplay({
  rating = 0,
  reviewsCount = 0,
  size = 'medium', // 'small' | 'medium' | 'large'
  showReviews = true,
  onPress,
  t = key => key,
  style,
}) {
  const sizes = {
    small: {
      iconSize: 12,
      fontSize: 12,
      gap: 3,
    },
    medium: {
      iconSize: 14,
      fontSize: 13,
      gap: 4,
    },
    large: {
      iconSize: 16,
      fontSize: 14,
      gap: 5,
    },
  };

  const currentSize = sizes[size] || sizes.medium;
  
  // Безопасное преобразование рейтинга в число
  const numRating = typeof rating === 'number' 
    ? rating 
    : (typeof rating === 'string' ? parseFloat(rating) : 0);
  
  const formattedRating = !isNaN(numRating) && numRating > 0 
    ? numRating.toFixed(1) 
    : '0.0';

  const content = (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: currentSize.gap,
        },
        style,
      ]}>
      <Ionicons name="star" size={currentSize.iconSize} color="#FFEA49" />
      <Text
        style={{
          fontSize: currentSize.fontSize,
          color: '#6B7280',
          fontWeight: '500',
        }}>
        {formattedRating}
      </Text>
      {showReviews && (
        <Text
          style={{
            fontSize: currentSize.fontSize,
            color: '#9CA3AF',
          }}>
          • {reviewsCount} {t('reviews')}
        </Text>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

