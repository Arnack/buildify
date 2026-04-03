import React, {useEffect, useRef} from 'react';
import {View, Animated, Platform} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

/**
 * StickyActionBar - Закрепленная панель действий внизу экрана
 * 
 * @param {node} children - дочерние элементы (кнопки)
 * @param {boolean} visible - видимость панели (default: true)
 * @param {object} style - дополнительные стили
 */
export default function StickyActionBar({
  children,
  visible = true,
  style,
}) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(visible ? 0 : 100)).current;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: visible ? 0 : 100,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [visible, translateY]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom || 16,
          transform: [{translateY}],
        },
        style,
      ]}>
      {children}
    </Animated.View>
  );
}

const styles = {
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingTop: 16,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
    gap: 12,
  },
};

