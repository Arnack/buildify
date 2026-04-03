import React from 'react';
import {View, StyleSheet} from 'react-native';
import Text from '../Text';

/**
 * Отображение цены Premium дизайна
 * Используется для бюджета, стоимости и т.д.
 * 
 * @param {string} label - подпись (например "Budget", "Price")
 * @param {string} value - значение (отформатированная цена)
 * @param {string} labelColor - цвет подписи
 * @param {string} valueColor - цвет значения
 */
export default function PriceDisplay({
  label,
  value,
  labelColor = '#9CA3AF',
  valueColor = '#111827',
}) {
  if (!value) return null;

  return (
    <View style={localStyles.container}>
      {label && (
        <Text style={[localStyles.label, {color: labelColor}]}>{label}</Text>
      )}
      <Text style={[localStyles.value, {color: valueColor}]}>{value}</Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  container: {
    gap: 2,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
});


