import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Элемент мета-информации Premium дизайна
 * Используется для отображения адреса, даты и т.д.
 * 
 * @param {string} icon - иконка Ionicons
 * @param {string} text - текст
 * @param {string} iconColor - цвет иконки
 * @param {string} textColor - цвет текста
 * @param {number} iconSize - размер иконки
 * @param {number} numberOfLines - максимальное количество строк
 */
export default function MetaItem({
  icon,
  text,
  iconColor = '#6B7280',
  textColor = '#9CA3AF',
  iconSize = 12,
  numberOfLines = 1,
}) {
  if (!text) return null;

  return (
    <View style={localStyles.metaItem}>
      {icon && <Ionicons name={icon} size={iconSize} color={iconColor} />}
      <Text
        style={[localStyles.metaText, {color: textColor}]}
        numberOfLines={numberOfLines}>
        {text}
      </Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  metaItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
  },
});


