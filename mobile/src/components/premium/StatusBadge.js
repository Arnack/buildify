import React from 'react';
import {StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';

/**
 * Универсальный бейдж статуса с градиентом
 * Часть Premium дизайн-системы
 * 
 * @param {string} text - текст статуса
 * @param {array} gradient - массив цветов для градиента
 * @param {string} icon - название иконки Ionicons
 * @param {number} iconSize - размер иконки (по умолчанию 10)
 */
export default function StatusBadge({
  text,
  gradient = ['#6B7280', '#4B5563'],
  icon = 'help-circle',
  iconSize = 10,
}) {
  if (!text) return null;

  return (
    <LinearGradient
      colors={gradient}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 0}}
      style={localStyles.statusBadge}>
      {icon && <Ionicons name={icon} size={iconSize} color="#FFFFFF" />}
      <Text style={localStyles.statusText}>{text}</Text>
    </LinearGradient>
  );
}

const localStyles = StyleSheet.create({
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
});


