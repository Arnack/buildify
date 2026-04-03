import React from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Carousel from '../components/Carousel';
import MyOrderCardPremium from '../components/MyOrderCard_Premium';
import VerificationWarning from '../components/VerificationWarning';
import UnifiedInfoCard from '../components/UnifiedInfoCard';
import styles from '../styles';
import Text from '../components/Text';
import {useTranslation} from 'react-i18next';
import useMainWorker from '../hooks/useMainWorker';
import useVerification from '../hooks/useVerification';
import {LoadingComponent} from './Loading';
import {OrdersListSkeleton} from '../components/SkeletonLoader';
import dataCache from '../services/dataCache';
import {useSelector, useDispatch} from 'react-redux';
import {api, retryApiCall} from '../services/index';
import {setUnreadCount} from '../redux/reducers/notifications';
import {EmptyState} from '../components/premium';

const MainWorker = ({navigation}) => {
  const notificationsCount = useSelector(state => state.notifications.unread_count);
  const auth = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  
  const {
    orders,
    banners,
    tariff,
    currentSubscription,
    days_until_expiration,
    remaining_orders,
    remaining_contacts,
    wallet,
    userProfile,
    loading,
    error,
    fetchData,
    refreshNotificationsCount,
    handleSubscriptionPress,
    handleWalletPress,
    handlePersonalDataPress,
    handleOrderPress,
    handleNotificationsPress,
  } = useMainWorker(navigation);

  const {needsVerification, canAccessOrders, getVerificationMessage} =
    useVerification();

  const {t} = useTranslation();

  // Используем тот же источник данных, что и в Personal Data
  const userData = useSelector(state => state.auth.userData);

  // ✅ ИСПРАВЛЕНО: Добавляем отдельное обновление счетчика уведомлений при фокусе экрана
  React.useEffect(() => {
    const updateNotificationsCount = async () => {
      try {
        console.log('MainWorker: Updating notifications count on focus');
        const response = await retryApiCall(() => api.notification.getCountNotifications());
        if (response.success) {
          const count = response.result?.count || response.count || 0;
          console.log('MainWorker useEffect: Setting count to', count, 'from response:', JSON.stringify(response));
          dispatch(setUnreadCount(count));
          console.log('MainWorker: Notifications count updated:', count);
        }
      } catch (error) {
        console.error('MainWorker: Error updating notifications count:', error);
      }
    };

    // Обновляем счетчик уведомлений при монтировании компонента
    updateNotificationsCount();
  }, [dispatch]);


  // Обновляем данные при каждой фокусировке экрана
  // ОПТИМИЗАЦИЯ: Быстрое обновление с кешированием
  useFocusEffect(
    React.useCallback(() => {
      console.log('Экран исполнителя получил фокус');

      const userId = userData?.id;
      if (userId) {
        // Проверяем кеш для мгновенного отображения
        const lastUpdate =
          dataCache.cache.get(dataCache.KEYS.ORDERS_LIST(userId, 'executor'))
            ?.timestamp || 0;
        const shouldUpdate = Date.now() - lastUpdate > 30000; // 30 секунд

        if (shouldUpdate) {
          // Обновляем в фоне
          setTimeout(() => fetchData(), 100);
        }
      }

      // ✅ ИСПРАВЛЕНО: Всегда обновляем счетчик уведомлений при фокусе
      refreshNotificationsCount();

      return () => {};
    }, [fetchData, refreshNotificationsCount, userData?.id, auth.logged, auth.token]),
  );

  const verificationMessage = getVerificationMessage();

  // Компонент хедера с приветствием - Premium
  const WelcomeHeader = () => (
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
        <Text
          style={{
            fontSize: 22,
            fontWeight: '700',
            color: '#111827',
            lineHeight: 28,
          }}>
          {t('Hello')}, {userData?.name || t('User')}!
        </Text>
        <View style={{position: 'relative'}}>
          <TouchableOpacity
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#EBF5FF',
              justifyContent: 'center',
              alignItems: 'center',
            }}
            onPress={handleNotificationsPress}>
            <Ionicons name="notifications" size={20} color="#3B82F6" />
          </TouchableOpacity>
          {notificationsCount > 0 && (
            <View
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                backgroundColor: '#EF4444',
                borderRadius: 10,
                minWidth: 20,
                height: 20,
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 4,
              }}>
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: '600',
                }}>
                {notificationsCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );

  // ОПТИМИЗАЦИЯ: Skeleton вместо спиннера если нет данных
  if (loading && (!orders || orders.length === 0)) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <WelcomeHeader />
        <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
        <View style={{padding: 16}}>
          <OrdersListSkeleton count={3} />
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <WelcomeHeader />
        <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
        <View style={{flex: 1, justifyContent: 'center', padding: 16}}>
          <EmptyState
            icon="alert-circle"
            iconColor="#EF4444"
            title={t('Error loading data')}
            message={error}
            actionText={t('Retry')}
            actionIcon="refresh"
            onActionPress={fetchData}
          />
        </View>
      </View>
    );
  }

  // Рендер карточки доступного заказа
  const renderOrderCard = (order, index) => {
    // Проверяем наличие необходимых полей в заказе
    if (!order || !order.id) return null;

    return (
      <MyOrderCardPremium
        key={order.id}
        order={order}
        onPress={() => handleOrderPress(order.id)}
        index={index}
        hideResponsesCount={true} // Исполнитель не видит количество откликов других
      />
    );
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <WelcomeHeader />
      <View style={{height: 1, backgroundColor: '#E5E7EB'}} />

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{padding: 16, paddingBottom: 120, gap: 12}}
        showsVerticalScrollIndicator={false}>
        {banners && banners.length > 0 ? (
          <View style={{marginBottom: 24}}>
            <Carousel banners={banners} />
          </View>
        ) : null}

        {/* Unified Info Card - combines profile, balance and subscription */}
        <UnifiedInfoCard
          userProfile={userData}
          wallet={wallet}
          tariff={tariff}
          currentSubscription={currentSubscription}
          days_until_expiration={days_until_expiration}
          remaining_orders={remaining_orders}
          remaining_contacts={remaining_contacts}
          onProfilePress={handlePersonalDataPress}
          onWalletPress={handleWalletPress}
          onSubscriptionPress={handleSubscriptionPress}
          userType={0} // 0 - исполнитель
        />

        {/* Verification Warning */}
        {needsVerification && verificationMessage && (
          <VerificationWarning
            title={verificationMessage.title}
            message={verificationMessage.message}
            type={verificationMessage.type}
            actionText={t('Go to profile')}
            onActionPress={() => navigation.navigate('PersonalData')}
            style={{margin: 0, marginBottom: 24}}
          />
        )}

        {/* Orders Section */}
        <Text
          style={{
            fontSize: 20,
            fontWeight: '700',
            color: '#111827',
            marginBottom: 4,
          }}>
          {t('Available orders')} ({canAccessOrders ? orders.length : 0})
        </Text>

        {canAccessOrders ? (
          orders.length > 0 ? (
            orders.map((order, index) => renderOrderCard(order, index))
          ) : (
            <EmptyState
              icon="briefcase-outline"
              title={t('No available orders in your categories')}
              message={t('New orders will appear here')}
            />
          )
        ) : (
          <EmptyState
            icon="lock-closed"
            iconColor="#F59E0B"
            title={t('Verification required')}
            message={t('Complete verification to access orders')}
            actionText={t('Go to profile')}
            actionIcon="person"
            onActionPress={() => navigation.navigate('PersonalData')}
          />
        )}
      </ScrollView>
    </View>
  );
};

export default MainWorker;
