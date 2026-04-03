import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const SubscriptionStatusWorker = ({subscription, onPress}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  const tariff = subscription?.tariff;
  const days_until_expiration = subscription?.days_until_expiration;
  // ⚠️ НОВАЯ ЛОГИКА: Используем новые поля
  const available_leads = subscription?.available_leads;
  const used_leads_count = subscription?.used_leads_count;
  const available_response_slots = subscription?.available_response_slots;
  const active_response_slots = subscription?.active_response_slots;
  const max_leads = tariff?.max_leads;
  const max_response_slots = tariff?.max_response_slots;
  
  // Обратная совместимость со старыми полями
  const remaining_orders = subscription?.remaining_orders || available_leads;
  const remaining_contacts = subscription?.remaining_contacts || available_response_slots;
  const max_orders = tariff?.max_orders || max_leads;
  const max_contacts = tariff?.max_contacts || max_response_slots;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      delay: 400,
      useNativeDriver: true,
    }).start();

    // Pulse если критическое состояние
    const isCritical =
      days_until_expiration !== null &&
      (days_until_expiration <= 3 ||
        (remaining_orders !== null && remaining_orders < 5));

    if (isCritical) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [days_until_expiration, remaining_orders]);

  // Определяем статус и цвета
  const getStatusConfig = () => {
    // Безлимитная или бесплатная
    if (days_until_expiration === null) {
      return {
        borderColor: '#3B82F6',
        badgeColor: '#3B82F6',
        badgeText: t('worker_subscription_unlimited'),
      };
    }

    // Истекла
    if (days_until_expiration <= 0) {
      return {
        borderColor: '#EF4444',
        badgeColor: '#EF4444',
        badgeText: t('worker_subscription_expired'),
      };
    }

    // Скоро истекает
    if (days_until_expiration <= 3) {
      return {
        borderColor: '#F59E0B',
        badgeColor: '#F59E0B',
        badgeText: t('worker_subscription_days', {
          days: days_until_expiration,
        }),
      };
    }

    // Активна
    return {
      borderColor: '#10B981',
      badgeColor: '#10B981',
      badgeText: t('worker_subscription_days', {
        days: days_until_expiration,
      }),
    };
  };

  const status = getStatusConfig();

  // Вычисляем прогресс для лимитов
  const getProgress = (used, total) => {
    if (!total || total === 0) return 0;
    const remaining = used;
    return ((total - remaining) / total) * 100;
  };

  const ordersProgress = getProgress(remaining_orders, max_orders);
  const contactsProgress = getProgress(remaining_contacts, max_contacts);

  // Цвет прогресс-бара в зависимости от заполненности
  const getProgressColor = progress => {
    if (progress >= 80) return '#EF4444'; // Красный
    if (progress >= 60) return '#F59E0B'; // Оранжевый
    return '#10B981'; // Зеленый
  };

  const renderProgressBar = (label, remaining, total) => {
    if (total === null || total === undefined) return null;

    const progress = getProgress(remaining, total);
    const progressColor = getProgressColor(progress);

    return (
      <View style={{marginTop: 12}}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '500',
              color: '#6B7280',
            }}>
            {label}
          </Text>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '600',
              color: progress >= 80 ? '#EF4444' : '#111827',
            }}>
            {remaining} / {total}
          </Text>
        </View>
        <View
          style={{
            height: 6,
            backgroundColor: '#E5E7EB',
            borderRadius: 3,
            overflow: 'hidden',
          }}>
          <View
            style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: progressColor,
              borderRadius: 3,
            }}
          />
        </View>
      </View>
    );
  };

  return (
    <Animated.View
      style={{
        marginHorizontal: 16,
        marginTop: 24,
        opacity: fadeAnim,
        transform: [{scale: pulseAnim}],
      }}>
      {/* Заголовок секции */}
      <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12}}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: '#EBF5FF',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 8,
          }}>
          <Ionicons name="document-text" size={18} color="#3B82F6" />
        </View>
        <Text
          style={{
            fontSize: 18,
            fontWeight: '700',
            color: '#111827',
          }}>
          {t('worker_subscription_title')}
        </Text>
      </View>

      {/* Карточка подписки */}
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          borderWidth: 2,
          borderColor: status.borderColor,
          padding: 16,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}>
        {/* Верхняя часть - Название и статус */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}>
          <Text
            style={{
              fontSize: 17,
              fontWeight: '700',
              color: '#111827',
              flex: 1,
            }}>
            {tariff?.name || t('Free tariff')}
          </Text>

          {/* Бейдж статуса */}
          <View
            style={{
              backgroundColor: status.badgeColor,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 14,
              height: 28,
            }}>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: '700',
              }}>
              {status.badgeText}
            </Text>
          </View>
        </View>

        {/* Прогресс-бары для лимитов */}
        {remaining_orders !== null &&
          renderProgressBar(
            t('worker_subscription_responses_limit', {
              used: remaining_orders,
              total: max_orders,
            }).split(':')[0],
            remaining_orders,
            max_orders,
          )}

        {remaining_contacts !== null &&
          renderProgressBar(
            'Контакты',
            remaining_contacts,
            max_contacts,
          )}

        {/* Нижняя часть - Детали */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 12,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: '#E5E7EB',
          }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: '400',
              color: '#6B7280',
            }}>
            {tariff?.price || 0} AED{' '}
            {days_until_expiration !== null &&
              `• ${days_until_expiration} ${t('days')}`}
          </Text>

          <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default SubscriptionStatusWorker;

