import {useState, useCallback} from 'react';
import {useSelector, useDispatch} from 'react-redux';
import {useFocusEffect} from '@react-navigation/native';
import {api, retryApiCall} from '../../../services';
import {setUnreadCount} from '../../../redux/reducers/notifications';
import {logEvent, MainScreenEvents} from '../../../utils/analytics';

export function useMainScreenCustomer(navigation) {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const userData = useSelector(state => state.auth.userData);
  const notificationsCount = useSelector(
    state => state.notifications.unread_count,
  );
  const dispatch = useDispatch();

  // Функция загрузки данных
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Загрузка счетчика уведомлений
      const notificationsRes = await retryApiCall(() => 
        api.notification.getCountNotifications()
      );

      // Обновляем счетчик уведомлений в Redux
      if (notificationsRes && notificationsRes.success) {
        dispatch(setUnreadCount(notificationsRes.count || 0));
      }
    } catch (err) {
      console.error('Error fetching main screen data:', err);
      setError(err.message || 'Network error. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dispatch]);

  // Функция повторной попытки
  const retry = useCallback(() => {
    setError(null);
    fetchData();
  }, [fetchData]);

  // Обработчик pull-to-refresh
  const handleRefresh = useCallback(() => {
    logEvent(MainScreenEvents.SCREEN_REFRESH);
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  // Загрузка данных при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      fetchData();
      return () => {};
    }, [fetchData]),
  );

  return {
    loading,
    refreshing,
    error,
    userData,
    notificationsCount,
    handleRefresh,
    fetchData,
    retry,
  };
}

