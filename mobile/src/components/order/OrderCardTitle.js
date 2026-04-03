import React from 'react';
import {View, StyleSheet} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';

/**
 * Компонент названия заказа с градиентным фоном
 * Извлечен из MyOrderCard_Premium.js
 * 
 * @param {string} title - название заказа
 */
export default function OrderCardTitle({title}) {
  if (!title) return null;

  return (
    <LinearGradient
      colors={['#F3F4F6', '#FFFFFF']}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 0}}
      style={localStyles.titleBar}>
      <Text style={localStyles.orderTitle} numberOfLines={1}>
        {title}
      </Text>
    </LinearGradient>
  );
}

const localStyles = StyleSheet.create({
  titleBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  orderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
});


