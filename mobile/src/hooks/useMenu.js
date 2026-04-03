import {useState, useEffect, useCallback} from 'react';
import {useSelector, useDispatch} from 'react-redux';
import {useProfile} from './useProfile';
import {api, retryApiCall, subscriptionsService} from '../services/index';
import unifiedApi from '../services/unified-api';
import i18n from 'i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Alert} from 'react-native';
import {notifyError, notifyInfo, notifySuccess} from '../services/notify';
import {useFocusEffect} from '@react-navigation/native';
import {setUnreadCount} from '../redux/reducers/notifications';
import {resetFirstResponseStatus} from '../utils/onboardingProgress';

export const useMenu = navigation => {
  const dispatch = useDispatch();
  const {
    refreshing,
    errors,
    userData,
    handleRefresh,
    handleDeleteAccount,
    handleLogout,
    isFirstLoad,
  } = useProfile();

  const [haveNotifications, setHaveNotifications] = useState(false);
  const [notificationsCount, setNotificationsCount] = useState(0);
  const [showLogout, setShowLogout] = useState(false);

  // Получаем информацию о подписке из Redux
  const subscriptionData = useSelector(state => state.subscriptions);

  const fetchNotificationsCount = useCallback(async () => {
    // Проверяем авторизацию перед запросом
    if (!auth.logged) {
      console.log('useMenu: User not authenticated, skipping notifications count update');
      return;
    }

    try {
      const response = await retryApiCall(() =>
        api.notification.getCountNotifications(),
      );
      if (response.success) {
        const count =
          typeof response.result === 'number'
            ? response.result
            : response.result?.count || 0;
        const finalCount = typeof count === 'number' ? count : 0;
        setNotificationsCount(finalCount);
        setHaveNotifications(finalCount > 0);
        // Обновляем Redux store
        dispatch(setUnreadCount(finalCount));
      }
    } catch (error) {
      console.error('Failed to fetch notifications count:', error);
    }
  }, [dispatch, auth.logged]);

  useEffect(() => {
    fetchNotificationsCount();
    // Принудительно загружаем данные подписки при инициализации меню
    if (userData?.id) {
      console.log('useMenu - initial subscription data load');
      subscriptionsService.getCurrentSubscription().catch(error => {
        console.error('useMenu - error loading subscription data:', error);
      });
    }
  }, [fetchNotificationsCount, userData?.id]);

  // Обновляем количество уведомлений при возвращении на экран
  useFocusEffect(
    useCallback(() => {
      fetchNotificationsCount();
      // Также обновляем данные о подписке
      if (userData?.id) {
        console.log('useMenu - refreshing subscription data on focus');
        subscriptionsService.getCurrentSubscription().catch(error => {
          console.error('useMenu - error refreshing subscription data:', error);
        });
      }
    }, [fetchNotificationsCount, userData?.id]),
  );

  // 🧪 DEV: Функция для полного сброса онбординга исполнителя
  const resetExecutorOnboarding = async () => {
    try {
      console.log('🧪 DEV: Starting FULL executor reset (including leads counter)...');
      
      // 1. Сбрасываем статус первого отклика (AsyncStorage)
      await resetFirstResponseStatus();
      console.log('✅ Step 1: First response status reset');
      
      // 2. Вызываем бэкенд для полного сброса (включая счетчик лидов)
      // Это удалит отклики, портфолио, лицензию, сбросит счетчики лидов и подписку
      const resetResponse = await unifiedApi.user.resetToNewUser();
      
      if (resetResponse.success) {
        console.log('✅ Step 2-6: Backend full reset complete:', resetResponse.message);
        
        notifySuccess(
          'DEV: Full Reset Complete',
          'User reset to new state (leads counter = 0). App will reload.',
        );
        
        // 3. Перезагружаем приложение через навигацию
        setTimeout(() => {
          navigation.reset({
            index: 0,
            routes: [{name: 'Loading'}],
          });
        }, 2000);
      } else {
        throw new Error(resetResponse.message || 'Backend reset failed');
      }
      
    } catch (error) {
      console.error('❌ DEV: Error resetting executor:', error);
      notifyError('DEV: Error', error.message || 'Failed to reset executor');
    }
  };

  // Функция для сброса онбординга (для тестирования)
  const resetOnboarding = async () => {
    try {
      const userId = userData?.id;
      if (userId) {
        const onboardingKey = `onboarding_completed_${userId}`;
        await AsyncStorage.removeItem(onboardingKey);
        notifySuccess(t('Success'), t('Restart the app to view onboarding'));
      }
    } catch (error) {
      console.error('Ошибка при сбросе онбординга:', error);
      notifyError(t('Error'), t('Failed to reset onboarding'));
    }
  };

  const navigateToProfile = () => {
    navigation.navigate('PersonalData');
  };

  const navigateToNotifications = () => {
    navigation.navigate('Notifications');
  };

  // Переопределяем handleRefresh чтобы обновлять и уведомления
  const handleRefreshWithNotifications = useCallback(async () => {
    await handleRefresh();
    await fetchNotificationsCount();
  }, [handleRefresh, fetchNotificationsCount]);

  const navigateToSupport = () => {
    navigation.push('WebPage', {url: 'https://jivo.chat/Gok2Q2BoZ8'});
  };

  const navigateToSubscription = () => {
    navigation.navigate('Subscription');
  };

  const navigateToLanguage = () => {
    navigation.navigate('Language');
  };

  const navigateToPortfolio = () => {
    navigation.navigate('Portfolio', {executorId: userData?.id});
  };

  const navigateToReferrals = () => {
    navigation.navigate('Referrals');
  };

  const openLogoutModal = () => {
    setShowLogout(true);
  };

  const closeLogoutModal = () => {
    setShowLogout(false);
  };

  // Создаем функцию для получения текста индикатора подписки
  const getSubscriptionIndicator = () => {
    console.log('useMenu - subscriptionData:', subscriptionData);

    if (!subscriptionData?.tariff) {
      console.log('useMenu - no tariff found');
      return null;
    }

    const daysLeft = subscriptionData.days_until_expiration;
    console.log('useMenu - daysLeft:', daysLeft);

    if (daysLeft === null) {
      // Бесплатная подписка
      console.log('useMenu - free subscription (daysLeft is null)');
      return null;
    }

    if (daysLeft <= 0) {
      console.log('useMenu - subscription expired');
      return 'EXPIRED';
    }

    if (daysLeft <= 3) {
      console.log('useMenu - subscription expires soon:', daysLeft);
      return daysLeft.toString();
    }

    console.log('useMenu - subscription is active, more than 3 days left');
    return null;
  };

  return {
    refreshing,
    errors,
    userData,
    handleRefresh: handleRefreshWithNotifications,
    isFirstLoad,
    haveNotifications,
    notificationsCount,
    showLogout,
    resetOnboarding,
    resetExecutorOnboarding, // 🧪 DEV function
    navigateToProfile,
    navigateToNotifications,
    navigateToSupport,
    navigateToSubscription,
    navigateToLanguage,
    navigateToPortfolio,
    navigateToReferrals,
    openLogoutModal,
    closeLogoutModal,
    fetchNotificationsCount,
    subscriptionIndicator: getSubscriptionIndicator(),
    subscriptionData,
  };
};

export default useMenu;
