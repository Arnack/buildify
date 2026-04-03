import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';
import MyOrderCardPremium from '../../../components/MyOrderCard_Premium';

const AvailableOrdersPreview = ({
  orders = [],
  onOrderPress,
  onViewAllPress,
  isBlurred = false,
  onUnlockPress,
}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const displayOrders = orders.slice(0, 3);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        marginHorizontal: 16,
        marginTop: 24,
        marginBottom: 8,
      }}>
      {/* Заголовок */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 16,
        }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: '#F0FDF4',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 12,
          }}>
          <Ionicons name="list" size={22} color="#10B981" />
        </View>
        <View style={{flex: 1}}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: '#111827',
            }}>
            {t('worker_available_orders_title')}
          </Text>
        </View>
        {!isBlurred && orders.length > 3 && (
          <TouchableOpacity onPress={onViewAllPress}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                color: '#10B981',
              }}>
              {t('worker_available_orders_view_all')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Контент с заказами */}
      <View style={{position: 'relative'}}>
        {/* Карточки заказов */}
        <View style={{opacity: isBlurred ? 0.7 : 1}}>
          {displayOrders.length > 0 ? (
            <>
              {displayOrders.map((order, index) => (
                <View key={order.id || index} style={{marginBottom: 12}}>
                  <MyOrderCardPremium
                    order={order}
                    onPress={() => !isBlurred && onOrderPress(order)}
                    index={index}
                    hideResponsesCount={true}
                  />
                </View>
              ))}
              
              {/* Кнопка "Смотреть все" - показывается всегда, если есть хотя бы один заказ */}
              {!isBlurred && displayOrders.length > 0 && (
                <TouchableOpacity
                  onPress={onViewAllPress}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 4,
                    borderWidth: 2,
                    borderColor: '#10B981',
                  }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: '#10B981',
                      marginRight: 8,
                    }}>
                    {t('worker_available_orders_view_all_btn')}
                  </Text>
                  <Ionicons name="arrow-forward" size={20} color="#10B981" />
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 16,
                padding: 32,
                alignItems: 'center',
              }}>
              <Ionicons name="file-tray-outline" size={56} color="#D1D5DB" />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#6B7280',
                  marginTop: 16,
                  textAlign: 'center',
                }}>
                {t('worker_available_orders_empty_title')}
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '400',
                  color: '#9CA3AF',
                  marginTop: 8,
                  textAlign: 'center',
                }}>
                {t('worker_available_orders_empty_desc')}
              </Text>
            </View>
          )}
        </View>

        {/* Overlay с блокировкой (поверх карточек) */}
        {isBlurred && displayOrders.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={onUnlockPress}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.75)',
              borderRadius: 16,
              padding: 24,
            }}>
            <View
              style={{
                backgroundColor: '#EBF5FF',
                borderRadius: 16,
                padding: 24,
                alignItems: 'center',
                maxWidth: 320,
                shadowColor: '#3B82F6',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.2,
                shadowRadius: 12,
                elevation: 8,
              }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: '#3B82F6',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 16,
                }}>
                <Ionicons name="lock-closed" size={32} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: '#1E40AF',
                  textAlign: 'center',
                  marginBottom: 8,
                }}>
                {t('worker_available_orders_locked_title')}
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '400',
                  color: '#3B82F6',
                  textAlign: 'center',
                  lineHeight: 20,
                  marginBottom: 16,
                }}>
                {t('worker_available_orders_locked_desc')}
              </Text>
              <View
                style={{
                  backgroundColor: '#3B82F6',
                  borderRadius: 10,
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: '#FFFFFF',
                    marginRight: 8,
                  }}>
                  {t('worker_available_orders_locked_btn')}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </View>
            </View>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
};

export default AvailableOrdersPreview;

