import React, {useCallback, useEffect} from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../components/Text';
import {useTranslation} from 'react-i18next';
import useMainMediator from '../hooks/useMainMediator';
import {formatPrice} from '../utils/orderUtils';
import {getWorkDirectionName} from '../utils/workTranslations';
import {useSelector} from 'react-redux';
import {
  PremiumCard,
  CardContent,
  EmptyState,
} from '../components/premium';
import {OrdersListSkeleton} from '../components/SkeletonLoader';
import ActiveDealCard from '../components/mediator/ActiveDealCard';

const logo = require('../images/buildifylogo.png');

// Premium Welcome Header Component
const WelcomeHeader = ({userProfile, notificationsCount, onNotificationsPress, t, insets}) => (
  <View
    style={{
      backgroundColor: '#FFFFFF',
      paddingTop: insets.top + 24,
      paddingBottom: 16,
      paddingHorizontal: 16,
    }}>
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
      <View
        style={{
          flex: 1,
          paddingRight: 16,
          justifyContent: 'center',
        }}>
        <Image
          source={logo}
          style={{
            width: 180,
            height: 60,
            alignSelf: 'flex-start',
          }}
          resizeMode="contain"
        />
      </View>
      <TouchableOpacity
        style={{
          position: 'relative',
          width: 40,
          height: 40,
          backgroundColor: '#EBF5FF',
          borderRadius: 20,
          justifyContent: 'center',
          alignItems: 'center',
        }}
        onPress={onNotificationsPress}>
        <Ionicons name="notifications-outline" size={20} color="#3B82F6" />
        {notificationsCount > 0 && (
          <View
            style={{
              position: 'absolute',
              top: -2,
              right: -2,
              minWidth: 18,
              height: 18,
              backgroundColor: '#EF4444',
              borderRadius: 9,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 4,
            }}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: '#FFFFFF',
                lineHeight: 11,
              }}>
              {notificationsCount > 99 ? '99+' : notificationsCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  </View>
);

export default function MainMediator({navigation}) {
  const insets = useSafeAreaInsets();
  const notificationsCount = useSelector(state => state.notifications.unread_count);
  const {t} = useTranslation();
  
  const {
    refreshing,
    loading,
    errors,
    orders,
    availableOrders,
    activeDeals,
    banners,
    userProfile,
    fetchData,
    handleRefresh,
    navigateToOrder,
    navigateToOrdersList,
    navigateToAvailableOrders,
    navigateToDeals,
    navigateToFinances,
    handleNotificationsPress,
    handleOfferMediationServices,
    handleTakeAvailableOrder,
  } = useMainMediator(navigation);


  // Отладочная информация
  console.log('MainMediator - orders:', orders);
  console.log('MainMediator - availableOrders:', availableOrders);
  console.log('MainMediator - activeDeals:', activeDeals);

  // Управление StatusBar при фокусе экрана (для плавных переходов)
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content');
      StatusBar.setBackgroundColor('#F9FAFB');
    }, []),
  );

  // Обновляем данные при каждой фокусировке экрана
  useFocusEffect(
    useCallback(() => {
      console.log('Экран посредника получил фокус - обновляем данные');
      fetchData();
      return () => {};
    }, [fetchData]),
  );

  // Loading State - Premium loader
  if (loading) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <WelcomeHeader
          userProfile={userProfile}
          notificationsCount={notificationsCount}
          onNotificationsPress={handleNotificationsPress}
          t={t}
          insets={insets}
        />
        <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{marginTop: 16, fontSize: 14, color: '#6B7280'}}>
            {t('Loading main page...')}
          </Text>
        </View>
      </View>
    );
  }

  // Error State
  if (errors && errors.length > 0) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
        <WelcomeHeader
          userProfile={userProfile}
          notificationsCount={notificationsCount}
          onNotificationsPress={handleNotificationsPress}
          t={t}
          insets={insets}
        />
        <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
        <View style={{flex: 1, padding: 16}}>
          <EmptyState
            icon="alert-circle"
            title={t('Error')}
            message={errors[0] || t('Something went wrong')}
            actionText={t('Try again')}
            onActionPress={handleRefresh}
            variant="error"
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <WelcomeHeader
        userProfile={userProfile}
        notificationsCount={notificationsCount}
        onNotificationsPress={handleNotificationsPress}
        t={t}
        insets={insets}
      />
      <View style={{height: 1, backgroundColor: '#E5E7EB'}} />

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}>
        {/* Статистика */}
        <PremiumCard>
          <View style={{paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12}}>
            <Text style={{fontSize: 18, fontWeight: '700', color: '#111827'}}>
              {t('Statistics')}
            </Text>
          </View>
          <CardContent>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
                paddingVertical: 8,
              }}>
              <View style={{alignItems: 'center', flex: 1}}>
                <Text
                  style={{
                    fontSize: 36,
                    fontWeight: '700',
                    color: '#10B981',
                    lineHeight: 40,
                    marginBottom: 8,
                  }}>
                  {activeDeals && Array.isArray(activeDeals)
                    ? activeDeals.length
                    : 0}
                </Text>
                <Text
                  style={{
                    fontSize: 14,
                    color: '#6B7280',
                    textAlign: 'center',
                    lineHeight: 20,
                  }}>
                  {t('Active Projects')}
                </Text>
              </View>
              <View
                style={{
                  width: 1,
                  backgroundColor: '#E5E7EB',
                  marginHorizontal: 16,
                }}
              />
              <View style={{alignItems: 'center', flex: 1}}>
                <Text
                  style={{
                    fontSize: 36,
                    fontWeight: '700',
                    color: '#3B82F6',
                    lineHeight: 40,
                    marginBottom: 8,
                  }}>
                  {availableOrders && Array.isArray(availableOrders)
                    ? availableOrders.length
                    : 0}
                </Text>
                <Text
                  style={{
                    fontSize: 14,
                    color: '#6B7280',
                    textAlign: 'center',
                    lineHeight: 20,
                  }}>
                  {t('Available Orders')}
                </Text>
              </View>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Активные проекты */}
        <PremiumCard>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 12,
            }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: '#111827',
                flex: 1,
              }}>
              {t('Active Projects')}
            </Text>
            <TouchableOpacity onPress={navigateToDeals}>
              <Text
                style={{
                  fontSize: 14,
                  color: '#3B82F6',
                  fontWeight: '600',
                  textDecorationLine: 'underline',
                }}>
                {t('View all')}
              </Text>
            </TouchableOpacity>
          </View>

          <CardContent>
            {activeDeals?.length > 0 ? (
              <View style={{gap: 12}}>
                {activeDeals.slice(0, 3).map((deal, index) => (
                  <ActiveDealCard
                    key={deal.id || index}
                    deal={deal}
                    onPress={navigateToOrder}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon="briefcase-outline"
                title={t('No Active Projects')}
                message={t('Your active mediation projects will appear here')}
              />
            )}
          </CardContent>
        </PremiumCard>

        {/* Доступные заказы */}
        <PremiumCard>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 12,
            }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: '#111827',
                flex: 1,
              }}>
              {t('Available Orders')} ({availableOrders?.length || 0})
            </Text>
            <TouchableOpacity onPress={navigateToAvailableOrders}>
              <Text
                style={{
                  fontSize: 14,
                  color: '#3B82F6',
                  fontWeight: '600',
                  textDecorationLine: 'underline',
                }}>
                {t('View all')}
              </Text>
            </TouchableOpacity>
          </View>

          <CardContent>
            {availableOrders?.length > 0 ? (
              <View style={{gap: 12}}>
                {availableOrders.slice(0, 3).map((order, index) => {
                  // Получаем название категории
      const directionMapping = {
        5: 'repair_and_construction',
        6: 'handyman_services',
        7: 'air_conditioning',
        8: 'painting_and_finishing',
        9: 'electrical',
        10: 'plumbing',
        11: 'cleaning',
        12: 'custom_furniture',
        13: 'interior_design',
        14: 'landscape_design',
        15: 'roofing_and_facade',
        16: 'building_construction',
      };
                  const workDirectionId = order.work_direction;
                  const categoryKey = directionMapping[workDirectionId] || workDirectionId;
                  const categoryName = categoryKey ? getWorkDirectionName(categoryKey) : t('Category not specified');

                  // Форматируем дату и время создания
                  const formatDateTime = (dateString) => {
                    if (!dateString) return '';
                    try {
                      const date = new Date(dateString);
                      if (isNaN(date.getTime())) return dateString;
                      
                      const day = String(date.getDate()).padStart(2, '0');
                      const month = String(date.getMonth() + 1).padStart(2, '0');
                      const year = date.getFullYear();
                      const hours = String(date.getHours()).padStart(2, '0');
                      const minutes = String(date.getMinutes()).padStart(2, '0');
                      
                      return `${day}.${month}.${year} ${hours}:${minutes}`;
                    } catch {
                      return dateString;
                    }
                  };

                  return (
                    <TouchableOpacity
                      key={order.id || index}
                      style={{
                        backgroundColor: '#EFF6FF', // Светло-синий фон
                        borderRadius: 12,
                        padding: 16,
                        borderWidth: 1,
                        borderColor: '#DBEAFE', // Синяя граница
                        shadowColor: '#000',
                        shadowOffset: {width: 0, height: 1},
                        shadowOpacity: 0.05,
                        shadowRadius: 2,
                        elevation: 1,
                      }}
                      onPress={() => handleTakeAvailableOrder(order)}>
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: '700',
                          color: '#111827',
                          marginBottom: 8,
                          lineHeight: 22,
                        }}>
                        {order.title || `${t('Order')} #${order.id}`}
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: '#6B7280',
                          marginBottom: 6,
                          lineHeight: 20,
                        }}>
                        {categoryName}
                      </Text>
                      
                      {/* Дата и время создания */}
                      {order.created_at && (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            marginBottom: 8,
                          }}>
                          <Ionicons name="time-outline" size={16} color="#6B7280" />
                          <Text
                            style={{
                              fontSize: 13,
                              color: '#6B7280',
                              lineHeight: 18,
                            }}>
                            {formatDateTime(order.created_at)}
                          </Text>
                        </View>
                      )}
                      
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}>
                        <Ionicons name="cash-outline" size={16} color="#3B82F6" />
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: '600',
                            color: '#3B82F6', // Синий цвет
                            lineHeight: 20,
                          }}>
                          {t('Budget')}: {formatPrice(order.max_amount || 0)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <EmptyState
                icon="document-text-outline"
                title={t('No Available Orders')}
                message={t('No available orders at the moment')}
              />
            )}
          </CardContent>
        </PremiumCard>

        {/* Кнопка Finances */}
        <TouchableOpacity
          style={{
            position: 'relative',
            borderRadius: 12,
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 4,
          }}
          onPress={navigateToFinances}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              paddingVertical: 16,
              paddingHorizontal: 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}>
            <Ionicons name="wallet-outline" size={22} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#FFFFFF',
                lineHeight: 22,
              }}>
              {t('Finances')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Кнопка View All Executors */}
        <TouchableOpacity
          style={{
            position: 'relative',
            borderRadius: 12,
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 4,
          }}
          onPress={() => navigation.navigate('Executors')}>
          <LinearGradient
            colors={['#10B981', '#059669']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              paddingVertical: 16,
              paddingHorizontal: 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}>
            <Ionicons name="people-outline" size={22} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#FFFFFF',
                lineHeight: 22,
              }}>
              {t('View All Executors')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

