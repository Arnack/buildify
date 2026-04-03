import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../Text';
import {formatPrice} from '../../utils/orderUtils';

/**
 * Компонент отображения бюджета заказа
 * Извлечен из Order.js (строки 446-462)
 * 
 * @param {number} maxAmount - максимальная сумма заказа
 */
export default function OrderBudgetCard({maxAmount}) {
  const {t} = useTranslation();

  return (
    <View
      style={{
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <Text style={{fontSize: 14, fontWeight: '500', color: '#6B7280'}}>
          {t('Budget')}
        </Text>
        <Text style={{fontSize: 20, fontWeight: '700', color: '#111827'}}>
          {formatPrice(maxAmount)}
        </Text>
      </View>
    </View>
  );
}


