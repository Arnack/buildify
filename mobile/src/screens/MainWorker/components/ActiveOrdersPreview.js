import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const ActiveOrdersPreview = ({
  orders = [],
  onOrderPress,
  onViewAllPress,
  onAddPhotoPress,
}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      delay: 1200,
      useNativeDriver: true,
    }).start();
  }, []);

  // Рендер карточки активного заказа
  const renderOrderCard = (order, index) => {
    const cardAnim = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
      Animated.timing(cardAnim, {
        toValue: 1,
        duration: 300,
        delay: 100 * index,
        useNativeDriver: true,
      }).start();
    }, []);

    const progress = order.progress || 0;
    const progressColor =
      progress >= 80 ? '#10B981' : progress >= 40 ? '#F59E0B' : '#3B82F6';

    return (
      <Animated.View
        key={order.id}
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
          onPress={() => onOrderPress(order)}
          activeOpacity={0.9}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            borderWidth: 2,
            borderColor: '#10B981',
            padding: 16,
            shadowColor: '#10B981',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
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
              {order.title || 'Без названия'}
            </Text>
            <Ionicons name="ellipsis-vertical" size={18} color="#9CA3AF" />
          </View>

          {/* Категория + Рейтинг заказчика */}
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
              }}>
              {order.category || 'Категория'} • Заказчик:{' '}
            </Text>
            <Ionicons name="star" size={14} color="#F59E0B" />
            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                color: '#111827',
                marginLeft: 2,
              }}>
              {order.customer_rating || '—'}
            </Text>
          </View>

          {/* Этап + Кнопка фото */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}>
            <View style={{flex: 1}}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '500',
                  color: '#6B7280',
                  marginBottom: 4,
                }}>
                Этап: <Text style={{color: '#111827', fontWeight: '600'}}>{order.stage || 'Выполнение'}</Text>
              </Text>
            </View>

            {/* Кнопка добавить фото */}
            <TouchableOpacity
              onPress={() => onAddPhotoPress(order.id)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#F3F4F6',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Ionicons name="camera" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Стоимость + Дедлайн */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name="cash-outline" size={16} color="#10B981" />
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '700',
                  color: '#10B981',
                  marginLeft: 6,
                }}>
                {order.price || 0} AED
              </Text>
            </View>

            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name="calendar-outline" size={16} color="#6B7280" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: '#6B7280',
                  marginLeft: 6,
                }}>
                {order.deadline || '—'}
              </Text>
            </View>
          </View>

          {/* Прогресс-бар */}
          {progress > 0 && (
            <View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '500',
                    color: '#6B7280',
                  }}>
                  Прогресс:
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: progressColor,
                  }}>
                  {progress}%
                </Text>
              </View>
              <View
                style={{
                  height: 6,
                  backgroundColor: '#E5E7EB',
                  borderRadius: 3,
                  overflow: 'hidden',
                }}>
                <Animated.View
                  style={{
                    width: `${progress}%`,
                    height: '100%',
                    backgroundColor: progressColor,
                    borderRadius: 3,
                  }}
                />
              </View>
            </View>
          )}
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
              backgroundColor: '#F0FDF4',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 8,
            }}>
            <Ionicons name="hammer" size={18} color="#10B981" />
          </View>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '700',
              color: '#111827',
            }}>
            {t('worker_active_orders_title')} ({orders.length})
          </Text>
        </View>

        {orders.length > 3 && (
          <TouchableOpacity onPress={onViewAllPress}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '500',
                color: '#3B82F6',
              }}>
              {t('worker_active_orders_view_all')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Контент */}
      {orders.length > 0 ? (
        <View>
          {orders.slice(0, 3).map((order, index) =>
            renderOrderCard(order, index),
          )}
        </View>
      ) : (
        // Empty State
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            padding: 24,
            alignItems: 'center',
          }}>
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: '#F3F4F6',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 12,
            }}>
            <Ionicons name="hammer-outline" size={40} color="#9CA3AF" />
          </View>
          <Text
            style={{
              fontSize: 17,
              fontWeight: '600',
              color: '#111827',
              textAlign: 'center',
              marginBottom: 8,
            }}>
            {t('worker_active_orders_empty_title')}
          </Text>
          <Text
            style={{
              fontSize: 14,
              fontWeight: '400',
              color: '#6B7280',
              textAlign: 'center',
              lineHeight: 20,
            }}>
            {t('worker_active_orders_empty_desc')}
          </Text>
        </View>
      )}
    </Animated.View>
  );
};

export default ActiveOrdersPreview;

