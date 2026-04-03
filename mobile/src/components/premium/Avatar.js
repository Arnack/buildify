import React from 'react';
import {View, Image} from 'react-native';

/**
 * Универсальный компонент аватара с placeholder (логотип приложения)
 * 
 * @component
 * @example
 * <Avatar
 *   uri="https://..."
 *   size={56}
 * />
 */
export default function Avatar({
  uri,
  source,
  size = 56,
  backgroundColor = '#E5E7EB',
  borderRadius,
  borderWidth = 0,
  borderColor = 'transparent',
  style,
}) {
  const radius = borderRadius !== undefined ? borderRadius : size / 2;
  const logoSize = Math.round(size * 0.55); // Логотип занимает 55% от размера аватара

  // Если передан uri, используем его
  const imageSource = uri ? {uri} : source;

  if (imageSource && (imageSource.uri || typeof imageSource === 'number')) {
    return (
      <Image
        source={imageSource}
        style={[
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor,
            borderWidth,
            borderColor,
          },
          style,
        ]}
      />
    );
  }

  // Placeholder с логотипом приложения
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth,
          borderColor,
        },
        style,
      ]}>
      <Image
        source={require('../../images/homeicon.png')}
        style={{
          width: logoSize,
          height: logoSize,
          opacity: 0.6, // Немного прозрачный для эффекта placeholder
        }}
        resizeMode="contain"
      />
    </View>
  );
}

