import {useState, useEffect, useCallback} from 'react';
import {useSelector} from 'react-redux';
import {logger} from '../utils/logger';

// 🔧 ОПТИМИЗАЦИЯ: Больше НЕ используется в приложении
// Оставлен для обратной совместимости, если понадобится в будущем
// Теперь использует onboarding_completed из БД вместо AsyncStorage

export const useOnboarding = () => {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const auth = useSelector(state => state.auth);
  const userType = auth?.userData?.type || '0';

  // Проверяем, нужно ли показывать онбординг
  const checkOnboardingStatus = useCallback(async () => {
    try {
      logger.debug('useOnboarding: Checking onboarding status', {
        logged: auth.logged,
        userId: auth.userData?.id,
        onboarding_completed: auth.userData?.onboarding_completed,
      });

      if (!auth.logged) {
        logger.debug('useOnboarding: User not logged in, not showing onboarding');
        setIsLoading(false);
        return;
      }

      const userId = auth.userData?.id;
      if (!userId) {
        logger.debug('useOnboarding: No user ID, not showing onboarding');
        setIsLoading(false);
        return;
      }

      // 🔧 ОПТИМИЗАЦИЯ: Проверяем флаг из базы данных
      const completed = auth.userData?.onboarding_completed;
      
      logger.info('useOnboarding: Onboarding check result (from DB)', {
        userId,
        onboarding_completed: completed,
        willShowOnboarding: !completed,
      });

      if (!completed) {
        logger.info('useOnboarding: Showing onboarding for user', userId);
        setShowOnboarding(true);
      } else {
        logger.debug('useOnboarding: Onboarding already completed for user', userId);
      }
    } catch (error) {
      logger.error('Error checking onboarding status:', error);
    } finally {
      setIsLoading(false);
    }
  }, [auth.logged, auth.userData?.id, auth.userData?.onboarding_completed]);

  useEffect(() => {
    checkOnboardingStatus();
  }, [checkOnboardingStatus]);

  const completeOnboarding = async () => {
    try {
      // 🔧 ОПТИМИЗАЦИЯ: Онбординг завершается в БД при первом отклике
      // Эта функция больше ничего не делает, только скрывает модалку
      logger.info('useOnboarding: completeOnboarding called (no action needed)', {
        userId: auth.userData?.id,
      });
      setShowOnboarding(false);
    } catch (error) {
      logger.error('Error during onboarding completion:', error);
      setShowOnboarding(false);
    }
  };

  // Функция для сброса онбординга (для тестирования)
  const resetOnboarding = async () => {
    logger.warn('useOnboarding: resetOnboarding called - use backend endpoint instead', {
      userId: auth.userData?.id,
    });
    // 🔧 ОПТИМИЗАЦИЯ: Для сброса онбординга используйте backend endpoint
    // который обновит onboarding_completed в БД
  };

  return {
    showOnboarding,
    isLoading,
    userType,
    completeOnboarding,
    resetOnboarding,
  };
};

export default useOnboarding;
