import React, {useEffect, useRef} from 'react';
import {View, TouchableOpacity, StyleSheet, Animated, Easing} from 'react-native';
import OrderCardHeader from './OrderCardHeader';
import OrderCardTitle from './OrderCardTitle';
import OrderCardMetaInfo from './OrderCardMetaInfo';
import OrderCardFooter from './OrderCardFooter';
import {getWorkDirectionName} from '../../utils/workTranslations';

/**
 * Компонент карточки заказа (Premium версия)
 * Собран из переиспользуемых компонентов
 * 
 * @param {object} order - объект заказа
 * @param {function} onPress - обработчик нажатия на карточку
 * @param {number} index - индекс карточки (для анимации)
 */
export default function OrderCardPremium({order, onPress, index = 0}) {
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

  if (!order) {
    return null;
  }

  // Маппинг ID направления → ключ и иконка
  const directionMapping = {
    5: {key: 'repair_and_construction', icon: 'hammer-outline'},
    6: {key: 'handyman_services', icon: 'construct-outline'},
    7: {key: 'air_conditioning', icon: 'snow-outline'},
    8: {key: 'painting_and_finishing', icon: 'color-palette-outline'},
    9: {key: 'electrical', icon: 'flash-outline'},
    10: {key: 'plumbing', icon: 'water-outline'},
    11: {key: 'cleaning', icon: 'sparkles-outline'},
    12: {key: 'custom_furniture', icon: 'cube-outline'},
    13: {key: 'interior_design', icon: 'color-palette-outline'},
    14: {key: 'landscape_design', icon: 'leaf-outline'},
    15: {key: 'roofing_and_facade', icon: 'umbrella-outline'},
    16: {key: 'building_construction', icon: 'construct-outline'},
  };

  // Получаем название и иконку категории
  const workDirectionId = order.work_direction;
  const directionInfo = directionMapping[workDirectionId];
  const categoryKey = directionInfo?.key || workDirectionId;
  const categoryName = categoryKey ? getWorkDirectionName(categoryKey) : null;
  const categoryIconName = directionInfo?.icon || order.work_direction_icon || null;

  // Отклики
  const responsesCount = order.responses_count || order.order_responses_count || 0;
  const hasNewResponses = responsesCount > 0 && [0, 2].includes(order.status);

  return (
    <Animated.View
      style={[
        {
          opacity: fadeAnim,
          transform: [{translateY: slideAnim}, {scale: scaleAnim}],
        },
      ]}>
      <TouchableOpacity
        style={localStyles.card}
        onPress={onPress}
        activeOpacity={0.92}>
        {/* Шапка */}
        <OrderCardHeader status={order.status} createdAt={order.created_at} />

        {/* Название */}
        <OrderCardTitle title={order.name || order.title} />

        {/* Мета-информация */}
        <OrderCardMetaInfo
          workDirection={workDirectionId}
          categoryName={categoryName}
          categoryIcon={categoryIconName}
          responsesCount={responsesCount}
          hasNewResponses={hasNewResponses}
          address={order.address}
          city={order.city}
          workDate={order.work_date}
        />

        {/* Подвал */}
        <OrderCardFooter maxAmount={order.max_amount} onPress={onPress} />
      </TouchableOpacity>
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


