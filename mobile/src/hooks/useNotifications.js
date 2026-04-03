import {useState, useEffect, useCallback} from 'react';
import {Dimensions} from 'react-native';
import {useDispatch} from 'react-redux';
import styles from '../styles';
import {api, retryApiCall} from '../services/index';
import {setUnreadCount, decrementUnreadCount, incrementUnreadCount} from '../redux/reducers/notifications';

export const useNotifications = navigation => {
  const dispatch = useDispatch();
  const [notifications, setNotifications] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [notificationsCount, setNotificationsCount] = useState(0);
  const width = Dimensions.get('window').width - styles.paddingHorizontal * 2;

  const fetchNotificationsCount = useCallback(async () => {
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
        dispatch(setUnreadCount(finalCount));
      }
    } catch (error) {
      console.error('Failed to fetch notifications count:', error);
    }
  }, [dispatch]);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await retryApiCall(() =>
        api.notification.apiNotificationGet(),
      );
      if (response.success) {
        if (
          response.result &&
          response.result.notifications &&
          response.result.notifications.length === 0
        ) {
          setNotifications([]);
        } else {
          setNotifications(
            response.result?.notifications || response.result || [],
          );
        }
      }

      await fetchNotificationsCount();
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setIsFirstLoad(false);
      setRefreshing(false);
    }
  }, [fetchNotificationsCount]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotifications();
  }, [fetchNotifications]);

  const markNotificationAsRead = useCallback(
    async id => {
      try {
        console.log('Marking notification as read:', id);
        
        // Сначала обновляем локально для мгновенной реакции UI
        setNotifications(prevNotifications =>
          prevNotifications.map(notification =>
            notification.id === id
              ? { ...notification, read_at: new Date().toISOString() }
              : notification
          )
        );
        
        // Уменьшаем счетчик в Redux store
        dispatch(decrementUnreadCount());
        console.log('Notification marked as read locally, counter decremented');
        
        // Отправляем запрос на сервер (без ожидания и перезагрузки списка)
        const response = await retryApiCall(() =>
          api.notification.markNotificationAsRead(id),
        );
        console.log('Mark as read response:', response);
        
        // Если запрос не удался, откатываем изменения
        if (!response.success) {
          console.error('Failed to mark notification as read on server, reverting');
          setNotifications(prevNotifications =>
            prevNotifications.map(notification =>
              notification.id === id
                ? { ...notification, read_at: null }
                : notification
            )
          );
          dispatch(incrementUnreadCount());
        }
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
        // Откатываем изменения при ошибке
        setNotifications(prevNotifications =>
          prevNotifications.map(notification =>
            notification.id === id
              ? { ...notification, read_at: null }
              : notification
          )
        );
        dispatch(incrementUnreadCount());
      }
    },
    [dispatch],
  );

  const markAllNotificationsAsRead = useCallback(async () => {
    const unreadNotifications = notifications.filter(n => !n.read_at);
    const ids = unreadNotifications.map(notification => notification.id);
    
    if (ids.length === 0) {
      console.log('No unread notifications to mark as read');
      return;
    }

    try {
      console.log('Marking all notifications as read:', ids);
      
      // Сначала обновляем локально для мгновенной реакции UI
      const currentTime = new Date().toISOString();
      setNotifications(prevNotifications =>
        prevNotifications.map(notification =>
          ids.includes(notification.id)
            ? { ...notification, read_at: currentTime }
            : notification
        )
      );
      
      // Сбрасываем счетчик в Redux store
      dispatch(setUnreadCount(0));
      console.log('All notifications marked as read locally, counter reset to 0');
      
      // Отправляем запрос на сервер
      const response = await retryApiCall(() => 
        api.notification.apiNotificationRead({ids})
      );
      console.log('Mark all as read response:', response);
      
      // Если запрос не удался, откатываем изменения
      if (!response.success) {
        console.error('Failed to mark all notifications as read on server, reverting');
        setNotifications(prevNotifications =>
          prevNotifications.map(notification =>
            ids.includes(notification.id)
              ? { ...notification, read_at: null }
              : notification
          )
        );
        dispatch(setUnreadCount(ids.length));
      }
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      // Откатываем изменения при ошибке
      setNotifications(prevNotifications =>
        prevNotifications.map(notification =>
          ids.includes(notification.id)
            ? { ...notification, read_at: null }
            : notification
        )
      );
      dispatch(setUnreadCount(ids.length));
    }
  }, [notifications, dispatch]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const goBack = useCallback(() => {
    navigation.pop();
  }, [navigation]);

  return {
    notifications,
    refreshing,
    isFirstLoad,
    notificationsCount,
    width,
    handleRefresh,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    fetchNotificationsCount,
    goBack,
  };
};

export default useNotifications;
