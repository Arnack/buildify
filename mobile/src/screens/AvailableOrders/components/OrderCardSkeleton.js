import React, {useEffect, useRef} from 'react';
import {View, StyleSheet, Animated, Easing} from 'react-native';

/**
 * Skeleton loader для карточки заказа
 * Использует фирменные стили и анимацию
 */
const OrderCardSkeleton = ({style}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Анимация плавного появления при показе скелетона
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return (
    <Animated.View style={[styles.container, {opacity: fadeAnim}, style]}>
      {/* Заголовок */}
      <View style={styles.header}>
        <View style={styles.iconPlaceholder} />
        <View style={styles.titlePlaceholder} />
      </View>

      {/* Разделитель */}
      <View style={styles.divider} />

      {/* Информация */}
      <View style={styles.infoPlaceholder} />
      <View style={styles.infoPlaceholder} />

      {/* Бюджет */}
      <View style={styles.budgetPlaceholder} />

      {/* Описание */}
      <View style={styles.descriptionPlaceholder} />

      {/* Автор */}
      <View style={styles.authorContainer}>
        <View style={styles.avatarPlaceholder} />
        <View style={styles.authorInfo}>
          <View style={styles.authorNamePlaceholder} />
          <View style={styles.ratingPlaceholder} />
        </View>
      </View>

      {/* Кнопка */}
      <View style={styles.buttonPlaceholder} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#F3F4F6',
  },
  iconPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#D1D5DB',
    marginRight: 10,
  },
  titlePlaceholder: {
    height: 18,
    flex: 1,
    backgroundColor: '#D1D5DB',
    borderRadius: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  infoPlaceholder: {
    height: 14,
    width: '70%',
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginHorizontal: 14,
    marginTop: 10,
  },
  budgetPlaceholder: {
    height: 24,
    width: 100,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginHorizontal: 14,
    marginTop: 10,
  },
  descriptionPlaceholder: {
    height: 36,
    width: '92%',
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginHorizontal: 14,
    marginTop: 10,
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    marginRight: 12,
  },
  authorInfo: {
    flex: 1,
  },
  authorNamePlaceholder: {
    height: 14,
    width: '50%',
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 6,
  },
  ratingPlaceholder: {
    height: 12,
    width: '30%',
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  buttonPlaceholder: {
    height: 42,
    marginHorizontal: 14,
    marginBottom: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
  },
});

export default OrderCardSkeleton;

