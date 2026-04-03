import React from 'react';
import {View} from 'react-native';

/**
 * Разделитель секций
 * 
 * @component
 * @example
 * <SectionDivider />
 * <SectionDivider height={2} color="#E5E7EB" />
 */
export default function SectionDivider({
  height = 1,
  color = '#F3F4F6',
  marginVertical = 0,
  marginHorizontal = 0,
  style,
}) {
  return (
    <View
      style={[
        {
          height,
          backgroundColor: color,
          marginVertical,
          marginHorizontal,
        },
        style,
      ]}
    />
  );
}


