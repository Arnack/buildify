import React from 'react';
import {View, StyleSheet} from 'react-native';

/**
 * Контентная часть Premium карточки
 * Часть дизайн-системы
 * 
 * @param {node} children - дочерние элементы
 * @param {object} style - дополнительные стили
 */
export default function CardContent({children, style}) {
  return <View style={[localStyles.content, style]}>{children}</View>;
}

const localStyles = StyleSheet.create({
  content: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
});


