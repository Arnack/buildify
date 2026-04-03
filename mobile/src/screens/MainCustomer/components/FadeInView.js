import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

/**
 * Компонент для плавного появления (fade-in) с задержкой
 */
const FadeInView = ({ children, delay = 0, duration = 400, style }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: fadeAnim,
          transform: [{ translateY }],
        },
      ]}>
      {children}
    </Animated.View>
  );
};

export default FadeInView;

