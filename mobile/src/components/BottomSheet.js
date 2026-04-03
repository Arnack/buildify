import React, {useRef} from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  PanResponder,
  Animated,
} from 'react-native';

/**
 * Универсальный компонент Bottom Sheet с поддержкой свайпа вниз
 * 
 * @param {boolean} visible - Видимость модалки
 * @param {function} onClose - Callback при закрытии
 * @param {ReactNode} children - Контент модалки
 * @param {object} containerStyle - Дополнительные стили для контейнера
 * @param {number} swipeThreshold - Порог свайпа для закрытия (по умолчанию 50)
 */
const BottomSheet = ({
  visible,
  onClose,
  children,
  containerStyle = {},
  swipeThreshold = 50,
}) => {
  const translateY = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Активируем при свайпе вниз (более чувствительно)
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        // Захватываем явный свайп вниз
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          // Добавляем сопротивление для более естественного ощущения
          const resistance = 1 - Math.min(gestureState.dy / 1000, 0.5);
          translateY.setValue(gestureState.dy * resistance);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const {dy, vy} = gestureState;
        
        // Учитываем и расстояние, и скорость свайпа
        const shouldClose = dy > swipeThreshold * 1.6 || (dy > swipeThreshold * 0.8 && vy > 0.5);
        
        if (shouldClose) {
          // Плавное автозакрытие с учетом скорости свайпа
          const velocity = Math.max(vy, 1);
          const duration = Math.min(300 / velocity, 250);
          
          Animated.timing(translateY, {
            toValue: 800,
            duration: duration,
            useNativeDriver: true,
            easing: (t) => {
              // Кастомная easing функция для плавного ускорения
              return t * (2 - t);
            },
          }).start(() => {
            translateY.setValue(0);
            onClose();
          });
        } else {
          // Плавный возврат с bounce эффектом
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
            velocity: -vy,
          }).start();
        }
      },
    })
  ).current;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <Animated.View
          style={[
            styles.container,
            containerStyle,
            {
              transform: [{translateY}],
            },
          ]}
          {...panResponder.panHandlers}>
          {/* Handle для визуального указания свайпа */}
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: '95%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
  },
});

export default BottomSheet;
