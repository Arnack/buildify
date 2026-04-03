import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Шапка Premium карточки
 * Часть дизайн-системы
 * 
 * @param {node} leftContent - контент слева (обычно бейдж статуса)
 * @param {node} rightContent - контент справа (обычно дата или доп.инфо)
 * @param {string} dateText - текст даты (если rightContent не передан)
 * @param {string} dateIcon - иконка даты (по умолчанию calendar-outline)
 */
export default function CardHeader({
  leftContent,
  rightContent,
  dateText,
  dateIcon = 'calendar-outline',
}) {
  return (
    <View style={localStyles.topSection}>
      {leftContent && <View>{leftContent}</View>}

      {rightContent ? (
        <View>{rightContent}</View>
      ) : dateText ? (
        <View style={localStyles.dateContainer}>
          <Ionicons name={dateIcon} size={11} color="#9CA3AF" />
          <Text style={localStyles.dateText}>{dateText}</Text>
        </View>
      ) : null}
    </View>
  );
}

const localStyles = StyleSheet.create({
  topSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#9CA3AF',
  },
});


