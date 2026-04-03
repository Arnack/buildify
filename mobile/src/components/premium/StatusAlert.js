import React from 'react';
import {View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Цветной блок-алерт для отображения статусов
 * 
 * @component
 * @example
 * <StatusAlert
 *   type="success"
 *   icon="checkmark-circle"
 *   message="Контакты отправлены"
 * />
 */
export default function StatusAlert({
  type = 'info', // 'success' | 'info' | 'warning' | 'error'
  icon,
  message,
  style,
}) {
  const types = {
    success: {
      backgroundColor: '#F0FDF4',
      borderColor: '#BBF7D0',
      iconColor: '#10B981',
      textColor: '#166534',
      defaultIcon: 'checkmark-circle',
    },
    info: {
      backgroundColor: '#EFF6FF',
      borderColor: '#BFDBFE',
      iconColor: '#3B82F6',
      textColor: '#1E40AF',
      defaultIcon: 'information-circle',
    },
    warning: {
      backgroundColor: '#FFFBEB',
      borderColor: '#FDE68A',
      iconColor: '#F59E0B',
      textColor: '#92400E',
      defaultIcon: 'warning',
    },
    error: {
      backgroundColor: '#FEF2F2',
      borderColor: '#FECACA',
      iconColor: '#EF4444',
      textColor: '#991B1B',
      defaultIcon: 'close-circle',
    },
  };

  const currentType = types[type] || types.info;
  const iconName = icon || currentType.defaultIcon;

  return (
    <View
      style={[
        {
          backgroundColor: currentType.backgroundColor,
          borderRadius: 8,
          padding: 12,
          borderWidth: 1,
          borderColor: currentType.borderColor,
          flexDirection: 'row',
          gap: 10,
          alignItems: 'center',
        },
        style,
      ]}>
      <Ionicons name={iconName} size={20} color={currentType.iconColor} />
      <Text
        style={{
          fontSize: 13,
          color: currentType.textColor,
          flex: 1,
          fontWeight: '500',
        }}>
        {message}
      </Text>
    </View>
  );
}


