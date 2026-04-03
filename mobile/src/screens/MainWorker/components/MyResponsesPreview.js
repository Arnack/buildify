import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';
import {EmptyState} from '../../../components/premium';

const MyResponsesPreview = ({
  responses = [],
  onResponsePress,
  onViewAllPress,
  onFindOrdersPress,
}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      delay: 1000,
      useNativeDriver: true,
    }).start();
  }, []);

  // Статусы откликов с конфигурацией
  const getStatusConfig = status => {
    const configs = {
      pending: {
        bgColor: '#DBEAFE',
        textColor: '#1E40AF',
        text: t('worker_response_status_pending'),
      },
      viewed: {
        bgColor: '#E0E7FF',
        textColor: '#4338CA',
        text: t('worker_response_status_viewed'),
      },
      accepted: {
        bgColor: '#D1FAE5',
        textColor: '#065F46',
        text: t('worker_response_status_accepted'),
      },
      rejected: {
        bgColor: '#FEE2E2',
        textColor: '#991B1B',
        text: t('worker_response_status_rejected'),
      },
      cancelled: {
        bgColor: '#F3F4F6',
        textColor: '#4B5563',
        text: 'Отменен',
      },
    };
    return configs[status] || configs.pending;
  };

  // Формат времени
  const formatTime = dateString => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Только что';
    if (diffInHours < 24) return `${diffInHours} ч назад`;
    if (diffInHours < 48) return 'Вчера';
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} дн назад`;
  };

  // Рендер карточки отклика
  const renderResponseCard = (response, index) => {
    const cardAnim = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
      Animated.timing(cardAnim, {
        toValue: 1,
        duration: 300,
        delay: 100 * index,
        useNativeDriver: true,
      }).start();
    }, []);

    const statusConfig = getStatusConfig(response.status);

    return (
      <Animated.View
        key={response.id}
        style={{
          opacity: cardAnim,
          transform: [
            {
              translateY: cardAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
          marginBottom: 12,
        }}>
        <TouchableOpacity
          onPress={() => onResponsePress(response)}
          activeOpacity={0.9}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            padding: 16,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1},
            shadowOpacity: 0.05,
            shadowRadius: 3,
            elevation: 2,
          }}>
          {/* Заголовок + меню */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 8,
            }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#111827',
                flex: 1,
                marginRight: 8,
              }}
              numberOfLines={1}>
              {response.order_title || 'Без названия'}
            </Text>
            <Ionicons name="ellipsis-vertical" size={18} color="#9CA3AF" />
          </View>

          {/* Категория + Локация */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 12,
            }}>
            <Ionicons name="hammer" size={14} color="#6B7280" />
            <Text
              style={{
                fontSize: 14,
                fontWeight: '400',
                color: '#6B7280',
                marginLeft: 6,
              }}
              numberOfLines={1}>
              {response.category || 'Категория'} • {response.location || 'Локация'}
            </Text>
          </View>

          {/* Ваше предложение */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 6,
            }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '400',
                color: '#6B7280',
                marginRight: 6,
              }}>
              {t('worker_response_your_offer')}:
            </Text>
            <Text
              style={{
                fontSize: 15,
                fontWeight: '700',
                color: '#10B981',
              }}>
              {response.my_offer || 0} AED
            </Text>
          </View>

          {/* Бюджет заказа */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 12,
            }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '400',
                color: '#6B7280',
                marginRight: 6,
              }}>
              {t('worker_response_order_budget')}:
            </Text>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                color: '#111827',
              }}>
              {response.order_budget || 0} AED
            </Text>
          </View>

          {/* Статус + Время */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: '#F3F4F6',
            }}>
            {/* Статус */}
            <View
              style={{
                backgroundColor: statusConfig.bgColor,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 14,
                height: 28,
              }}>
              <Text
                style={{
                  color: statusConfig.textColor,
                  fontSize: 12,
                  fontWeight: '600',
                }}>
                {statusConfig.text}
              </Text>
            </View>

            {/* Время */}
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name="time-outline" size={14} color="#9CA3AF" />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '400',
                  color: '#9CA3AF',
                  marginLeft: 4,
                }}>
                {formatTime(response.created_at)}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <Animated.View
      style={{
        marginHorizontal: 16,
        marginTop: 32,
        opacity: fadeAnim,
      }}>
      {/* Заголовок секции */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: '#EFF6FF',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 8,
            }}>
            <Ionicons name="chatbubbles" size={18} color="#3B82F6" />
          </View>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '700',
              color: '#111827',
            }}>
            {t('worker_responses_title')} ({responses.length})
          </Text>
        </View>

        {responses.length > 0 && (
          <TouchableOpacity onPress={onViewAllPress}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '500',
                color: '#3B82F6',
              }}>
              {t('worker_responses_view_all')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Контент */}
      {responses.length > 0 ? (
        <View>
          {responses.slice(0, 5).map((response, index) =>
            renderResponseCard(response, index),
          )}
        </View>
      ) : (
        // Empty State
        <View
          style={{
            backgroundColor: '#F9FAFB',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            borderStyle: 'dashed',
            padding: 32,
            alignItems: 'center',
          }}>
          <View
            style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: '#FFFFFF',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 16,
            }}>
            <Ionicons name="chatbubble-outline" size={64} color="#D1D5DB" />
          </View>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: '#111827',
              textAlign: 'center',
              marginBottom: 8,
            }}>
            {t('worker_responses_empty_title')}
          </Text>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '400',
              color: '#6B7280',
              textAlign: 'center',
              lineHeight: 22,
              marginBottom: 20,
            }}>
            {t('worker_responses_empty_desc')}
          </Text>
          <TouchableOpacity
            onPress={onFindOrdersPress}
            style={{
              backgroundColor: '#3B82F6',
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <Ionicons
              name="search"
              size={20}
              color="#FFFFFF"
              style={{marginRight: 8}}
            />
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 16,
                fontWeight: '600',
              }}>
              {t('worker_responses_empty_cta')}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
};

export default MyResponsesPreview;

