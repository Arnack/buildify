import PushNotification from 'react-native-push-notification';
import PushNotificationIOS from '@react-native-community/push-notification-ios';
import {Platform} from 'react-native';
import i18n from '../lang/i18n';
import {store} from '../redux/store/dev';

/**
 * Service for handling push notifications with localization support
 */
class PushNotificationService {
  constructor() {
    this.configure();
  }

  configure() {
    PushNotification.configure({
      // Called when Token is generated (iOS and Android)
      onRegister: token => {
        console.log('FCM TOKEN:', token);
        // Store token in Redux or send to backend
        store.dispatch({
          type: 'SET_PUSH_TOKEN',
          payload: token.token,
        });
      },

      // Called when a remote or local notification is opened or received
      onNotification: notification => {
        console.log('NOTIFICATION:', notification);
        this.handleNotification(notification);

        // Required on iOS only
        if (Platform.OS === 'ios') {
          notification.finish(PushNotificationIOS.FetchResult.NoData);
        }
      },

      // Android only: GCM or FCM Sender ID
      senderID: 'YOUR_SENDER_ID',

      // iOS only: Permissions
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      // Should the initial notification be popped automatically
      popInitialNotification: true,

      // Request permissions on app start
      requestPermissions: true,
    });

    // Create notification channels for Android
    if (Platform.OS === 'android') {
      PushNotification.createChannel(
        {
          channelId: 'default-channel-id',
          channelName: 'Default Channel',
          channelDescription: 'Default notification channel',
          playSound: true,
          soundName: 'default',
          importance: 4,
          vibrate: true,
        },
        created => console.log(`Channel created: ${created}`),
      );

      PushNotification.createChannel(
        {
          channelId: 'order-updates',
          channelName: 'Order Updates',
          channelDescription: 'Notifications about order status changes',
          playSound: true,
          soundName: 'default',
          importance: 4,
          vibrate: true,
        },
        created => console.log(`Order channel created: ${created}`),
      );
    }
  }

  /**
   * Handle incoming notification
   * Backend sends localized title and message, so we use them directly
   */
  handleNotification(notification) {
    const {data, title, message} = notification;

    // Backend already sends localized content
    // We just need to show it and handle actions
    console.log('Processing notification:', {
      type: data?.type,
      title,
      message,
    });

    // Update Redux store based on notification type
    if (data?.type) {
      this.handleNotificationAction(data.type, data);
    }

    // Show local notification if app is in foreground
    if (notification.foreground && Platform.OS === 'android') {
      this.showLocalNotification(title, message, data);
    }
  }

  /**
   * Handle notification actions based on type
   */
  handleNotificationAction(type, data) {
    switch (type) {
      case 'order_status_changed':
      case 'order_response':
      case 'new_response':
      case 'executor_selected':
        // Refresh orders
        store.dispatch({type: 'REFRESH_ORDERS_REQUESTED'});
        break;

      case 'verification_status_changed':
      case 'license_uploaded':
        // Refresh user data
        store.dispatch({type: 'REFRESH_USER_DATA_REQUESTED'});
        break;

      case 'payment_success':
      case 'payment_failed':
        // Refresh wallet/subscription
        store.dispatch({type: 'REFRESH_WALLET_REQUESTED'});
        break;

      default:
        console.log('Unknown notification type:', type);
    }

    // Increment unread count
    store.dispatch({type: 'INCREMENT_UNREAD_COUNT'});
  }

  /**
   * Show local notification
   * Backend provides localized content
   */
  showLocalNotification(title, message, data = {}) {
    PushNotification.localNotification({
      channelId:
        data.type === 'order_status_changed' ||
        data.type === 'order_response' ||
        data.type === 'executor_selected'
          ? 'order-updates'
          : 'default-channel-id',
      title: title || i18n.t('Notification'),
      message: message || i18n.t('You have a new notification'),
      playSound: true,
      soundName: 'default',
      userInfo: data,
      priority: 'high',
      visibility: 'public',
    });
  }

  /**
   * Request notification permissions
   */
  async requestPermissions() {
    if (Platform.OS === 'ios') {
      const authStatus = await PushNotificationIOS.requestPermissions();
      return authStatus;
    }
    return true;
  }

  /**
   * Check notification permissions
   */
  async checkPermissions() {
    if (Platform.OS === 'ios') {
      const authStatus = await PushNotificationIOS.checkPermissions();
      return authStatus;
    }
    return {alert: true, badge: true, sound: true};
  }

  /**
   * Cancel all local notifications
   */
  cancelAllLocalNotifications() {
    PushNotification.cancelAllLocalNotifications();
  }

  /**
   * Get badge count (iOS only)
   */
  getBadgeCount(callback) {
    if (Platform.OS === 'ios') {
      PushNotificationIOS.getApplicationIconBadgeNumber(callback);
    }
  }

  /**
   * Set badge count (iOS only)
   */
  setBadgeCount(count) {
    if (Platform.OS === 'ios') {
      PushNotificationIOS.setApplicationIconBadgeNumber(count);
    } else if (Platform.OS === 'android') {
      PushNotification.setApplicationIconBadgeNumber(count);
    }
  }

  /**
   * Clear badge (iOS only)
   */
  clearBadge() {
    this.setBadgeCount(0);
  }
}

// Export singleton instance
export const pushNotificationService = new PushNotificationService();
export default pushNotificationService;

