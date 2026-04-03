import React, {useRef, useEffect} from 'react';
import {View, Text, TouchableOpacity, Animated, StyleSheet, ScrollView, Image} from 'react-native';
import PropTypes from 'prop-types';
import LinearGradient from 'react-native-linear-gradient';

// Импорт PNG иконок (React Native автоматически выберет правильный размер)
const HOUSE_ICONS = {
  basic: require('../../../images/tariffs/house-basic.png'),
  standard: require('../../../images/tariffs/house-standard.png'),
  premium: require('../../../images/tariffs/house-premium.png'),
};

/**
 * PricingCard - Карточка тарифного плана
 * 
 * Features:
 * - Разные уровни (Free, Basic, Pro, Enterprise)
 * - Badges (MOST POPULAR, BEST VALUE)
 * - Glow animations для premium
 * - Feature lists
 * - Integration с payment
 */
const PricingCard = ({
  tariff,
  isPopular = false,
  isBestValue = false,
  isCurrentPlan = false,
  onSelect,
  disabled = false,
}) => {
  const glowAnim = useRef(new Animated.Value(0)).current;

  // ⚠️ Преобразуем price в number (может прийти как string из API)
  const price = parseFloat(tariff.price) || 0;
  const isFree = price === 0 || tariff.name === 'Free';
  const isPremium = isPopular || isBestValue;
  
  // Glow анимация для популярных планов
  useEffect(() => {
    if (isPopular || isBestValue) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [isPopular, isBestValue]);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  // Определяем градиенты в зависимости от типа плана
  const getGradients = () => {
    if (isFree) {
      return {
        border: ['#9CA3AF', '#6B7280'],
        badge: ['#9CA3AF', '#6B7280'],
      };
    }
    if (isPopular) {
      return {
        border: ['#8B5CF6', '#EC4899'],
        badge: ['#8B5CF6', '#EC4899'],
      };
    }
    if (isBestValue) {
      return {
        border: ['#10B981', '#06B6D4'],
        badge: ['#10B981', '#06B6D4'],
      };
    }
    return {
      border: ['#6366F1', '#8B5CF6'],
      badge: ['#6366F1', '#8B5CF6'],
    };
  };

  const gradients = getGradients();

  // Выбор иконки в зависимости от типа тарифа
  const getHouseIcon = () => {
    const name = (tariff.name || '').toLowerCase();
    
    if (name.includes('free') || name.includes('basic')) {
      return HOUSE_ICONS.basic;
    }
    if (name.includes('standard') || name.includes('pro')) {
      return HOUSE_ICONS.standard;
    }
    if (name.includes('premium') || name.includes('enterprise')) {
      return HOUSE_ICONS.premium;
    }
    return HOUSE_ICONS.basic;
  };

  // Форматирование цены в AED
  const formatPrice = price => {
    return price === 0 ? 'Free' : `${price} AED`;
  };

  // Feature list (можно расширить на основе данных тарифа)
  const features = [
    {text: `${tariff.max_leads || 0} Leads per period`, included: true},
    {text: `${tariff.max_response_slots || 0} Response Slots`, included: true},
    {text: `${tariff.duration_days || 0} days validity`, included: true},
    {text: 'Priority Support', included: !isFree},
    {text: 'Advanced Analytics', included: tariff.name.includes('Pro') || tariff.name.includes('Enterprise')},
    {text: 'Dedicated Manager', included: tariff.name.includes('Enterprise')},
  ];

  return (
    <View style={[styles.container, isCurrentPlan && styles.currentPlanContainer]}>
      {/* Glow Effect для premium планов */}
      {isPremium && (
        <Animated.View
          style={[
            styles.glowContainer,
            {
              opacity: glowOpacity,
            },
          ]}>
          <LinearGradient
            colors={[...gradients.border, gradients.border[0]]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}

      {/* Main Card - ГОРИЗОНТАЛЬНЫЙ LAYOUT */}
      <LinearGradient
        colors={isPremium ? gradients.border : ['rgba(229, 231, 235, 0.5)', 'rgba(229, 231, 235, 0.5)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradient}>
        <View style={styles.card}>
          {/* Badge */}
          {(isPopular || isBestValue || isCurrentPlan) && (
            <View style={styles.badgeContainer}>
              <LinearGradient
                colors={isCurrentPlan ? ['#10B981', '#059669'] : gradients.badge}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={styles.badge}>
                <Text style={styles.badgeText}>
                  {isCurrentPlan ? '✓ CURRENT' : isPopular ? '🔥 POPULAR' : '💰 BEST'}
                </Text>
              </LinearGradient>
            </View>
          )}

          {/* Горизонтальный контент */}
          <View style={styles.horizontalContent}>
            {/* Левая часть: Иконка + Название + Цена */}
            <View style={styles.leftSection}>
              <View style={styles.iconContainer}>
                <Image 
                  source={getHouseIcon()} 
                  style={styles.houseIcon}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.planInfo}>
                <Text style={styles.planName}>{tariff.name}</Text>
                <View style={styles.priceContainer}>
                  <Text style={styles.price}>{formatPrice(price)}</Text>
                  {!isFree && (
                    <Text style={styles.pricePeriod}>/ {tariff.duration_days}d</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Разделитель */}
            <View style={styles.divider} />

            {/* Правая часть: Features с пояснениями */}
            <View style={styles.rightSection}>
              <View style={styles.compactFeature}>
                <View style={styles.featureIconContainer}>
                  <Text style={styles.featureIconText}>📊</Text>
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureValue}>{tariff.max_leads || 0} Leads</Text>
                  <Text style={styles.featureLabel}>Purchased contacts</Text>
                </View>
              </View>
              <View style={styles.compactFeature}>
                <View style={styles.featureIconContainer}>
                  <Text style={styles.featureIconText}>💬</Text>
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureValue}>{tariff.max_response_slots || 0} Slots</Text>
                  <Text style={styles.featureLabel}>Active responses</Text>
                </View>
              </View>
              <View style={styles.compactFeature}>
                <View style={styles.featureIconContainer}>
                  <Text style={styles.featureIconText}>⏱</Text>
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureValue}>{tariff.duration_days || 0} days</Text>
                  <Text style={styles.featureLabel}>Subscription period</Text>
                </View>
              </View>
            </View>
          </View>

          {/* CTA Button */}
          <TouchableOpacity
            style={[
              styles.ctaButton,
              disabled && styles.ctaButtonDisabled,
              isCurrentPlan && styles.ctaButtonCurrent,
            ]}
            onPress={() => !disabled && !isCurrentPlan && onSelect(tariff)}
            disabled={disabled || isCurrentPlan}
            activeOpacity={0.8}>
            {isPremium && !isCurrentPlan ? (
              <LinearGradient
                colors={gradients.border}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={styles.ctaGradient}>
                <Text style={styles.ctaTextPremium}>
                  {isFree ? 'Current Plan' : 'Get Started'}
                </Text>
              </LinearGradient>
            ) : (
              <View style={[styles.ctaGradient, isCurrentPlan && styles.ctaCurrent]}>
                <Text style={[styles.ctaText, isCurrentPlan && styles.ctaTextCurrent]}>
                  {isCurrentPlan ? 'Current Plan' : isFree ? 'Free Plan' : 'Choose Plan'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
};

/**
 * FeatureItem - Элемент списка функций
 */
const FeatureItem = ({text, included}) => (
  <View style={styles.featureItem}>
    <Text style={[styles.featureIcon, !included && styles.featureIconDisabled]}>
      {included ? '✓' : '✕'}
    </Text>
    <Text style={[styles.featureText, !included && styles.featureTextDisabled]}>
      {text}
    </Text>
  </View>
);

PricingCard.propTypes = {
  tariff: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired, // Может быть строкой из API
    duration_days: PropTypes.number.isRequired,
    max_leads: PropTypes.number,
    max_response_slots: PropTypes.number,
  }).isRequired,
  isPopular: PropTypes.bool,
  isBestValue: PropTypes.bool,
  isCurrentPlan: PropTypes.bool,
  onSelect: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

FeatureItem.propTypes = {
  text: PropTypes.string.isRequired,
  included: PropTypes.bool.isRequired,
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    position: 'relative',
  },
  currentPlanContainer: {
    marginBottom: 12,
  },
  glowContainer: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 16,
    zIndex: -1,
  },
  gradient: {
    borderRadius: 12,
    padding: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 14,
    minHeight: 130,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  badgeContainer: {
    position: 'absolute',
    top: -8,
    left: 12,
    zIndex: 10,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  // Горизонтальный layout
  horizontalContent: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 12,
    minHeight: 75,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1.2,
    paddingRight: 8,
  },
  iconContainer: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  houseIcon: {
    width: 40,
    height: 40,
  },
  planInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  planName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3579F5',
  },
  pricePeriod: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: '#E5E7EB',
    marginHorizontal: 12,
  },
  rightSection: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  compactFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  featureIconContainer: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  featureIconText: {
    fontSize: 14,
  },
  featureContent: {
    flex: 1,
  },
  featureValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    marginBottom: 1,
  },
  featureLabel: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '400',
  },
  // Старые стили для FeatureItem (не используются в горизонтальном layout)
  header: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 12,
  },
  features: {
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureIconDisabled: {
    color: '#D1D5DB',
  },
  featureTextDisabled: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  // Кнопка
  ctaButton: {
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#3579F5',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  ctaButtonDisabled: {
    opacity: 0.5,
  },
  ctaButtonCurrent: {
    shadowOpacity: 0.1,
  },
  ctaGradient: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(53, 121, 245, 0.1)',
  },
  ctaCurrent: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3579F5',
  },
  ctaTextCurrent: {
    color: '#10B981',
  },
  ctaTextPremium: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default PricingCard;

