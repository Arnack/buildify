import {navigationRef} from '../services/RootNavigation';
import {store} from '../redux/store/dev';
import {AuthManager} from '../services/unified-api';

/**
 * Обработчик ошибок авторизации
 * Автоматически перенаправляет на экран авторизации при ошибках авторизации
 */
export const handleAuthError = (error) => {
  const status = error?.response?.status;
  const responseData = error?.response?.data;
  
  // Проверяем различные типы ошибок авторизации
  const is401 = status === 401;
  const is403 = status === 403;
  
  // Проверяем 400 ошибку с "Unauthenticated" - это означает что токен невалиден
  const isUnauthenticated400 = 
    status === 400 && 
    (responseData?.error === 'Unauthenticated.' ||
     responseData?.message === 'Unauthenticated.' ||
     responseData?.error === 'Unauthenticated' ||
     responseData?.message === 'Unauthenticated');
  
  // Проверяем 403 ошибку, которая связана с аутентификацией (токен недействителен)
  const isAuthenticationRelated403 = 
    is403 && 
    (responseData?.error === 'Unauthenticated.' ||
     responseData?.message === 'Unauthenticated.' ||
     responseData?.error === 'Unauthenticated' ||
     responseData?.message === 'Unauthenticated' ||
     // Также проверяем на стандартные сообщения об истечении токена
     responseData?.message?.includes('token') ||
     responseData?.error?.includes('token'));
  
  const isAuthError = is401 || isUnauthenticated400 || isAuthenticationRelated403;
  
  if (isAuthError) {
    console.log('Auth error detected, redirecting to login:', {
      status,
      url: error?.config?.url,
      message: responseData?.message || error?.message,
      errorType: responseData?.error
    });
    
    // Очищаем токен из AuthManager
    AuthManager.setToken(null);
    
    // Сбрасываем состояние auth в Redux
    store.dispatch({type: 'LOG_OUT'});
    
    // Перенаправляем на экран Loading (который покажет Auth если пользователь не залогинен)
    if (navigationRef.isReady()) {
      navigationRef.reset({
        index: 0,
        routes: [{name: 'Loading'}],
      });
    }
    
    return true; // Указываем, что ошибка была обработана
  }
  
  return false; // Ошибка не была обработана
};
