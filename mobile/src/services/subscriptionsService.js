import {unifiedApi, retryApiCall} from './index';
import {
  setSubscription,
  setAvailableSubscriptions,
} from '../redux/reducers/subscriptions';
import {store} from '../redux/store';
import {markSubscriptionActive} from '../utils/onboardingProgress';

export const subscriptionsService = {
  // Получить все доступные подписки
  getAvailableSubscriptions: async () => {
    try {
      // Получаем work_direction пользователя из Redux
      const state = store.getState();
      const userData = state.auth?.userData;
      let workDirectionId = null;
      
      // Пытаемся получить work_direction_id из профиля
      if (userData && userData.type === 0) { // Только для исполнителей
        try {
          const workSettingsResponse = await retryApiCall(() =>
            unifiedApi.user.getWorkSettings(),
          );
          if (workSettingsResponse?.success && workSettingsResponse?.result?.length > 0) {
            const directionKey = workSettingsResponse.result[0].direction;
            // Получаем ID направления по его ключу
            const appSettings = await retryApiCall(() =>
              unifiedApi.user.getAppSettings(),
            );
            if (appSettings?.success && appSettings?.result?.direction_work) {
              const direction = appSettings.result.direction_work.find(
                d => d.key === directionKey
              );
              if (direction) {
                workDirectionId = direction.id;
                console.log(`Filtering tariffs by work_direction_id: ${workDirectionId}`);
              }
            }
          }
        } catch (error) {
          console.warn('Failed to get work direction for filtering:', error);
        }
      }
      
      // Сначала пытаемся получить тарифы для конкретного направления
      let response = await retryApiCall(() =>
        unifiedApi.subscriptionsGetAll(workDirectionId),
      );

      console.log('Available subscriptions response (with filter):', response);

      // Проверяем успешность ответа и наличие данных в правильных местах
      if (response && response.success) {
        // Проверяем различные возможные пути к данным подписок
        let subscriptions = [];

        if (Array.isArray(response.subscriptions)) {
          // Данные находятся напрямую в response.subscriptions
          subscriptions = response.subscriptions;
        } else if (
          response.result &&
          Array.isArray(response.result.subscriptions)
        ) {
          // Данные находятся в response.result.subscriptions
          subscriptions = response.result.subscriptions;
        } else if (
          response.data &&
          Array.isArray(response.data.subscriptions)
        ) {
          // Данные находятся в response.data.subscriptions
          subscriptions = response.data.subscriptions;
        }

        // Если для данного направления нет тарифов, запрашиваем тарифы по умолчанию
        if (subscriptions.length === 0 && workDirectionId) {
          console.log('No tariffs for work_direction_id:', workDirectionId);
          console.log('Fetching default tariffs without filter...');
          
          response = await retryApiCall(() =>
            unifiedApi.subscriptionsGetAll(null), // Без фильтра
          );
          
          console.log('Available subscriptions response (without filter):', response);
          
          if (response && response.success) {
            if (Array.isArray(response.subscriptions)) {
              subscriptions = response.subscriptions;
            } else if (
              response.result &&
              Array.isArray(response.result.subscriptions)
            ) {
              subscriptions = response.result.subscriptions;
            } else if (
              response.data &&
              Array.isArray(response.data.subscriptions)
            ) {
              subscriptions = response.data.subscriptions;
            }
          }
        }

        console.log('Final extracted subscriptions:', subscriptions);

        // Диспатчим в Redux доступные подписки
        store.dispatch(setAvailableSubscriptions(subscriptions));
        return subscriptions;
      } else {
        console.warn('Invalid available subscriptions response:', response);
        return [];
      }
    } catch (error) {
      console.error('Error getting available subscriptions:', error);
      return [];
    }
  },

  // Получить текущую подписку пользователя
  getCurrentSubscription: async () => {
    try {
      console.log('[SUBSCRIPTION SERVICE] Calling API: /subscriptions/my');
      const response = await retryApiCall(() =>
        unifiedApi.subscriptionsGetMy(),
      );

      console.log('[SUBSCRIPTION SERVICE] RAW API RESPONSE:', JSON.stringify(response, null, 2));

      // Проверяем успешность ответа
      if (response && response.success) {
        // Проверяем различные возможные пути к данным подписки
        let subscription = null;
        let tariff = null;

        // Данные могут быть на разных уровнях в зависимости от API
        if (response.subscription !== undefined || response.tariff !== undefined) {
          // Данные находятся напрямую в response
          subscription = response.subscription;
          tariff = response.tariff;
        } else if (response.result) {
          // Данные находятся в response.result
          subscription = response.result.subscription;
          tariff = response.result.tariff;
        } else if (response.data) {
          // Данные находятся в response.data
          subscription = response.data.subscription;
          tariff = response.data.tariff;
        }

        console.log('[SUBSCRIPTION SERVICE] Extracted subscription data:', {subscription, tariff});

        // Извлекаем дополнительные поля о подписке
        let subscriptionStartedAt =
          response.subscription_started_at ||
          response.result?.subscription_started_at ||
          response.data?.subscription_started_at ||
          null;
        let subscriptionEndsAt =
          response.subscription_ends_at ||
          response.result?.subscription_ends_at ||
          response.data?.subscription_ends_at ||
          null;
        let isActive =
          response.is_active !== undefined
            ? response.is_active
            : response.result?.is_active !== undefined
            ? response.result.is_active
            : response.data?.is_active !== undefined
            ? response.data.is_active
            : true;
        let daysUntilExpiration =
          response.days_until_expiration !== undefined
            ? response.days_until_expiration
            : response.result?.days_until_expiration !== undefined
            ? response.result.days_until_expiration
            : response.data?.days_until_expiration !== undefined
            ? response.data.days_until_expiration
            : null;

        // Извлекаем данные о следующей подписке
        let nextTariff =
          response.next_tariff ||
          response.result?.next_tariff ||
          response.data?.next_tariff ||
          null;
        let nextSubscriptionStartsAt =
          response.next_subscription_starts_at ||
          response.result?.next_subscription_starts_at ||
          response.data?.next_subscription_starts_at ||
          null;
        let nextSubscriptionEndsAt =
          response.next_subscription_ends_at ||
          response.result?.next_subscription_ends_at ||
          response.data?.next_subscription_ends_at ||
          null;

        // ⚠️ НОВАЯ ЛОГИКА: Извлекаем данные об использовании лимитов
        let usedLeadsCount =
          response.used_leads_count !== undefined
            ? response.used_leads_count
            : response.result?.used_leads_count !== undefined
            ? response.result.used_leads_count
            : response.data?.used_leads_count !== undefined
            ? response.data.used_leads_count
            : 0;
        let availableLeads =
          response.available_leads !== undefined
            ? response.available_leads
            : response.result?.available_leads !== undefined
            ? response.result.available_leads
            : response.data?.available_leads !== undefined
            ? response.data.available_leads
            : 0;
        let activeResponseSlots =
          response.active_response_slots !== undefined
            ? response.active_response_slots
            : response.result?.active_response_slots !== undefined
            ? response.result.active_response_slots
            : response.data?.active_response_slots !== undefined
            ? response.data.active_response_slots
            : 0;
        let availableResponseSlots =
          response.available_response_slots !== undefined
            ? response.available_response_slots
            : response.result?.available_response_slots !== undefined
            ? response.result.available_response_slots
            : response.data?.available_response_slots !== undefined
            ? response.data.available_response_slots
            : 0;
        
        // Старые поля для обратной совместимости (deprecated)
        let usedOrdersCount =
          response.used_orders_count ||
          response.result?.used_orders_count ||
          response.data?.used_orders_count ||
          usedLeadsCount || // Fallback на новое поле
          0;
        let usedContactsCount =
          response.used_contacts_count ||
          response.result?.used_contacts_count ||
          response.data?.used_contacts_count ||
          0;
        let remainingOrders =
          response.remaining_orders ||
          response.result?.remaining_orders ||
          response.data?.remaining_orders ||
          availableLeads || // Fallback на новое поле
          0;
        let remainingContacts =
          response.remaining_contacts ||
          response.result?.remaining_contacts ||
          response.data?.remaining_contacts ||
          availableResponseSlots || // Fallback на новое поле
          0;

        console.log('Subscription fields extracted:', {
          subscriptionStartedAt,
          subscriptionEndsAt,
          isActive,
          daysUntilExpiration,
          nextTariff,
          nextSubscriptionStartsAt,
          nextSubscriptionEndsAt,
        });

        const subscriptionData = {
          subscription: subscription || null,
          tariff: tariff || null, // ✅ Всегда показываем тариф (Free для неактивных)
          subscription_started_at: subscriptionStartedAt,
          subscription_ends_at: subscriptionEndsAt,
          is_active: isActive,
          days_until_expiration: daysUntilExpiration,
          // ⚠️ НОВАЯ ЛОГИКА: Данные об использовании лимитов
          used_leads_count: usedLeadsCount,
          available_leads: availableLeads,
          active_response_slots: activeResponseSlots,
          available_response_slots: availableResponseSlots,
          // Старые поля для обратной совместимости (deprecated)
          used_orders_count: usedOrdersCount,
          used_contacts_count: usedContactsCount,
          remaining_orders: remainingOrders,
          remaining_contacts: remainingContacts,
          // Данные о следующей подписке
          next_tariff: nextTariff,
          next_subscription_starts_at: nextSubscriptionStartsAt,
          next_subscription_ends_at: nextSubscriptionEndsAt,
        };

        console.log('=== 🔥 SUBSCRIPTION DATA TO DISPATCH 🔥 ===');
        console.log('Tariff name:', subscriptionData.tariff?.name);
        console.log('Is active:', subscriptionData.is_active);
        console.log('Full data:', JSON.stringify(subscriptionData, null, 2));
        console.log('=== END DISPATCH ===');

        // Диспатчим в Redux текущую подписку
        store.dispatch(setSubscription(subscriptionData));

        // 🔐 ЖЕЛЕЗОБЕТОННАЯ ФИКСАЦИЯ: Если подписка активна - сохраняем в AsyncStorage
        if (subscriptionData.is_active && subscriptionData.tariff?.name !== 'Free') {
          markSubscriptionActive().catch(err => {
            console.error('⚠️ Failed to mark subscription active:', err);
          });
        }

        return subscriptionData;
      } else {
        console.warn('Invalid current subscription response:', response);
        return {subscription: null, tariff: null};
      }
    } catch (error) {
      console.error('Error getting current subscription:', error);
      return {subscription: null, tariff: null};
    }
  },

  // Отменить подписку
  unsubscribe: async () => {
    try {
      const response = await retryApiCall(() =>
        unifiedApi.subscriptionsUnsubscribe(),
      );

      console.log('Unsubscribe response:', response);

      if (!response || !response.success) {
        throw new Error(response?.message || 'Failed to unsubscribe');
      }

      // После успешной отмены подписки, обновляем данные в Redux
      await subscriptionsService.getCurrentSubscription();

      return response;
    } catch (error) {
      console.error('Error unsubscribing:', error);
      throw error;
    }
  },

  // Оформить подписку на тариф
  checkout: async tariffId => {
    try {
      if (!tariffId || isNaN(parseInt(tariffId))) {
        throw new Error('Invalid tariff ID');
      }

      // Преобразуем tariffId в число, если он передан как строка
      const numericTariffId = parseInt(tariffId);

      const response = await retryApiCall(() =>
        unifiedApi.subscriptionsCheckout(numericTariffId),
      );

      console.log('Checkout response:', response);

      if (!response || !response.success) {
        // Используем сообщение от сервера для более понятной ошибки
        throw new Error(response?.message || 'Failed to create checkout');
      }

      // Для бесплатных тарифов может не быть checkout_url
      if (response.is_free) {
        // Для бесплатного тарифа обновляем подписку и возвращаем null (без перехода на оплату)
        await subscriptionsService.getCurrentSubscription();
        return null;
      }

      // Проверяем различные возможные пути к URL оплаты
      let checkoutUrl = response.checkout_url;

      if (!checkoutUrl && response.result) {
        checkoutUrl = response.result.checkout_url;
      } else if (!checkoutUrl && response.data) {
        checkoutUrl = response.data.checkout_url;
      }

      if (!checkoutUrl) {
        throw new Error('Checkout URL not found in response');
      }

      return checkoutUrl;
    } catch (error) {
      console.error('Error creating checkout:', error);
      throw error;
    }
  },

  // Оплата подписки с баланса кошелька
  payWithWallet: async tariffId => {
    try {
      console.log('Paying for tariff with wallet:', tariffId);

      const numericTariffId =
        typeof tariffId === 'string' ? parseInt(tariffId, 10) : tariffId;

      if (isNaN(numericTariffId)) {
        throw new Error('Invalid tariff ID');
      }

      const response = await retryApiCall(() =>
        unifiedApi.subscriptionPayFromWallet(numericTariffId),
      );

      console.log('Pay with wallet response:', response);

      if (!response || !response.success) {
        throw new Error(response?.message || 'Payment failed');
      }

      // Обновляем данные подписки
      await subscriptionsService.getCurrentSubscription();

      return {
        success: true,
        message: response.message || 'Payment successful',
      };
    } catch (error) {
      console.error('Error paying with wallet:', error);
      throw error;
    }
  },
};

export default subscriptionsService;
