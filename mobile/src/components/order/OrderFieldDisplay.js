import React from 'react';
import {View} from 'react-native';
import Text from '../Text';

/**
 * Компонент отображения одного поля заказа (read-only)
 * В стиле StandardInput, но только для чтения
 * 
 * @param {string} label - лейбл поля
 * @param {string} value - значение поля
 * @param {string} icon - опциональная иконка (эмодзи)
 */
export default function OrderFieldDisplay({label, value, icon}) {
  if (!value) return null;

  return (
    <View style={{gap: 8}}>
      <Text style={{fontSize: 14, fontWeight: '500', color: '#6B7280'}}>
        {icon && `${icon} `}{label}
      </Text>
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 8,
          borderWidth: 1,
          borderColor: '#EBEBEB',
          padding: 14,
        }}>
        <Text
          style={{
            fontSize: 15,
            fontWeight: '400',
            color: '#323232',
            lineHeight: 20,
          }}>
          {value}
        </Text>
      </View>
    </View>
  );
}


