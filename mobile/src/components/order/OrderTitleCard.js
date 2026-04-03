import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../Text';

/**
 * Компонент отображения названия заказа
 * Извлечен из Order.js (строки 550-569)
 * 
 * @param {string} title - название заказа
 */
export default function OrderTitleCard({title}) {
  const {t} = useTranslation();

  if (!title) return null;

  return (
    <View>
      <Text
        style={{
          fontSize: 17,
          fontWeight: '700',
          color: '#111827',
          marginBottom: 12,
        }}>
        {t('Order title')}
      </Text>
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#E5E7EB',
          paddingHorizontal: 16,
          paddingVertical: 14,
        }}>
        <Text style={{fontSize: 15, color: '#111827', lineHeight: 22}}>
          {title}
        </Text>
      </View>
    </View>
  );
}


