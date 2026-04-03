import {useState, useEffect, useCallback} from 'react';
import {useSelector, useDispatch} from 'react-redux';
import {notifyError, notifyInfo} from '../services/notify';
import {useTranslation} from 'react-i18next';
import {useFocusEffect} from '@react-navigation/native';
import {api, retryApiCall} from '../services';
import {performLogout} from '../utils/logoutHelper';
import {setUnreadCount} from '../redux/reducers/notifications';

export default function useWorkerProfile(navigation, executorId = null) {
  const {t} = useTranslation();
  const auth = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const [notificationCount, setNotificationCount] = useState(9);
  const [externalUserData, setExternalUserData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  // Если передан executorId, загружаем данные внешнего пользователя
  useEffect(() => {
    const isValidExecutorId = executorId && 
                              executorId !== null && 
                              executorId !== undefined && 
                              executorId !== '' &&
                              !isNaN(Number(executorId)) &&
                              Number(executorId) > 0;
    
    console.log('useWorkerProfile: executorId validation:', {
      executorId,
      isValid: isValidExecutorId,
    });
    
    if (isValidExecutorId) {
      loadExternalUserData();
    }
  }, [executorId]);

  const loadExternalUserData = async () => {
    // Дополнительная проверка перед API вызовом
    const isValidExecutorId = executorId && 
                              executorId !== null && 
                              executorId !== undefined && 
                              executorId !== '' &&
                              !isNaN(Number(executorId)) &&
                              Number(executorId) > 0;
    
    if (!isValidExecutorId) {
      console.warn('loadExternalUserData: executorId is invalid:', executorId);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Loading external user data for executorId:', executorId);
      const response = await retryApiCall(() =>
        api.executors.executorsDetail(executorId),
      );
      if (response.success) {
        setExternalUserData(response.result);
        console.log('External user data loaded successfully');
      } else {
        console.warn('Failed to load external user data:', response);
      }
    } catch (error) {
      console.error('Error loading external user data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Используем данные внешнего пользователя или текущего
  const userData = executorId ? externalUserData : auth?.userData;
  const isOwnProfile = !executorId; // Собственный профиль если executorId не передан

  // ✅ Определяем тип пользователя: type === 0 - исполнитель, type === 1 - заказчик
  const isPerformer = userData?.type === 0;

  // ✅ Получаем реальные данные рейтинга только для исполнителей (type === 0)
  const rating = isPerformer ? userData?.average_rating || 0 : 0;
  const reviewsCount = isPerformer ? userData?.reviews_count || 0 : 0;

  // Навигация к экранам
  const navigateToScreen = (screenName, params = {}) => {
    console.log('Navigating to:', screenName, 'with params:', params);
    try {
      navigation.navigate(screenName, params);
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  // Функция открытия диалога выхода
  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  // Функция подтверждения выхода
  const confirmLogout = async () => {
    setShowLogoutDialog(false);
    try {
      // Отправляем запрос на сервер для выхода
      await retryApiCall(() => api.logout.apiLogout());
    } catch (error) {
      console.error('Logout API error:', error);
      // Даже если API запрос не удался, всё равно разлогиниваем локально
    } finally {
      // Выполняем выход с правильной навигацией
      await performLogout(dispatch);
    }
  };

  // Функция отмены выхода
  const cancelLogout = () => {
    setShowLogoutDialog(false);
  };

  // Действия для пунктов меню
  const menuActions = {
    subscription: () => navigateToScreen('Subscription'),
    balance: () => navigateToScreen('Wallet'),
    portfolio: () => {
      // Навигация к экрану портфолио исполнителя (собственного)
      navigateToScreen('Portfolio', {executorId: userData?.id});
    },
    referrals: () => navigateToScreen('Referrals'),
    personalData: () => navigateToScreen('PersonalData'),
    ratingReviews: () => {
      // Навигация к экрану рейтинга и отзывов с передачей типа пользователя
      navigateToScreen('RatingAndReviews', {
        userId: userData?.id,
        userType: userData?.type,
      });
    },
    password: () => navigateToScreen('ChangePasswordByEmail'),
    support: () => navigateToScreen('Support'),
    notifications: () => navigateToScreen('Notifications'),
    faq: () => navigateToScreen('FAQ'),
    language: () => navigateToScreen('Language'),
    about: () => navigateToScreen('AboutApp'),
    logout: handleLogout,
  };

  // Для чужих профилей показываем только портфолио и отзывы
  const menuItems = isOwnProfile
    ? [
        // ✅ Показываем "Subscription" и "Balance" только для исполнителей (type === 0)
        ...(isPerformer
          ? [
              {
                title: t('Subscription'),
                badge: 'VIP',
                onPress: menuActions.subscription,
              },
              {
                title: t('Balance'),
                onPress: menuActions.balance,
              },
            ]
          : []),
        // ✅ Показываем "Portfolio" только для исполнителей (type === 0)
        ...(isPerformer
          ? [
              {
                title: t('Portfolio'),
                onPress: menuActions.portfolio,
              },
            ]
          : []),
        // ✅ Показываем "Referral Program" для всех пользователей
        {
          title: t('Referral Program'),
          onPress: menuActions.referrals,
        },
        // ✅ Показываем "Rating and reviews" для всех пользователей
        {
          title: t('Rating and reviews'),
          onPress: menuActions.ratingReviews,
        },
        {
          title: t('Password'),
          onPress: menuActions.password,
        },
        {
          title: t('Technical support'),
          onPress: menuActions.support,
        },
        {
          title: t('Notifications'),
          onPress: menuActions.notifications,
        },
        {
          title: t('FAQ'),
          onPress: menuActions.faq,
        },
        {
          title: t('Language'),
          onPress: menuActions.language,
        },
        // 🧪 DEV: Кнопка сброса онбординга (только для исполнителей)
        ...(isPerformer
          ? [
              {
                title: '🧪 DEV: Reset to New User',
                onPress: async () => {
                  try {
                    const {resetFirstResponseStatus} = require('../utils/onboardingProgress');
                    const unifiedApi = require('../services/unified-api').default;
                    const {api} = require('../services');
                    const {notifySuccess, notifyError} = require('../services/notify');
                    
                    console.log('🧪 DEV: Starting FULL reset to new user state...');
                    
                    // 1. Сбрасываем статус первого отклика (AsyncStorage)
                    await resetFirstResponseStatus();
                    console.log('✅ Step 1: First response flag reset');
                    
                    // 2. Вызываем бэкенд эндпоинт для полного сброса
                    const response = await api.user.resetToNewUser();
                    
                    if (response.success) {
                      console.log('✅ Step 2-6: Backend reset complete:', response.message);
                      
                      notifySuccess(
                        'DEV: Reset Complete', 
                        'User reset to new state. App will reload in 2 sec.'
                      );
                      
                      // Перезагружаем приложение через 2 сек
                      setTimeout(() => {
                        navigation.reset({
                          index: 0,
                          routes: [{name: 'Loading'}],
                        });
                      }, 2000);
                    } else {
                      throw new Error(response.message || 'Backend reset failed');
                    }
                    
                  } catch (error) {
                    console.error('❌ DEV: Reset error:', error);
                    const {notifyError} = require('../services/notify');
                    notifyError('DEV: Error', error.message || 'Reset failed');
                  }
                },
              },
            ]
          : []),
        {
          title: t('About app'),
          onPress: menuActions.about,
        },
        {
          title: t('Log out'),
          onPress: menuActions.logout,
        },
      ]
    : [
        // Для чужих профилей исполнителей показываем только портфолио и отзывы
        {
          title: t('Portfolio'),
          onPress: menuActions.portfolio,
        },
        {
          title: t('Rating and reviews'),
          onPress: menuActions.ratingReviews,
        },
      ];

  // Обновляем счетчик уведомлений при монтировании
  useEffect(() => {
    const updateNotificationsCount = async () => {
      // Проверяем авторизацию перед запросом
      if (!auth.logged || !auth.token) {
        console.log('useWorkerProfile mount: User not authenticated, skipping notifications count update');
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
              : response.result?.count || response.count || 0;
          
          dispatch(setUnreadCount(count));
          console.log('useWorkerProfile mount: Notifications count updated:', count);
        }
      } catch (error) {
        console.error('useWorkerProfile mount: Error updating notifications count:', error);
      }
    };
    
    updateNotificationsCount();
  }, [dispatch, auth.logged, auth.token]);

  // Обновляем данные при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      console.log('WorkerProfile screen focused - updating notifications count');
      const updateNotificationsCount = async () => {
        // Проверяем авторизацию перед запросом
        if (!auth.logged || !auth.token) {
          console.log('useWorkerProfile focus: User not authenticated, skipping notifications count update');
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
                : response.result?.count || response.count || 0;
            
            dispatch(setUnreadCount(count));
            console.log('useWorkerProfile focus: Notifications count updated:', count);
          }
        } catch (error) {
          console.error('useWorkerProfile focus: Error updating notifications count:', error);
        }
      };
      
      updateNotificationsCount();
    }, [auth.logged, auth.token, dispatch])
  );

  return {
    userData,
    notificationCount,
    rating,
    reviewsCount,
    isPerformer,
    isOwnProfile,
    loading,
    menuItems,
    navigateToScreen,
    setNotificationCount,
    // Premium Dialog states
    showLogoutDialog,
    confirmLogout,
    cancelLogout,
  };
}
