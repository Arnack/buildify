import React from 'react';
import {TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';

/**
 * Универсальная кнопка действия с градиентом
 * 
 * @component
 * @example
 * <ActionButton
 *   title="Отправить"
 *   icon="mail"
 *   onPress={() => send()}
 *   variant="primary"
 *   fullWidth
 * />
 */
export default function ActionButton({
  title,
  icon,
  onPress,
  variant = 'primary', // 'primary' | 'success' | 'danger' | 'warning' | 'secondary'
  size = 'medium', // 'small' | 'medium' | 'large'
  fullWidth = false,
  flex,
  disabled = false,
  loading = false,
  style,
}) {
  const variants = {
    primary: {
      colors: ['#3B82F6', '#2563EB'],
      shadowColor: '#3B82F6',
      textColor: '#FFFFFF',
    },
    success: {
      colors: ['#10B981', '#059669'],
      shadowColor: '#10B981',
      textColor: '#FFFFFF',
    },
    danger: {
      colors: ['#EF4444', '#DC2626'],
      shadowColor: '#EF4444',
      textColor: '#FFFFFF',
    },
    warning: {
      colors: ['#F59E0B', '#D97706'],
      shadowColor: '#F59E0B',
      textColor: '#FFFFFF',
    },
    secondary: {
      colors: ['#6B7280', '#4B5563'],
      shadowColor: '#6B7280',
      textColor: '#FFFFFF',
    },
  };

  const sizes = {
    small: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      fontSize: 13,
      iconSize: 16,
      borderRadius: 8,
    },
    medium: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      fontSize: 14,
      iconSize: 18,
      borderRadius: 10,
    },
    large: {
      paddingVertical: 14,
      paddingHorizontal: 20,
      fontSize: 15,
      iconSize: 20,
      borderRadius: 12,
    },
  };

  const currentVariant = variants[variant] || variants.primary;
  const currentSize = sizes[size] || sizes.medium;

  return (
    <TouchableOpacity
      style={[
        {
          flex: flex !== undefined ? flex : (fullWidth ? 1 : 0),
        },
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled || loading}>
      <LinearGradient
        colors={disabled ? ['#D1D5DB', '#9CA3AF'] : currentVariant.colors}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={{
          paddingVertical: currentSize.paddingVertical,
          paddingHorizontal: currentSize.paddingHorizontal,
          borderRadius: currentSize.borderRadius,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          shadowColor: disabled ? '#9CA3AF' : currentVariant.shadowColor,
          shadowOffset: {width: 0, height: 4},
          shadowOpacity: 0.25,
          shadowRadius: 8,
          elevation: 4,
        }}>
        {icon && (
          <Ionicons
            name={icon}
            size={currentSize.iconSize}
            color={currentVariant.textColor}
          />
        )}
        <Text
          style={{
            color: currentVariant.textColor,
            fontWeight: '600',
            fontSize: currentSize.fontSize,
          }}>
          {loading ? '...' : title}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}


