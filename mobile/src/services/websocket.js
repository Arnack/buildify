import Pusher from 'pusher-js/react-native';
import {store} from '../redux/store/dev';
import {notifyInfo, notifySuccess, notifyWarning, notifyError} from './notify';
import {markOrderAsUnread} from '../redux/reducers/notifications';
import i18n from '../lang/i18n';
import unifiedApi from './unified-api';

class WebSocketService {
  constructor() {
    this.pusher = null;
    this.channels = new Map();
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  /**
   * Инициализация WebSocket соединения
   */
  initialize(config) {
    console.log('🌐 [WebSocket] initialize() called with config:', {
      key: config.key,
      baseURL: config.baseURL,
      host: config.host,
      port: config.port,
      scheme: config.scheme,
    });
    
    try {
      const pusherConfig = {
        authEndpoint: `${config.baseURL}/api/broadcasting/auth`,
        auth: {
          headers: {
            Authorization: `Bearer ${config.token}`,
            Accept: 'application/json',
          },
        },
        enabledTransports: ['ws', 'wss'],
        // 🔧 FIX: Увеличиваем таймауты для стабильного соединения
        activityTimeout: 120000, // 2 минуты
        pongTimeout: 30000, // 30 секунд
        unavailableTimeout: 30000, // 30 секунд (было 10 секунд по умолчанию)
      };

      // Always provide a cluster to satisfy Pusher option requirements
      // (safe no-op for local wsHost usage)
      pusherConfig.cluster = config.cluster || 'mt1';

      // Если есть host, используем локальный Soketi
      if (config.host) {
        pusherConfig.wsHost = config.host;
        pusherConfig.wsPort = config.port || 6001;
        pusherConfig.wssPort = config.port || 6001;
        pusherConfig.forceTLS = config.scheme === 'https';
        pusherConfig.enabledTransports = ['ws'];
      }

      console.log('🔧 [WebSocket] Creating Pusher instance with config:', pusherConfig);
      this.pusher = new Pusher(config.key, pusherConfig);
      console.log('✅ [WebSocket] Pusher instance created:', !!this.pusher);

      this.setupEventListeners();
      console.log('🎉 [WebSocket] WebSocket service initialized successfully!');
    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
    }
  }

  /**
   * Настройка базовых слушателей событий
   */
  setupEventListeners() {
    if (!this.pusher) return;

    this.pusher.connection.bind('connected', () => {
      console.log('🔗 [WebSocket] CONNECTION ESTABLISHED!');
      console.log('✅ [WebSocket] Socket ID:', this.pusher.connection.socket_id);
      this.isConnected = true;
      this.reconnectAttempts = 0;
    });

    this.pusher.connection.bind('disconnected', () => {
      console.log('WebSocket disconnected');
      this.isConnected = false;
    });

    this.pusher.connection.bind('error', error => {
      // Код 1006 - нормальное закрытие соединения (connection abort)
      // Это не критическая ошибка, соединение переподключится автоматически
      const errorCode = error?.data?.code || error?.code;
      if (errorCode === 1006) {
        console.warn('WebSocket connection closed (will reconnect automatically):', error);
      } else {
        console.error('WebSocket error:', error);
      }
      this.handleConnectionError();
    });
  }

  /**
   * Обработка ошибок соединения
   */
  handleConnectionError() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff

      setTimeout(() => {
        console.log(
          `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`,
        );
        this.reconnect();
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  /**
   * Переподключение
   */
  reconnect() {
    if (this.pusher) {
      this.pusher.connect();
    }
  }

  /**
   * Подписка на канал пользователя
   */
  subscribeToUserChannel(userId) {
    console.log('🔵 [WebSocket] subscribeToUserChannel called with userId:', userId);
    
    if (!this.pusher || !userId) {
      console.error('[WebSocket] Pusher not initialized or no userId');
      return;
    }

    const channelName = `private-user.${userId}`;
    console.log(`📡 [WebSocket] Attempting to subscribe to channel: ${channelName}`);

    if (this.channels.has(channelName)) {
      console.log(`[WebSocket] Already subscribed to: ${channelName}`);
      return this.channels.get(channelName);
    }

    const channel = this.pusher.subscribe(channelName);
    this.channels.set(channelName, channel);

    // Добавляем обработчики событий подписки
    channel.bind('pusher:subscription_succeeded', () => {
      console.log(`[WebSocket] ✅ Successfully subscribed to ${channelName}`);
    });

    channel.bind('pusher:subscription_error', (error) => {
      console.error(`[WebSocket] ❌ Subscription error for ${channelName}:`, error);
    });

    // Слушаем событие notification (broadcastAs возвращает 'notification')
    channel.bind('notification', data => {
      console.log('[WebSocket] ✅ Received notification event:', data);
      this.handleUserNotification(data);
    });

    // 🎯 НОВОЕ: Слушаем событие завершения онбординга
    // ✅ ИСПРАВЛЕНИЕ: Используем snake_case с точками для совместимости
    channel.bind('onboarding.completed', data => {
      console.log('📡 [WebSocket] onboarding.completed event received:', data);
      this.handleOnboardingCompleted(data);
    });

    // 🔄 Real-time: Слушаем изменение статуса лицензии
    console.log('👂 [WebSocket] Binding to license.status.changed event...');
    channel.bind('license.status.changed', data => {
      console.log('🎆 [WebSocket] LICENSE STATUS CHANGED EVENT RECEIVED!');
      console.log('🔄 [WebSocket] License status changed data:', data);
      this.handleLicenseStatusChanged(data);
    });

    // 🔄 Real-time: Слушаем изменение портфолио
    channel.bind('portfolio.changed', data => {
      console.log('🔄 [WebSocket] Portfolio changed:', data);
      this.handlePortfolioChanged(data);
    });

    // 🔄 Real-time: Слушаем изменение подписки
    channel.bind('subscription.changed', data => {
      console.log('🔄 [WebSocket] Subscription changed:', data);
      this.handleSubscriptionChanged(data);
    });

    console.log(`[WebSocket] Channel bind completed for: ${channelName}`);
    return channel;
  }

  /**
   * Подписка на канал заказа
   */
  subscribeToOrderChannel(orderId) {
    if (!this.pusher || !orderId) return;

    const channelName = `private-order.${orderId}`;

    if (this.channels.has(channelName)) {
      return this.channels.get(channelName);
    }

    const channel = this.pusher.subscribe(channelName);
    this.channels.set(channelName, channel);

    // Слушаем обновления заказа
    channel.bind('order.updated', data => {
      this.handleOrderUpdate(data);
    });

    console.log(`Subscribed to order channel: ${channelName}`);
    return channel;
  }

  /**
   * Подписка на административный канал
   */
  subscribeToAdminChannel() {
    if (!this.pusher) return;

    const channelName = 'private-admin';

    if (this.channels.has(channelName)) {
      return this.channels.get(channelName);
    }

    const channel = this.pusher.subscribe(channelName);
    this.channels.set(channelName, channel);

    // Слушаем административные уведомления
    channel.bind('notification', data => {
      this.handleAdminNotification(data);
    });

    console.log(`Subscribed to admin channel: ${channelName}`);
    return channel;
  }

  /**
   * Обработка пользовательских уведомлений
   */
  handleUserNotification(data) {
    console.log('Received user notification:', data);

    // Backend уже отправляет локализованные title и message
    // Используем их напрямую, если они есть
    const {type, title, message} = data;

    // Обновляем счетчик уведомлений для всех типов уведомлений
    this.updateNotificationCount();

    // Показываем уведомление в зависимости от типа
    switch (type) {
      case 'order_status_changed':
        notifyInfo(title, message);
        // Обновляем данные заказов в Redux - счетчик пересчитается автоматически
        this.updateOrdersInStore();
        break;

      case 'order_response':
      case 'new_response':
        console.log('[WebSocket] Received order response notification:', {
          type,
          title,
          message,
          data,
        });
        notifyInfo(title, message);
        
        // Помечаем заказ как непрочитанный (сбрасываем timestamp просмотра)
        const responseOrderId = data.order_id;
        if (responseOrderId) {
          console.log(`[WebSocket] Marking order ${responseOrderId} as unread`);
          store.dispatch(markOrderAsUnread(responseOrderId));
        }
        
        // Обновляем данные заказов в Redux - счетчик пересчитается автоматически
        this.updateOrdersInStore();
        console.log('[WebSocket] Dispatched REFRESH_ORDERS_REQUESTED');
        break;

      case 'executor_selected':
      case 'executor_assigned':
      case 'mediator_assigned':
        notifySuccess(title, message);
        this.updateOrdersInStore();
        break;

      case 'payment_success':
        notifySuccess(title, message);
        break;

      case 'payment_failed':
        notifyError(title, message);
        break;

      case 'verification_status_changed':
        console.log('🔄 [WebSocket] Handling verification_status_changed');
        console.log('📥 [WebSocket] FULL EVENT DATA:', JSON.stringify(data, null, 2));
        
        // ✅ FIX: Данные находятся в data.data, а не в data!
        const eventData = data.data || data;
        
        // ✅ FIX: Поддерживаем два формата: new_status (от LicenseStatusChangedEvent) и verification_status (от UserObserver)
        const verificationStatus = eventData.new_status ?? eventData.verification_status;
        
        console.log('🔍 [WebSocket] KEY FIELDS:', {
          user_id: eventData.user_id,
          old_status: eventData.old_status,
          new_status: eventData.new_status,
          verification_status: eventData.verification_status,
          final_status: verificationStatus,
          license_file_path: eventData.license_file_path,
          verification_comment: eventData.verification_comment,
          verified_at: eventData.verified_at,
        });
        
        // ✅ КРИТИЧНО: Обновляем userData СРАЗУ (не ждем загрузки с сервера)
        const currentAuth = store.getState().auth;
        
        console.log('📊 [WebSocket] CURRENT Redux state BEFORE update:', {
          verification_status: currentAuth.userData?.verification_status,
          license_file_path: currentAuth.userData?.license_file_path,
        });
        
        const newPayload = {
          ...currentAuth.userData,
          verification_status: verificationStatus,
          verification_comment: eventData.verification_comment,
          verified_at: eventData.verified_at,
          // ✅ FIX: Сохраняем license_file_path чтобы он не "слетал"
          license_file_path: eventData.license_file_path || currentAuth.userData?.license_file_path,
        };
        
        console.log('📤 [WebSocket] NEW PAYLOAD to dispatch:', {
          verification_status: newPayload.verification_status,
          license_file_path: newPayload.license_file_path,
          verification_comment: newPayload.verification_comment,
        });
        
        store.dispatch({
          type: 'SET_USERDATA',
          payload: newPayload,
        });
        
        // Проверяем что сохранилось после dispatch
        const updatedAuth = store.getState().auth;
        console.log('✅ [WebSocket] Redux state AFTER update:', {
          verification_status: updatedAuth.userData?.verification_status,
          license_file_path: updatedAuth.userData?.license_file_path,
          verification_comment: updatedAuth.userData?.verification_comment,
        });
        
        // Показываем уведомление
        if (verificationStatus === 1) {
          // Approved
          notifySuccess(title, message);
        } else if (verificationStatus === 2) {
          // Rejected
          notifyWarning(title, message);
        } else {
          notifyInfo(title, message);
        }
        
        // Также диспатчим специальное действие для обработки в других местах
        store.dispatch({
          type: 'VERIFICATION_STATUS_UPDATED',
          payload: {
            oldStatus: eventData.old_status,
            newStatus: verificationStatus,
            comment: eventData.verification_comment,
            verifiedAt: eventData.verified_at,
          },
        });
        break;

      case 'license_uploaded':
        console.log('🔄 [WebSocket] Handling license_uploaded:', data);
        
        // ✅ FIX: Данные находятся в data.data, а не в data!
        const licenseData = data.data || data;
        
        // ✅ КРИТИЧНО: Обновляем userData СРАЗУ
        const currentAuthLicense = store.getState().auth;
        store.dispatch({
          type: 'SET_USERDATA',
          payload: {
            ...currentAuthLicense.userData,
            verification_status: licenseData.verification_status,
            license_file_path: licenseData.license_file_path,
          },
        });
        console.log('✅ [WebSocket] License uploaded status updated in Redux');
        
        notifySuccess(title, message);
        break;

      case 'order_taken_to_work':
      case 'order_started':
        notifySuccess(title, message);
        const orderStartedId = data.order_id;
        if (orderStartedId) {
          console.log(`[WebSocket] Marking order ${orderStartedId} as unread (${type})`);
          store.dispatch(markOrderAsUnread(orderStartedId));
        }
        this.updateOrdersInStore();
        break;

      case 'response_rejected':
        notifyWarning(title, message);
        const rejectedId = data.order_id;
        if (rejectedId) {
          console.log(`[WebSocket] Marking order ${rejectedId} as unread (response rejected)`);
          store.dispatch(markOrderAsUnread(rejectedId));
        }
        this.updateOrdersInStore();
        break;

      case 'order_returned_to_search':
        notifyInfo(title, message);
        const returnedId = data.order_id;
        if (returnedId) {
          console.log(`[WebSocket] Marking order ${returnedId} as unread (returned to search)`);
          store.dispatch(markOrderAsUnread(returnedId));
        }
        this.updateOrdersInStore();
        break;

      case 'order_completed_by_mediator':
      case 'order_cancelled_by_mediator':
        notifyInfo(title, message);
        const mediatorActionId = data.order_id;
        if (mediatorActionId) {
          console.log(`[WebSocket] Marking order ${mediatorActionId} as unread (${type})`);
          store.dispatch(markOrderAsUnread(mediatorActionId));
        }
        this.updateOrdersInStore();
        break;

      case 'customer_completed_order':
      case 'work_completed':
      case 'work_accepted':
      case 'work_rejected':
      case 'executor_refused':
        notifyInfo(title, message);
        const workStatusId = data.order_id;
        if (workStatusId) {
          console.log(`[WebSocket] Marking order ${workStatusId} as unread (${type})`);
          store.dispatch(markOrderAsUnread(workStatusId));
        }
        this.updateOrdersInStore();
        break;

      case 'mediator_response':
        notifySuccess(title, message);
        const mediatorResponseId = data.order_id;
        if (mediatorResponseId) {
          console.log(`[WebSocket] Marking order ${mediatorResponseId} as unread (mediator response)`);
          store.dispatch(markOrderAsUnread(mediatorResponseId));
        }
        this.updateOrdersInStore();
        break;

      case 'mediator_took_order':
      case 'executor_selected_by_mediator':
        notifySuccess(title, message);
        const mediatorTookId = data.order_id;
        if (mediatorTookId) {
          console.log(`[WebSocket] Marking order ${mediatorTookId} as unread (${type})`);
          store.dispatch(markOrderAsUnread(mediatorTookId));
        }
        this.updateOrdersInStore();
        break;

      case 'contacts_exchanged':
        // Уведомление об обмене контактами
        notifySuccess(title, message);
        
        // Помечаем заказ как непрочитанный
        if (data.order_id) {
          console.log(`[WebSocket] Marking order ${data.order_id} as unread (contacts exchanged)`);
          store.dispatch(markOrderAsUnread(data.order_id));
        }
        
        // Обновляем данные заказов в Redux - счетчик пересчитается автоматически
        this.updateOrdersInStore();
        break;

      default:
        // Для всех остальных типов просто показываем полученное уведомление
        notifyInfo(title, message);
    }

    // Счетчик уведомлений уже обновлен в начале функции через updateNotificationCount()
  }

  /**
   * 🎯 Обработка завершения онбординга
   */
  handleOnboardingCompleted(data) {
    console.log('📡 [WebSocket] Handling OnboardingCompleted event:', data);
    
    if (data.onboarding_completed === true) {
      // 1. Обновляем Redux Store с новым статусом онбординга
      const currentAuth = store.getState().auth;
      
      store.dispatch({
        type: 'SET_USERDATA',
        payload: {
          ...currentAuth.userData,
          onboarding_completed: true,
          onboarding_completed_at: data.onboarding_completed_at,
        },
      });

      // 2. Показываем уведомление пользователю
      const congratsTitle = i18n.t('Congratulations!');
      const congratsMessage = i18n.t('You have completed the onboarding process! Main screen is now available.');
      
      notifySuccess(congratsTitle, congratsMessage);

      console.log('✅ [WebSocket] Onboarding status updated in Redux');
      console.log('🎉 [WebSocket] User will now see MainWorker2 (main screen)');
    }
  }

  /**
   * 🔄 Real-time: Обработка изменения статуса лицензии
   */
  handleLicenseStatusChanged(data) {
    console.log('🔄 [WebSocket] Handling license status change:', data);
    
    const currentAuth = store.getState().auth;
    
    // ✅ FIX: Поддерживаем оба формата - new_status (от сервера) и verification_status
    const verificationStatus = data.new_status ?? data.verification_status;
    
    console.log('🔍 [WebSocket] License status - extracted value:', verificationStatus);
    
    // Обновляем Redux Store с новым статусом лицензии
    store.dispatch({
      type: 'SET_USERDATA',
      payload: {
        ...currentAuth.userData,
        verification_status: verificationStatus,
        license_file_path: data.license_file_path || data.license_url || currentAuth.userData?.license_file_path,
        verification_comment: data.verification_comment,
        verified_at: data.verified_at,
      },
    });

    // Показываем уведомление в зависимости от статуса
    if (verificationStatus === 1) {
      // Approved
      notifySuccess(
        i18n.t('License Approved'),
        i18n.t('Your license has been verified! You can now respond to orders.')
      );
    } else if (verificationStatus === 2) {
      // Rejected
      notifyWarning(
        i18n.t('License Rejected'),
        i18n.t('Please upload a valid license.')
      );
    } else if (verificationStatus === 0) {
      // Pending
      notifyInfo(
        i18n.t('License Uploaded'),
        i18n.t('Your license is being verified.')
      );
    }

    console.log('✅ [WebSocket] License status updated in Redux');
  }

  /**
   * 🔄 Real-time: Обработка изменения портфолио
   */
  handlePortfolioChanged(data) {
    console.log('🔄 [WebSocket] Handling portfolio change:', data);
    
    // Перезагружаем userData для получения актуального списка портфолио
    unifiedApi.user.apiUserMe().then(response => {
      if (response.success) {
        store.dispatch({
          type: 'SET_USERDATA',
          payload: response.user,
        });
        
        console.log('✅ [WebSocket] User data refreshed after portfolio change');
        
        // Показываем уведомление
        if (data.action === 'created') {
          notifySuccess(
            i18n.t('Portfolio Created'),
            i18n.t('Your portfolio has been added!')
          );
        } else if (data.action === 'deleted') {
          notifyInfo(
            i18n.t('Portfolio Deleted'),
            i18n.t('Portfolio has been removed.')
          );
        }
      }
    }).catch(error => {
      console.error('❌ [WebSocket] Failed to refresh user data:', error);
    });
  }

  /**
   * 🔄 Real-time: Обработка изменения подписки
   */
  handleSubscriptionChanged(data) {
    console.log('🔄 [WebSocket] Handling subscription change:', data);
    
    // Обновляем Redux Store с новым статусом подписки
    const currentAuth = store.getState().auth;
    
    store.dispatch({
      type: 'SET_USERDATA',
      payload: {
        ...currentAuth.userData,
        current_tariff_id: data.tariff_id,
        subscription_ends_at: data.subscription_ends_at,
      },
    });

    // Показываем уведомление
    if (data.is_active) {
      notifySuccess(
        i18n.t('Subscription Active'),
        i18n.t('Your subscription is now active!')
      );
    } else {
      notifyWarning(
        i18n.t('Subscription Expired'),
        i18n.t('Your subscription has expired.')
      );
    }

    console.log('✅ [WebSocket] Subscription status updated in Redux');
  }

  /**
   * Обработка обновлений заказа
   */
  handleOrderUpdate(data) {
    console.log('Received order update:', data);

    // Обновляем данные заказа в Redux store
    if (data.order) {
      store.dispatch({
        type: 'UPDATE_ORDER',
        payload: data.order,
      });
    }

    // Показываем уведомление если есть
    if (data.title && data.message) {
      notifyInfo(data.title, data.message);
    }
  }

  /**
   * Обработка административных уведомлений
   */
  handleAdminNotification(data) {
    console.log('Received admin notification:', data);

    const {type, title, message} = data;

    // Показываем уведомление
    switch (type) {
      case 'new_user':
      case 'new_order':
        notifyInfo(title, message);
        break;

      case 'new_complaint':
        notifyWarning(title, message);
        break;

      case 'new_license_verification':
        notifyInfo(title, message);
        // Можно добавить обновление списка лицензий для проверки
        break;

      case 'verification_completed':
        if (data.data?.new_status === 1) {
          // Approved
          notifySuccess(title, message);
        } else if (data.data?.new_status === 2) {
          // Rejected
          notifyWarning(title, message);
        } else {
          notifyInfo(title, message);
        }
        break;

      default:
        notifyInfo(title, message);
    }
  }

  /**
   * Обновление данных заказов в store
   */
  updateOrdersInStore() {
    // Диспатчим действие для обновления заказов
    store.dispatch({
      type: 'REFRESH_ORDERS_REQUESTED',
    });
  }

  /**
   * Обновление данных пользователя в store
   */
  updateUserDataInStore() {
    // Диспатчим действие для обновления данных пользователя
    store.dispatch({
      type: 'REFRESH_USER_DATA_REQUESTED',
    });
  }

  /**
   * Обновление счетчика уведомлений
   */
  async updateNotificationCount() {
    try {
      const {api, retryApiCall} = await import('./index');
      const {setUnreadCount} = await import('../redux/reducers/notifications');
      
      const response = await retryApiCall(() =>
        api.notification.getCountNotifications(),
      );
      
      if (response.success) {
        const count =
          response.result?.count ||
          response.count ||
          0;
        
        store.dispatch(setUnreadCount(count));
        console.log('Notification count updated via WebSocket:', count);
      }
    } catch (error) {
      console.error('Error updating notification count via WebSocket:', error);
    }
  }

  /**
   * Увеличение счетчика уведомлений
   */
  incrementNotificationCount() {
    store.dispatch({
      type: 'INCREMENT_NOTIFICATION_COUNT',
    });
  }

  /**
   * Отписка от канала
   */
  unsubscribeFromChannel(channelName) {
    if (this.channels.has(channelName)) {
      const channel = this.channels.get(channelName);
      this.pusher?.unsubscribe(channelName);
      this.channels.delete(channelName);
      console.log(`Unsubscribed from channel: ${channelName}`);
    }
  }

  /**
   * Отписка от всех каналов
   */
  unsubscribeFromAllChannels() {
    this.channels.forEach((channel, channelName) => {
      this.pusher?.unsubscribe(channelName);
    });
    this.channels.clear();
    console.log('Unsubscribed from all channels');
  }

  /**
   * Отключение WebSocket
   */
  disconnect() {
    if (this.pusher) {
      this.unsubscribeFromAllChannels();
      this.pusher.disconnect();
      this.pusher = null;
      this.isConnected = false;
      console.log('WebSocket disconnected');
    }
  }

  /**
   * Проверка состояния соединения
   */
  isConnectedToWebSocket() {
    return this.isConnected && this.pusher?.connection?.state === 'connected';
  }
}

// Экспортируем singleton instance
export const webSocketService = new WebSocketService();
export default webSocketService;
