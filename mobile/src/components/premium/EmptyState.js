import React from 'react';
import {View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import ActionButton from './ActionButton';

/**
 * Компонент пустого состояния (Empty State)
 * 
 * @component
 * @example
 * <EmptyState
 *   icon="people-outline"
 *   title="Нет откликов"
 *   message="Пока никто не откликнулся на заказ"
 *   actionText="Обновить"
 *   onActionPress={() => refresh()}
 * />
 */
export default function EmptyState({
  icon = 'alert-circle-outline',
  iconColor = '#D1D5DB',
  iconSize = 48,
  title,
  message,
  actionText,
  actionIcon,
  onActionPress,
  style,
}) {
  return (
    <View
      style={[
        {
          alignItems: 'center',
          paddingVertical: 40,
          paddingHorizontal: 20,
        },
        style,
      ]}>
      <Ionicons name={icon} size={iconSize} color={iconColor} />
      
      {title && (
        <Text
          style={{
            fontSize: 16,
            color: '#6B7280',
            fontWeight: '600',
            marginTop: 16,
            textAlign: 'center',
          }}>
          {title}
        </Text>
      )}

      {message && (
        <Text
          style={{
            fontSize: 14,
            color: '#9CA3AF',
            marginTop: 8,
            textAlign: 'center',
            lineHeight: 20,
          }}>
          {message}
        </Text>
      )}

      {actionText && onActionPress && (
        <View style={{marginTop: 20}}>
          <ActionButton
            title={actionText}
            icon={actionIcon}
            onPress={onActionPress}
            variant="primary"
            size="medium"
          />
        </View>
      )}
    </View>
  );
}


