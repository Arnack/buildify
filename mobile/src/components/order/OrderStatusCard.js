import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../Text';

/**
 * Компонент отображения статуса заказа
 * Извлечен из Order.js (строки 427-444)
 * 
 * @param {number} status - статус заказа
 * @param {function} getStatusColor - функция получения цвета статуса
 * @param {function} getStatusBg - функция получения фона статуса
 * @param {function} getStatusText - функция получения текста статуса
 */
export default function OrderStatusCard({
  status,
  getStatusColor,
  getStatusBg,
  getStatusText,
}) {
  const {t} = useTranslation();

  return (
    <View
      style={{
        backgroundColor: getStatusBg(status),
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 14,
        alignSelf: 'flex-start',
      }}>
      <Text
        style={{
          color: getStatusColor(status),
          fontWeight: '600',
          fontSize: 13,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}>
        {getStatusText(status)}
      </Text>
    </View>
  );
}


