import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import PropTypes from 'prop-types';
import LinearGradient from 'react-native-linear-gradient';

/**
 * ProgressBar - Компонент прогресс-бара с анимациями и градиентами
 * 
 * Features:
 * - Плавная анимация заполнения
 * - Градиентные цвета в зависимости от процента заполнения
 * - Shimmer effect
 * - Поддержка разных цветовых схем (leads, slots)
 */
const ProgressBar = ({
  value = 0,
  max = 100,
  colorScheme = 'leads',
  height = 12,
  animated = true,
  showShimmer = false,
}) => {
  const animatedWidth = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  // Вычисляем процент заполнения
  const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  // Определяем цвета в зависимости от процента и схемы
  const getColors = () => {
    if (colorScheme === 'leads') {
      if (percentage > 50) {
        return ['#10B981', '#06B6D4', '#3579F5']; // Green to Blue (primary)
      } else if (percentage > 20) {
        return ['#F59E0B', '#EF4444']; // Orange to Red
      } else {
        return ['#EF4444', '#DC2626']; // Red
      }
    } else if (colorScheme === 'slots') {
      if (percentage > 50) {
        return ['#8B5CF6', '#EC4899']; // Purple to Pink
      } else if (percentage > 20) {
        return ['#F59E0B', '#EF4444']; // Orange to Red
      } else {
        return ['#EF4444', '#DC2626']; // Red
      }
    }
    return ['#3579F5', '#2563EB']; // Primary default
  };

  // Анимация заполнения
  useEffect(() => {
    if (animated) {
      Animated.timing(animatedWidth, {
        toValue: percentage,
        duration: 800,
        useNativeDriver: false,
      }).start();
    } else {
      animatedWidth.setValue(percentage);
    }
  }, [percentage, animated]);

  // Shimmer анимация
  useEffect(() => {
    if (showShimmer) {
      Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();
    }
  }, [showShimmer]);

  const interpolatedWidth = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  return (
    <View style={[styles.container, {height}]}>
      {/* Background */}
      <View style={styles.background} />
      
      {/* Progress Fill */}
      <Animated.View style={[styles.fill, {width: interpolatedWidth}]}>
        <LinearGradient
          colors={getColors()}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={StyleSheet.absoluteFill}>
          {/* Shimmer Effect */}
          {showShimmer && (
            <Animated.View
              style={[
                styles.shimmer,
                {
                  transform: [{translateX: shimmerTranslate}],
                },
              ]}
            />
          )}
        </LinearGradient>
      </Animated.View>
    </View>
  );
};

ProgressBar.propTypes = {
  value: PropTypes.number,
  max: PropTypes.number,
  colorScheme: PropTypes.oneOf(['leads', 'slots', 'default']),
  height: PropTypes.number,
  animated: PropTypes.bool,
  showShimmer: PropTypes.bool,
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E5E7EB',
  },
  fill: {
    height: '100%',
    borderRadius: 6,
  },
  shimmer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: 100,
  },
});

export default ProgressBar;

