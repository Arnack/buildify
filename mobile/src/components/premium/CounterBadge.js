import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Бейдж с счётчиком Premium дизайна
 * Используется для откликов, уведомлений и т.д.
 * 
 * @param {number} count - количество
 * @param {string} icon - иконка Ionicons
 * @param {boolean} active - активное состояние (красный цвет)
 * @param {string} activeColor - цвет в активном состоянии
 * @param {string} inactiveColor - цвет в неактивном состоянии
 */
export default function CounterBadge({
  count = 0,
  icon = 'notifications',
  active = false,
  activeColor = '#EF4444',
  inactiveColor = '#6B7280',
}) {
  const isActive = active || count > 0;

  return (
    <View
      style={[
        localStyles.badge,
        isActive
          ? {
              backgroundColor: '#FEE2E2',
              borderColor: activeColor,
            }
          : {
              backgroundColor: '#F9FAFB',
              borderColor: '#E5E7EB',
            },
      ]}>
      <Ionicons
        name={icon}
        size={12}
        color={isActive ? activeColor : inactiveColor}
      />
      <Text
        style={[
          localStyles.text,
          {color: isActive ? activeColor : inactiveColor},
        ]}>
        {count}
      </Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    minWidth: 60,
    justifyContent: 'center',
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
  },
});


