import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import styles from '../../styles';

/**
 * Компонент бейджа статуса заказа с градиентом
 * Извлечен из MyOrderCard_Premium.js
 * 
 * @param {number} status - статус заказа (0-13)
 */
export default function OrderStatusBadge({status}) {
  const {t} = useTranslation();

  // Статусы заказов с градиентами
  const orderStatuses = {
    0: {
      text: t('Searching for performer'),
      gradient: ['#6B7280', '#4B5563'],
      icon: 'search',
    },
    2: {
      text: t('Selecting executor'),
      gradient: ['#6366F1', '#4F46E5'],
      icon: 'people',
    },
    3: {
      text: t('Executor selected'),
      gradient: ['#F59E0B', '#D97706'],
      icon: 'checkmark-done',
    },
    4: {
      text: t('In work'),
      gradient: [styles.colors.primary, '#2563EB'],
      icon: 'construct',
    },
    8: {
      text: t('Completed'),
      gradient: ['#10B981', '#059669'],
      icon: 'checkmark-circle',
    },
  };

  const currentStatus = orderStatuses[status] || {
    text: t('Unknown status'),
    gradient: ['#6B7280', '#4B5563'],
    icon: 'help-circle',
  };

  return (
    <LinearGradient
      colors={currentStatus.gradient}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 0}}
      style={localStyles.statusBadge}>
      <Ionicons name={currentStatus.icon} size={10} color="#FFFFFF" />
      <Text style={localStyles.statusText}>{currentStatus.text}</Text>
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


