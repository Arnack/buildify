import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import OrderStatusBadge from './OrderStatusBadge';

/**
 * Компонент шапки карточки заказа (статус + дата)
 * Извлечен из MyOrderCard_Premium.js
 * 
 * @param {number} status - статус заказа
 * @param {string} createdAt - дата создания
 */
export default function OrderCardHeader({status, createdAt}) {
  // Форматируем дату
  const formatDate = dateString => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return dateString;
      }
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  return (
    <View style={localStyles.topSection}>
      <OrderStatusBadge status={status} />

      <View style={localStyles.dateContainer}>
        <Ionicons name="calendar-outline" size={11} color="#9CA3AF" />
        <Text style={localStyles.dateText}>{formatDate(createdAt)}</Text>
      </View>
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


