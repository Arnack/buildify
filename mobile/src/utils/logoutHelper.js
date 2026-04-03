import AsyncStorage from '@react-native-async-storage/async-storage';
import {navigationRef} from '../services/RootNavigation';

/**
 * Централизованная функция для выхода из системы
 * Сбрасывает состояние Redux и переводит на экран Loading
 */
export const performLogout = async dispatch => {
  // 🔧 ОПТИМИЗАЦИЯ: Очищаем AsyncStorage от onboarding данных
  // Это предотвращает проблемы с fallback для новых пользователей
  try {
    await AsyncStorage.removeItem('hasCompletedOnboarding');
    console.log('✅ Logout: AsyncStorage onboarding data cleared');
  } catch (error) {
    console.error('⚠️ Logout: Failed to clear AsyncStorage:', error);
  }

  // Сбрасываем состояние auth
  dispatch({type: 'LOG_OUT'});

  // Переходим на экран Loading для правильной навигации
  if (navigationRef.isReady()) {
    navigationRef.reset({
      index: 0,
      routes: [{name: 'Loading'}],
    });
  }
};
