import React, {useEffect, useRef} from 'react';
import {TouchableOpacity, StyleSheet, Animated, Easing} from 'react-native';

/**
 * Базовая Premium карточка с анимацией
 * Основа дизайн-системы приложения
 * 
 * @param {object} children - дочерние элементы
 * @param {function} onPress - обработчик нажатия
 * @param {number} index - индекс для анимации (по умолчанию 0)
 * @param {object} style - дополнительные стили
 */
export default function PremiumCard({children, onPress, index = 0, style}) {
  // Анимация появления карточки
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        delay: index * 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        delay: index * 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        delay: index * 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const animatedStyle = {
    opacity: fadeAnim,
    transform: [{translateY: slideAnim}, {scale: scaleAnim}],
  };

  if (onPress) {
    return (
      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          style={[localStyles.card, style]}
          onPress={onPress}
          activeOpacity={0.92}>
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[localStyles.card, animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}

const localStyles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
});

