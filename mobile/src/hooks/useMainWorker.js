import {useState, useEffect, useCallback, useRef} from 'react';
import {
  api,
  retryApiCall,
  subscriptionsService,
  setApiToken,
} from '../services/index';
import walletService from '../services/walletService';
import {useTranslation} from 'react-i18next';
import {useSelector, useDispatch} from 'react-redux';
import {useFocusEffect} from '@react-navigation/native';
import {setUnreadCount} from '../redux/reducers/notifications';
import {notifySuccess, notifyError} from '../services/notify';
import useOrderViewTracker from './useOrderViewTracker';
import React from 'react';

const MAX_RETRY_COUNT = 3; // Максимальное количество повторных попыток
const RETRY_DELAY = 15000; // Интервал между повторными запросами (15 секунд)

const useMainWorker = navigation => {
  const [orders, setOrders] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isNetworkAvailable, setIsNetworkAvailable] = useState(true);
  const [wallet, setWallet] = useState({balance: 0, currency: 'aed'});
  const [userProfile, setUserProfile] = useState(null);
  const {t} = useTranslation();
  const dispatch = useDispatch();
  const auth = useSelector(state => state.auth);
  
  // Хук для отслеживания просмотра заказов
  const {markOrderAsViewedOnTap} = useOrderViewTracker();

  // Получаем подписку и тариф из Redux
  const {
    tariff,
    current: currentSubscription,
    days_until_expiration,
    remaining_orders,
    remaining_contacts,
  } = useSelector(state => state.subscriptions);

  // Подписываемся на флаг обновления userData из WebSocket
  const websocketState = useSelector(state => state.websocket);
  const shouldRefreshUserData = websocketState?.shouldRefreshUserData || false;

  // Счетчик повторных попыток
  const retryCountRef = useRef(0);
  // Таймер повторного запроса
  const retryTimerRef = useRef(null);
  // Флаг для предотвращения параллельных запросов
  const isLoadingRef = useRef(false);
  // Последние успешно загруженные данные для восстановления при ошибках
  const lastSuccessfulDataRef = useRef({
    orders: [],
    banners: [],
  });

  const fetchData = useCallback(
    async (isRetry = false) => {
      // Проверяем авторизацию перед загрузкой данных
      if (!auth.logged) {
        console.log('useMainWorker: User not logged in, skipping data load');
        setLoading(false);
        setOrders([]);
        setBanners([]);
        setError(null);
        isLoadingRef.current = false;
        return;
      }

      // Предотвращаем параллельные запросы
      if (isLoadingRef.current) {
        console.log('Запрос уже выполняется, пропускаем');
        return;
      }

      isLoadingRef.current = true;
      setLoading(true);

      if (!isRetry) {
        setError(null);
      }

      try {
        console.log(
          `Fetching worker orders & banners... (попытка ${
            retryCountRef.current + 1
          }/${MAX_RETRY_COUNT + 1})`,
        );

        // ✅ ИСПРАВЛЕНО: Используем Promise.allSettled для независимого обновления счетчика уведомлений
        const [
          ordersResponse,
          bannersResponse,
          subscriptionResponse,
          walletInfo,
          userResponse,
          notificationsCountResponse,
        ] = await Promise.allSettled([
          retryApiCall(() => api.orders.ordersList()),
          retryApiCall(() => api.banners.bannersList()),
          retryApiCall(() => subscriptionsService.getCurrentSubscription()),
          retryApiCall(() => walletService.getWallet()),
          retryApiCall(() => api.user.apiUserMe()),
          retryApiCall(() => api.notification.getCountNotifications()),
        ]).then(results => results.map(result => result.status === 'fulfilled' ? result.value : { success: false, error: result.reason }));

        console.log('Orders response:', JSON.stringify(ordersResponse));
        console.log('Banners response:', JSON.stringify(bannersResponse));
        console.log('Subscription response:', subscriptionResponse);
        console.log('Notifications count response:', JSON.stringify(notificationsCountResponse));

        // ✅ ИСПРАВЛЕНО: Обновляем счетчик уведомлений независимо от успешности других запросов
        if (notificationsCountResponse?.success) {
          // API может вернуть result как число или как объект с полем count
          const count =
            typeof notificationsCountResponse.result === 'number'
              ? notificationsCountResponse.result
              : notificationsCountResponse.result?.count ||
                notificationsCountResponse.count ||
                0;
          console.log('useMainWorker: Parsed count:', count, 'from response:', JSON.stringify(notificationsCountResponse));
          dispatch(setUnreadCount(count));
          console.log('Notifications count updated for worker:', count);
        } else {
          // Если запрос счетчика уведомлений не удался, не сбрасываем счетчик
          console.warn('Failed to fetch notifications count:', notificationsCountResponse);
        }

        // При успешном ответе сохраняем данные
        if (ordersResponse.success && bannersResponse.success) {
          const ordersData = ordersResponse.result || ordersResponse.data || [];
          // Сортируем заказы от новых к старым по дате создания
          const newOrders = ordersData.sort((a, b) => {
            const dateA = new Date(a.created_at || 0);
            const dateB = new Date(b.created_at || 0);
            return dateB.getTime() - dateA.getTime(); // Убывающий порядок (новые первые)
          });
          const newBanners =
            bannersResponse.result || bannersResponse.data || [];

          // Сохраняем полученные данные
          setOrders(newOrders);
          setBanners(newBanners);
          setWallet(walletInfo);

          // Сохраняем профиль пользователя
          if (userResponse?.success) {
            const userData = userResponse.result || userResponse.data;
            setUserProfile(userData);

            // Также обновляем Redux для синхронизации данных
            dispatch({
              type: 'SET_USERDATA',
              payload: userData,
            });
          }

          // Сохраняем успешно полученные данные для возможного восстановления при ошибках
          lastSuccessfulDataRef.current.orders = newOrders;
          lastSuccessfulDataRef.current.banners = newBanners;

          // Сбрасываем счетчик повторных попыток при успехе
          retryCountRef.current = 0;
          setError(null);
          console.log('API response completely successful');
        } else {
          // При ошибке в одном из запросов
          const errorMessage =
            ordersResponse.message ||
            bannersResponse.message ||
            t('Failed to load data');
          console.warn('API response unsuccessful:', {
            message: errorMessage,
            ordersResponse,
            bannersResponse,
          });

          // Увеличиваем счетчик повторных попыток
          retryCountRef.current += 1;

          // Восстанавливаем последние успешные данные если текущие пустые
          if (
            orders.length === 0 &&
            lastSuccessfulDataRef.current.orders.length > 0
          ) {
            setOrders(lastSuccessfulDataRef.current.orders);
          }

          if (
            banners.length === 0 &&
            lastSuccessfulDataRef.current.banners.length > 0
          ) {
            setBanners(lastSuccessfulDataRef.current.banners);
          }

          // Устанавливаем ошибку только если это не автоматический повтор
          if (!isRetry) {
            setError(errorMessage);
          }
        }
      } catch (err) {
        console.error('Error in useMainWorker:', err, err.stack);

        // Проверяем статус ошибки - если 401/403, то разлогиниваем и перекидываем на онбординг
        // 400 с "Unauthenticated" теперь обрабатывается глобально в axios интерцепторе
        const status = err.response?.status || err.status;
        if (status === 401 || status === 403) {
          console.log(
            'Ошибка авторизации (401/403) - разлогиниваем пользователя и перекидываем на онбординг',
          );
          setApiToken(null);
          dispatch({type: 'LOG_OUT'});
          navigation.replace('Loading');
          return;
        }

        // В случае ошибки сохраняем текст в state.error, но state.orders и т.д.
        // останутся предыдущими значениями или будут восстановлены из кэша
        if (!isRetry) {
          setError(t('An error occurred while loading data'));
        }

        // Увеличиваем счетчик повторных попыток
        retryCountRef.current += 1;

        // Восстанавливаем последние успешные данные для обеспечения стабильности UI
        // но только если данные были пустыми
        if (
          orders.length === 0 &&
          lastSuccessfulDataRef.current.orders.length > 0
        ) {
          setOrders(lastSuccessfulDataRef.current.orders);
        }

        if (
          banners.length === 0 &&
          lastSuccessfulDataRef.current.banners.length > 0
        ) {
          setBanners(lastSuccessfulDataRef.current.banners);
        }
      } finally {
        setLoading(false);
        isLoadingRef.current = false;
      }
    },
    [t, auth.logged], // ✅ ИСПРАВЛЕНО: Убрали orders.length и banners.length из зависимостей
  );

  // Запускаем начальную загрузку данных
  useEffect(() => {
    fetchData();


    // Очищаем таймер при размонтировании компонента
    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [fetchData, dispatch]);


  // ✅ Обновление данных при каждом получении фокуса экраном
  useFocusEffect(
    React.useCallback(() => {
      console.log('Главный экран исполнителя получил фокус - обновляем данные');
      
      // Обновляем данные при фокусе
      refreshData();
      // Также обновляем счетчик уведомлений отдельно для надежности
      refreshNotificationsCount();
    }, [refreshData, refreshNotificationsCount]),
  );

  // Устанавливаем интервал для повторного запроса в случае ошибки
  useEffect(() => {
    // Очищаем предыдущий таймер, если он существует
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    // Если есть ошибка И количество попыток не превышено И сеть доступна, выполняем повторный запрос
    if (
      error &&
      retryCountRef.current <= MAX_RETRY_COUNT &&
      isNetworkAvailable
    ) {
      console.log(
        `Запланирован повторный запрос через ${
          RETRY_DELAY / 1000
        } секунд (попытка ${retryCountRef.current}/${MAX_RETRY_COUNT})`,
      );

      retryTimerRef.current = setTimeout(() => {
        console.log('Выполняется повторный запрос после ошибки');
        fetchData(true); // true означает, что это повторный запрос
      }, RETRY_DELAY);
    }

    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [error, fetchData, isNetworkAvailable]);

  // Обновляем данные пользователя при получении WebSocket уведомления
  useEffect(() => {
    if (!auth.logged || !shouldRefreshUserData) {
      return;
    }

    console.log('[useMainWorker] WebSocket requested user data refresh');

    // Запрашиваем свежие данные пользователя
    retryApiCall(() => api.user.apiUserMe())
      .then(response => {
        if (response.success) {
          const freshUserData = response.user || response.result?.user || response.result;
          if (freshUserData) {
            console.log('✅ Updated user data from WebSocket notification');
            dispatch({type: 'SET_USERDATA', payload: freshUserData});
          }
        }
      })
      .catch(error => {
        console.error('Error refreshing user data from WebSocket:', error);
      })
      .finally(() => {
        // Помечаем обновление как завершенное
        dispatch({type: 'REFRESH_USER_DATA_COMPLETED'});
      });
  }, [shouldRefreshUserData, auth.logged, dispatch]);

  // Функция для обновления только счетчика уведомлений
  const refreshNotificationsCount = useCallback(async () => {
    try {
      console.log('Refreshing notifications count only...');
      const response = await retryApiCall(() => api.notification.getCountNotifications());
      if (response?.success) {
        // ✅ ИСПРАВЛЕНО: API может вернуть result как число или как объект с полем count
        const count =
          typeof response.result === 'number'
            ? response.result
            : response.result?.count || response.count || 0;
        console.log('refreshNotificationsCount: Parsed count:', count, 'from response:', JSON.stringify(response));
        dispatch(setUnreadCount(count));
        console.log('Notifications count refreshed:', count);
      }
    } catch (error) {
      console.error('Error refreshing notifications count:', error);
    }
  }, [dispatch]);

  // Обработчик для ручного обновления данных
  const refreshData = useCallback(() => {
    // Сбрасываем счетчик повторных попыток при ручном обновлении
    retryCountRef.current = 0;
    console.log('refreshData called - will update notifications count');
    fetchData();
  }, [fetchData]);

  // Обработчики нажатий на кнопки
  const handleSubscriptionPress = useCallback(() => {
    navigation.navigate('Subscription');
  }, [navigation]);

  const handleWalletPress = useCallback(() => {
    navigation.navigate('Wallet');
  }, [navigation]);

  const handlePersonalDataPress = useCallback(() => {
    navigation.navigate('PersonalData');
  }, [navigation]);

  const handleOrderPress = useCallback(
    orderId => {
      // Находим заказ в списке и отмечаем как просмотренный
      const order = orders.find(o => o.id === orderId);
      if (order) {
        markOrderAsViewedOnTap(order);
      }
      navigation.navigate('OrderWorker', {orderId});
    },
    [navigation, orders, markOrderAsViewedOnTap],
  );

  const handleNotificationsPress = useCallback(() => {
    navigation.navigate('Notifications');
  }, [navigation]);

  // Функция архивации заказа
  const archiveOrder = useCallback(async (orderId) => {
    try {
      const userType = auth?.userData?.type;
      let response;

      if (userType === 1 || userType === '1') {
        // Заказчик
        response = await retryApiCall(() => 
          api.orders.ordersArchiveByCustomer(orderId)
        );
      } else if (userType === 0 || userType === '0') {
        // Исполнитель
        response = await retryApiCall(() => 
          api.orders.ordersArchiveByExecutor(orderId)
        );
      } else {
        throw new Error('Invalid user type for archiving');
      }

      if (response.success) {
        notifySuccess(t('Success'), t('Order moved to archive'));
        // Обновляем список заказов
        await fetchData();
        return true;
      } else {
        throw new Error(response.message || 'Failed to archive order');
      }
    } catch (error) {
      console.error('Error archiving order:', error);
      notifyError(t('Error'), error.message || t('Failed to archive order'));
      return false;
    }
  }, [auth?.userData?.type, t, fetchData]);

  return {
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
    isNetworkAvailable,
    fetchData: refreshData,
    refreshNotificationsCount,
    handleSubscriptionPress,
    handleWalletPress,
    handlePersonalDataPress,
    handleOrderPress,
    handleNotificationsPress,
    archiveOrder,
  };
};

export default useMainWorker;
