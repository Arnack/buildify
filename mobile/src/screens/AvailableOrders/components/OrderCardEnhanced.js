import React, {memo, useEffect, useRef} from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import Text from '../../../components/Text';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {useNavigation} from '@react-navigation/native';
import styles from '../../../styles';
import {formatPrice} from '../../../utils/orderUtils';
import LinearGradient from 'react-native-linear-gradient';
import moment from 'moment';

/**
 * Карточка доступного заказа
 * Использует тот же дизайн, что и MyOrderCardPremium на главной странице
 * С добавлением стикера NEW
 */
const OrderCardEnhanced = memo(
  ({order, onRespond, isLoading = false, hasResponded = false, index = 0}) => {
    const {t} = useTranslation();
    const navigation = useNavigation();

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

    // Проверяем новый заказ (< 24 часа)
    const isNew = moment().diff(moment(order.created_at), 'hours') < 24;

    // Форматируем дату
    const formatDate = dateString => {
      if (!dateString) return 'N/A';
      try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
          return dateString;
        }
        return date.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
      } catch {
        return dateString;
      }
    };

    // Обработчик нажатия на карточку
    const handlePress = () => {
      console.log('[OrderCardEnhanced] Navigating to OrderWorker with orderId:', order.id);
      navigation.navigate('OrderWorker', {orderId: order.id});
    };

    // Статус заказа (для доступных заказов всегда "SearchExecutor")
    const currentStatus = {
      text: t('Searching for performer'),
      gradient: ['#6B7280', '#4B5563'],
      icon: 'search',
    };

    // ✅ Используем локализованное название категории из API
    const categoryName = order.work_direction_label || order.work_type_label || null;
    const categoryIconName = order.work_direction_icon || null;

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
          onPress={handlePress}
          activeOpacity={0.92}>
          {/* Top section - status and date */}
          <View style={localStyles.topSection}>
            <LinearGradient
              colors={currentStatus.gradient}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={localStyles.statusBadge}>
              <Ionicons name={currentStatus.icon} size={10} color="#FFFFFF" />
              <Text style={localStyles.statusText}>{currentStatus.text}</Text>
            </LinearGradient>

            <View style={localStyles.dateContainer}>
              {isNew && (
                <View style={localStyles.newBadge}>
                  <Ionicons name="flame" size={11} color="#FFFFFF" />
                  <Text style={localStyles.newBadgeText}>NEW</Text>
                </View>
              )}
              <Ionicons name="calendar-outline" size={11} color="#9CA3AF" />
              <Text style={localStyles.dateText}>{formatDate(order.created_at)}</Text>
            </View>
          </View>

          {/* Title bar - контрастная полоска */}
          <LinearGradient
            colors={['#F3F4F6', '#FFFFFF']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={localStyles.titleBar}>
            <Text style={localStyles.orderTitle} numberOfLines={1}>
              {order.name || order.title}
            </Text>
          </LinearGradient>

          {/* Compact info section */}
          <View style={localStyles.compactInfo}>
            {/* Category */}
            <View style={localStyles.categoryResponsesRow}>
              {categoryName && (
                <View style={localStyles.categoryBadge}>
                  {categoryIconName && (
                    <Ionicons
                      name={categoryIconName}
                      size={14}
                      color={styles.colors.primary}
                    />
                  )}
                  <Text style={localStyles.categoryText} numberOfLines={1}>
                    {categoryName}
                  </Text>
                </View>
              )}
            </View>

            {/* Address and Date */}
            <View style={localStyles.metaRow}>
              <View style={localStyles.metaItem}>
                <Ionicons name="location" size={12} color="#6B7280" />
                <Text style={localStyles.metaText} numberOfLines={1}>
                  {order.address || order.city || t('Address')}
                </Text>
              </View>
              <View style={localStyles.metaItem}>
                <Ionicons name="calendar" size={12} color="#6B7280" />
                <Text style={localStyles.metaText} numberOfLines={1}>
                  {order.work_date
                    ? formatDate(order.work_date)
                    : t('Date not specified')}
                </Text>
              </View>
            </View>
          </View>

          {/* Bottom section - price and action */}
          <View style={localStyles.bottomSection}>
            <View style={localStyles.priceContainer}>
              <Text style={localStyles.priceLabel}>{t('Budget')}</Text>
              <Text style={localStyles.priceValue}>
                {formatPrice(order.max_amount)}
              </Text>
            </View>

            <TouchableOpacity
              style={localStyles.actionButton}
              activeOpacity={0.7}
              onPress={handlePress}>
              <Text style={localStyles.actionText}>{t('View details')}</Text>
              <Ionicons
                name="arrow-forward"
                size={14}
                color={styles.colors.primary}
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.order.id === nextProps.order.id &&
      prevProps.isLoading === nextProps.isLoading &&
      prevProps.hasResponded === nextProps.hasResponded
    );
  },
);

OrderCardEnhanced.displayName = 'OrderCardEnhanced';

export default OrderCardEnhanced;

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
  topSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#F59E0B',
    gap: 3,
  },
  newBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  titleBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  orderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
  compactInfo: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  categoryResponsesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
  },
  categoryText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: styles.colors.primary,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  metaItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FAFBFC',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.04)',
  },
  priceContainer: {
    gap: 2,
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: styles.colors.primary,
  },
});
