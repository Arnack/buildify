import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import Text from '../Text';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {formatPrice} from '../../utils/orderUtils';
import {getWorkDirectionName} from '../../utils/workTranslations';

/**
 * AvailableOrderCard - Карточка доступного заказа для медиатора
 * 
 * @param {Object} order - Данные заказа
 * @param {Function} onPress - Обработчик нажатия
 */
const AvailableOrderCard = ({order, onPress}) => {
  const {t} = useTranslation();

  // Получаем название категории
  const directionMapping = {
    5: 'repair_and_construction',
    6: 'handyman_services',
    7: 'air_conditioning',
    8: 'painting_and_finishing',
    9: 'electrical',
    10: 'plumbing',
    11: 'cleaning',
    12: 'custom_furniture',
    13: 'interior_design',
    14: 'landscape_design',
    15: 'roofing_and_facade',
    16: 'building_construction',
  };
  
  const workDirectionId = order.work_direction;
  const categoryKey = directionMapping[workDirectionId] || workDirectionId;
  const categoryName = categoryKey ? getWorkDirectionName(categoryKey) : t('Category not specified');

  // Форматируем дату и время создания
  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      return `${day}.${month}.${year} ${hours}:${minutes}`;
    } catch {
      return dateString;
    }
  };

  return (
    <TouchableOpacity
      style={{
        backgroundColor: '#EFF6FF', // Светло-синий фон
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#DBEAFE', // Синяя граница
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 1},
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      }}
      onPress={() => onPress(order)}>
      
      {/* Заголовок */}
      <Text
        style={{
          fontSize: 16,
          fontWeight: '700',
          color: '#111827',
          marginBottom: 8,
          lineHeight: 22,
        }}>
        {order.title || `${t('Order')} #${order.id}`}
      </Text>

      {/* Категория */}
      <Text
        style={{
          fontSize: 14,
          color: '#6B7280',
          marginBottom: 6,
          lineHeight: 20,
        }}>
        {categoryName}
      </Text>

      {/* Дата и время создания */}
      {order.created_at && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            marginBottom: 8,
          }}>
          <Ionicons name="time-outline" size={16} color="#6B7280" />
          <Text
            style={{
              fontSize: 13,
              color: '#6B7280',
              lineHeight: 18,
            }}>
            {formatDateTime(order.created_at)}
          </Text>
        </View>
      )}

      {/* Budget */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}>
        <Ionicons name="cash-outline" size={16} color="#3B82F6" />
        <Text
          style={{
            fontSize: 15,
            fontWeight: '600',
            color: '#3B82F6', // Синий цвет
            lineHeight: 20,
          }}>
          {t('Budget')}: {formatPrice(order.max_amount || 0)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default AvailableOrderCard;


