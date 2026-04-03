import AsyncStorage from '@react-native-async-storage/async-storage';

// Ключи для хранения прогресса онбординга
const FIRST_RESPONSE_KEY = '@worker_first_response_completed';
const LICENSE_VERIFIED_KEY = '@worker_license_verified';
const PORTFOLIO_ADDED_KEY = '@worker_portfolio_added';
const SUBSCRIPTION_ACTIVE_KEY = '@worker_subscription_active';
const ONBOARDING_COMPLETED_KEY = '@worker_onboarding_completed';

/**
 * Проверяет, был ли уже отправлен первый отклик
 * @returns {boolean} true если это первый отклик (ключа нет в AsyncStorage)
 */
export const checkIsFirstResponse = async () => {
  try {
    const value = await AsyncStorage.getItem(FIRST_RESPONSE_KEY);
    const isFirst = value === null;
    console.log('🔍 [checkIsFirstResponse] Checking:', {
      key: FIRST_RESPONSE_KEY,
      value,
      isFirstResponse: isFirst
    });
    return isFirst; // true если ключа нет (первый отклик)
  } catch (error) {
    console.error('Error checking first response:', error);
    return false;
  }
};

/**
 * Отмечает, что исполнитель отправил свой первый отклик на заказ
 * Используется для отслеживания прогресса онбординга
 */
export const markFirstResponseCompleted = async () => {
  try {
    await AsyncStorage.setItem(FIRST_RESPONSE_KEY, 'true');
    console.log('✅ [markFirstResponseCompleted] Saved to AsyncStorage:', {
      key: FIRST_RESPONSE_KEY,
      value: 'true'
    });
    
    // Проверяем что значение действительно сохранилось
    const verify = await AsyncStorage.getItem(FIRST_RESPONSE_KEY);
    console.log('🔍 [markFirstResponseCompleted] Verification read:', verify);
    
    return true;
  } catch (error) {
    console.error('❌ [markFirstResponseCompleted] Error:', error);
    return false;
  }
};

/**
 * Проверяет, был ли отправлен первый отклик
 */
export const checkFirstResponseCompleted = async () => {
  try {
    const status = await AsyncStorage.getItem(FIRST_RESPONSE_KEY);
    return status === 'true';
  } catch (error) {
    console.error('Error checking first response status:', error);
    return false;
  }
};

/**
 * Сбрасывает статус первого отклика (для тестирования)
 */
export const resetFirstResponseStatus = async () => {
  try {
    await AsyncStorage.removeItem(FIRST_RESPONSE_KEY);
    console.log('✅ First response status reset');
    return true;
  } catch (error) {
    console.error('Error resetting first response status:', error);
    return false;
  }
};

// ============================================
// 🔐 ЖЕЛЕЗОБЕТОННАЯ СИСТЕМА ФИКСАЦИИ ОНБОРДИНГА
// ============================================

/**
 * Отмечает, что лицензия верифицирована (шаг 1)
 */
export const markLicenseVerified = async () => {
  try {
    await AsyncStorage.setItem(LICENSE_VERIFIED_KEY, 'true');
    console.log('✅ [ONBOARDING] Step 1: License verified - SAVED to AsyncStorage');
    return true;
  } catch (error) {
    console.error('❌ [ONBOARDING] Error marking license verified:', error);
    return false;
  }
};

/**
 * Проверяет, верифицирована ли лицензия
 */
export const checkLicenseVerified = async () => {
  try {
    const status = await AsyncStorage.getItem(LICENSE_VERIFIED_KEY);
    return status === 'true';
  } catch (error) {
    console.error('Error checking license verified status:', error);
    return false;
  }
};

/**
 * Отмечает, что портфолио добавлено (шаг 2)
 */
export const markPortfolioAdded = async () => {
  try {
    await AsyncStorage.setItem(PORTFOLIO_ADDED_KEY, 'true');
    console.log('✅ [ONBOARDING] Step 2: Portfolio added - SAVED to AsyncStorage');
    return true;
  } catch (error) {
    console.error('❌ [ONBOARDING] Error marking portfolio added:', error);
    return false;
  }
};

/**
 * Проверяет, добавлено ли портфолио
 */
export const checkPortfolioAdded = async () => {
  try {
    const status = await AsyncStorage.getItem(PORTFOLIO_ADDED_KEY);
    return status === 'true';
  } catch (error) {
    console.error('Error checking portfolio added status:', error);
    return false;
  }
};

/**
 * Отмечает, что подписка активна (шаг 3)
 */
export const markSubscriptionActive = async () => {
  try {
    await AsyncStorage.setItem(SUBSCRIPTION_ACTIVE_KEY, 'true');
    console.log('✅ [ONBOARDING] Step 3: Subscription active - SAVED to AsyncStorage');
    return true;
  } catch (error) {
    console.error('❌ [ONBOARDING] Error marking subscription active:', error);
    return false;
  }
};

/**
 * Проверяет, активна ли подписка
 */
export const checkSubscriptionActive = async () => {
  try {
    const status = await AsyncStorage.getItem(SUBSCRIPTION_ACTIVE_KEY);
    return status === 'true';
  } catch (error) {
    console.error('Error checking subscription active status:', error);
    return false;
  }
};

/**
 * 🎯 УПРОЩЕННАЯ ПРОВЕРКА: Онбординг завершен?
 * 
 * НОВАЯ ЛОГИКА (19.11.2025):
 * - Проверяем ТОЛЬКО одно поле: userData.onboarding_completed
 * - Это поле устанавливается в базе данных при ПЕРВОМ отклике
 * - Если пользователь хотя бы раз откликнулся - онбординг считается завершенным НАВСЕГДА
 * - Даже если слетит подписка или лицензия - основной экран все равно показывается
 * 
 * ЕДИНСТВЕННЫЙ ИСТОЧНИК ИСТИНЫ: База данных (через userData из Redux)
 * 
 * @param {Object} userData - Данные пользователя из Redux (загружены с API)
 * @returns {Object} { allCompleted: boolean, steps: Object }
 */
export const checkAllOnboardingStepsCompleted = async (userData) => {
  try {
    console.log('🔍 [ONBOARDING] Checking onboarding status...');
    
    // ✅ ЕДИНСТВЕННАЯ ПРОВЕРКА: onboarding_completed из базы данных
    const allCompleted = userData?.onboarding_completed === true;
    
    // Дополнительная информация для отладки (не влияет на результат)
    const debugInfo = {
      verification_status: userData?.verification_status,
      portfolio_count: userData?.portfolio_count,
      onboarding_completed_at: userData?.onboarding_completed_at,
    };

    console.log('📊 [ONBOARDING] Simple Check Results:', {
      '=== USER DATA ===': '---',
      user_id: userData?.id,
      user_email: userData?.email,
      user_type: userData?.type,
      
      '=== ONBOARDING STATUS ===': '---',
      onboarding_completed: userData?.onboarding_completed,
      onboarding_completed_at: userData?.onboarding_completed_at,
      
      '=== DEBUG INFO (не влияет на результат) ===': '---',
      ...debugInfo,
      
      '=== FINAL RESULT ===': '---',
      ALL_STEPS_COMPLETED: allCompleted,
      decision: allCompleted ? '🎉 SHOW MainWorker2 (основной экран)' : '⏳ SHOW MainWorker (онбординг)',
    });

    return {
      allCompleted,
      steps: {
        // Для обратной совместимости возвращаем объект steps
        // Но теперь все шаги имеют одинаковое значение = onboarding_completed
        onboarding: allCompleted,
      },
    };
  } catch (error) {
    console.error('❌ [ONBOARDING] Error checking status:', error);
    // При ошибке показываем онбординг (безопасный fallback)
    return {
      allCompleted: false,
      steps: {
        onboarding: false,
      },
    };
  }
};

/**
 * 🔐 ПРИНУДИТЕЛЬНАЯ СИНХРОНИЗАЦИЯ: Обновляет AsyncStorage на основе Redux
 * Вызывается после каждого успешного шага для дублирования данных
 */
export const syncOnboardingProgress = async (userData, subscription) => {
  try {
    console.log('🔄 [ONBOARDING] Starting FORCED synchronization...');

    // Синхронизируем лицензию
    if (userData?.verification_status === 1) {
      await markLicenseVerified();
    }

    // Синхронизируем портфолио
    const hasPortfolio = 
      (userData?.portfolio_count || 0) > 0 ||
      (userData?.portfolios?.length || 0) > 0 ||
      (userData?.executor_portfolios?.length || 0) > 0;
    if (hasPortfolio) {
      await markPortfolioAdded();
    }

    // Синхронизируем подписку
    const hasSubscription =
      subscription?.is_active &&
      ((subscription?.tariff && subscription.tariff.name !== 'Free') ||
        (subscription?.subscription_ends_at && 
         new Date(subscription.subscription_ends_at) > new Date()));
    if (hasSubscription) {
      await markSubscriptionActive();
    }

    console.log('✅ [ONBOARDING] FORCED synchronization completed');
    return true;
  } catch (error) {
    console.error('❌ [ONBOARDING] Error during synchronization:', error);
    return false;
  }
};

/**
 * Полный сброс прогресса онбординга (для тестирования)
 */
export const resetAllOnboardingProgress = async () => {
  try {
    await AsyncStorage.multiRemove([
      FIRST_RESPONSE_KEY,
      LICENSE_VERIFIED_KEY,
      PORTFOLIO_ADDED_KEY,
      SUBSCRIPTION_ACTIVE_KEY,
      ONBOARDING_COMPLETED_KEY,
      'hasCompletedOnboarding', // ✅ LEGACY ключ - нужен для fallback в Loading.js
    ]);
    console.log('✅ [ONBOARDING] All progress reset (including legacy keys)');
    return true;
  } catch (error) {
    console.error('❌ [ONBOARDING] Error resetting progress:', error);
    return false;
  }
};
