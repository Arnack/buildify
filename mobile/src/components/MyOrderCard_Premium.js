import React, {useEffect, useRef} from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Image,
  Animated,
  Easing,
} from 'react-native';
import {useSelector} from 'react-redux';
import Text from './Text';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import styles from '../styles';
import {getAvatarUrl} from '../config';
import {formatPrice} from '../utils/orderUtils';
import LinearGradient from 'react-native-linear-gradient';
import {isOrderUnread} from '../hooks/useOrderViewTracker';

const MyOrderCardPremium = ({order, onPress, index = 0, hideResponsesCount = false}) => {
  const {t} = useTranslation();
  const notifications = useSelector(state => state.notifications);
  const auth = useSelector(state => state.auth);
  const userType = auth?.userData?.type || 0;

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

  // Получаем аватар исполнителя (если есть)
  const executorAvatar = order.executor?.avatar
    ? {uri: getAvatarUrl(order.executor.avatar)}
    : null;

  // Статусы заказов
  const orderStatuses = {
    0: {
      text: t('Searching for performer'),
      color: '#6B7280',
      gradient: ['#6B7280', '#4B5563'],
      icon: 'search',
    },
    2: {
      text: t('Selecting executor'),
      color: '#6366F1',
      gradient: ['#6366F1', '#4F46E5'],
      icon: 'people',
    },
    3: {
      text: t('Executor selected'),
      color: '#F59E0B',
      gradient: ['#F59E0B', '#D97706'],
      icon: 'checkmark-done',
    },
    4: {
      text: t('In work'),
      color: styles.colors.primary,
      gradient: [styles.colors.primary, '#2563EB'],
      icon: 'construct',
    },
    8: {
      text: t('Completed'),
      color: '#10B981',
      gradient: ['#10B981', '#059669'],
      icon: 'checkmark-circle',
    },
  };

  const currentStatus = orderStatuses[order.status] || {
    text: t('Unknown status'),
    color: '#6B7280',
    gradient: ['#6B7280', '#4B5563'],
    icon: 'help-circle',
  };

  // Определяем видимость бейджей (отклики для заказчика, уведомления для исполнителя)
  const isExecutor = userType === 0 || userType === '0';
  const isCustomer = userType === 1 || userType === '1';
  const showResponsesBadge = !hideResponsesCount && !isExecutor;
  const showNotificationsBadge = !hideResponsesCount && isExecutor;

  // Определяем, нужно ли показывать бейдж новых откликов (для заказчика)
  const responsesCount = order.responses_count || order.order_responses_count || 0;
  const hasNewResponses = responsesCount > 0 && [0, 2].includes(order.status);

  // Считаем "непрочитанные" уведомления для исполнителя
  const viewedOrdersRaw = notifications?.viewed_orders || [];
  const viewedOrdersArray = Array.isArray(viewedOrdersRaw)
    ? viewedOrdersRaw
    : Array.from(viewedOrdersRaw);
  const viewedOrdersSet = new Set(viewedOrdersArray);

  const backendNotificationCount =
    order.executor_notifications_count ??
    order.notifications_count ??
    order.unread_notifications_count ??
    0;

  const calculatedUnread = isOrderUnread(order, viewedOrdersSet, userType);
  const notificationCount =
    backendNotificationCount > 0
      ? backendNotificationCount
      : calculatedUnread
      ? 1
      : 0;
  const hasNotifications = notificationCount > 0;

  // ✅ Используем локализованное название категории из API
  const categoryName = order.work_direction_label || order.work_type_label || null;
  const categoryIconName = order.work_direction_icon || null;

  console.log('[MyOrderCard] categoryName:', categoryName, 'icon:', categoryIconName);
  
  // ✅ Логирование данных о заказчике для отладки
  if (order.author) {
    console.log('[MyOrderCard] Customer info for order', order.id, ':', {
      customerId: order.author.id,
      customerName: order.author.name,
      customerRating: order.author.customer_rating,
      customerReviewsCount: order.author.customer_reviews_count,
      customerOrdersCount: order.author.customer_orders_count,
    });
  } else {
    console.log('[MyOrderCard] No customer info for order', order.id);
  }

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        {
          opacity: fadeAnim,
          transform: [
            {translateY: slideAnim},
            {scale: scaleAnim},
          ],
        },
      ]}>
      <TouchableOpacity
        style={localStyles.card}
        onPress={onPress}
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
          {/* Category and Responses */}
          <View style={localStyles.categoryResponsesRow}>
            {/* Category */}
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

            {/* Responses count for customers */}
            {showResponsesBadge && (
              <View
                style={[
                  localStyles.responsesBox,
                  hasNewResponses && localStyles.responsesBoxActive,
                ]}>
                <Ionicons
                  name="people"
                  size={12}
                  color={hasNewResponses ? '#EF4444' : '#6B7280'}
                />
                <Text
                  style={[
                    localStyles.responsesBoxText,
                    hasNewResponses && localStyles.responsesBoxTextActive,
                  ]}>
                  {responsesCount}
                </Text>
              </View>
            )}

            {/* Notification badge for executors */}
            {showNotificationsBadge && (
              <View
                style={[
                  localStyles.notificationBadge,
                  hasNotifications && localStyles.notificationBadgeActive,
                ]}>
                <Ionicons
                  name={hasNotifications ? 'notifications' : 'notifications-outline'}
                  size={12}
                  color={hasNotifications ? '#F97316' : '#9CA3AF'}
                />
                <Text
                  style={[
                    localStyles.notificationBadgeText,
                    hasNotifications && localStyles.notificationBadgeTextActive,
                  ]}>
                  {notificationCount}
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
            onPress={onPress}>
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
};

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
  responsesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    minWidth: 60,
    justifyContent: 'center',
  },
  responsesBoxActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
  },
  responsesBoxText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  responsesBoxTextActive: {
    color: '#EF4444',
  },
  notificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    minWidth: 58,
    justifyContent: 'center',
  },
  notificationBadgeActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FDBA74',
  },
  notificationBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  notificationBadgeTextActive: {
    color: '#EA580C',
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

export default MyOrderCardPremium;

