import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Информационный бейдж Premium дизайна
 * Используется для отображения категорий, тегов и т.д.
 * 
 * @param {string} text - текст бейджа
 * @param {string} icon - иконка Ionicons
 * @param {string} iconColor - цвет иконки
 * @param {string} backgroundColor - цвет фона
 * @param {string} textColor - цвет текста
 * @param {string} borderColor - цвет границы
 * @param {number} numberOfLines - максимальное количество строк
 */
export default function InfoBadge({
  text,
  icon,
  iconColor = '#3B82F6',
  backgroundColor = '#EFF6FF',
  textColor = '#3B82F6',
  borderColor = 'rgba(59, 130, 246, 0.15)',
  numberOfLines = 1,
}) {
  if (!text) return null;

  return (
    <View
      style={[
        localStyles.badge,
        {
          backgroundColor,
          borderColor,
        },
      ]}>
      {icon && <Ionicons name={icon} size={14} color={iconColor} />}
      <Text
        style={[localStyles.text, {color: textColor}]}
        numberOfLines={numberOfLines}>
        {text}
      </Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
});


