import React, {useState, useEffect} from 'react';
import {View, ActivityIndicator, Animated, Image} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import {useDispatch} from 'react-redux';
import styles from '../styles';
import Text from '../components/Text';
import useLoading from '../hooks/useLoading';
import OnboardingModal from '../components/OnboardingModal';
import {subscriptionsService, api} from '../services'; // ✅ Добавлен импорт api
import {logger} from '../utils/logger'; // 🔧 ОПТИМИЗАЦИЯ: Добавлен импорт logger для мониторинга

// Универсальный компонент загрузки для использования в других местах
export function LoadingComponent({
  showLogo = false,
  showText = true,
  text = 'Loading...',
  style = {},
}) {
  return (
    <View style={[loadingStyles.simpleContainer, style]}>
      <View style={loadingStyles.simpleContent}>
        {showLogo && (
          <View style={loadingStyles.simpleLogoContainer}>
            <View style={loadingStyles.simpleLogoCircle}>
              <Text style={loadingStyles.simpleLogoText}>B</Text>
            </View>
          </View>
        )}

        <View style={loadingStyles.simpleLoadingContainer}>
          <ActivityIndicator size="large" color={styles.colors.primary} />
          {showText && (
            <Text style={loadingStyles.simpleLoadingText}>{text}</Text>
          )}
        </View>
      </View>
    </View>
  );
}

export default function Loading({navigation, route}) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [isFirstTime, setIsFirstTime] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));
  const {auth} = useLoading(navigation);
  const dispatch = useDispatch(); // ✅ Добавлен dispatch для обновления Redux

  // Анимация появления
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // 🔧 ОПТИМИЗАЦИЯ: Онбординг теперь контролируется через БД
  // Для тестирования используйте backend endpoint для сброса onboarding_completed

  // Проверяем статус авторизации и онбординга
  useEffect(() => {
    console.log('Loading: useEffect triggered', {
      authLogged: auth.logged,
      authPersist: auth._persist,
      rehydrated: auth._persist?.rehydrated,
    });

    // Таймаут для принудительного продолжения если гидратация зависла
    const fallbackTimeout = setTimeout(() => {
      console.log('Loading: Fallback timeout triggered, forcing continuation');
      setOnboardingChecked(true);
    }, 3000); // 3 секунды

    const checkAuthAndOnboardingStatus = async () => {
      try {
        // Небольшая задержка для завершения Redux операций
        await new Promise(resolve => setTimeout(resolve, 100));

        console.log('Loading: Starting auth and onboarding checks', {
          authLogged: auth.logged,
          authToken: auth.token,
          authUserData: auth.userData,
        });
        // Проверяем, был ли передан параметр для принудительного показа онбординга
        const forceShowOnboarding = route?.params?.showOnboarding;

        if (forceShowOnboarding) {
          // Если пришли с параметром showOnboarding - показываем онбординг для регистрации
          console.log('Loading: Force showing onboarding from params (registration flow)');
          setIsFirstTime(true); // Для регистрации всегда показываем полный флоу
          setShowOnboarding(true);
          setOnboardingChecked(true);
          return;
        }

        // 🔧 ОПТИМИЗАЦИЯ: Проверяем onboarding_completed из базы данных
        // Переменная определена здесь для использования в обоих блоках (auth/no auth)
        let hasAnyOnboarding = false;

        // ✅ Проверяем РЕАЛЬНУЮ авторизацию: logged = true И есть токен
        if (auth.logged && auth.token) {
          // ✅ ВРЕМЕННЫЙ FALLBACK для безопасности (удалить после 2 недель мониторинга)
          // ВАЖНО: Проверяем fallback ТОЛЬКО для авторизованных пользователей!
          const fallbackCheck = await AsyncStorage.getItem('hasCompletedOnboarding');
          
          if (auth.userData?.onboarding_completed) {
            // НОВАЯ ЛОГИКА: Проверяем флаг из базы данных
            hasAnyOnboarding = true;
            logger.info('✅ Onboarding check: Using DB flag', {
              user_id: auth.userData.id,
              onboarding_completed: auth.userData.onboarding_completed,
              source: 'database',
            });
          } else if (fallbackCheck) {
            // FALLBACK: Если в БД нет флага, но есть в AsyncStorage
            // Это защищает старых пользователей от повторного показа онбординга
            hasAnyOnboarding = true;
            logger.warn('⚠️ Onboarding fallback: Using AsyncStorage', {
              user_id: auth.userData?.id,
              fallbackCheck,
              source: 'asyncstorage_fallback',
            });
          } else {
            logger.info('❌ Onboarding not completed', {
              user_id: auth.userData?.id,
              onboarding_completed_db: auth.userData?.onboarding_completed,
              fallbackCheck,
            });
          }

          logger.optimization('LOADING_ONBOARDING_CHECK', {
            hasAnyOnboarding,
            authLogged: auth.logged,
            authToken: !!auth.token,
            userId: auth.userData?.id,
            onboardingCompletedDB: auth.userData?.onboarding_completed,
            fallbackUsed: !auth.userData?.onboarding_completed && !!fallbackCheck,
          });
          // Если пользователь залогинен - загружаем subscription И userData ПЕРЕД переходом
          console.log('Loading: User is logged in, fetching initial data...');
          
          // 🔧 ИСПРАВЛЕНИЕ: Убеждаемся что токен установлен в AuthManager
          // Это важно после регистрации, когда токен только что был добавлен в Redux
          const {setApiToken} = require('../services');
          setApiToken(auth.token);
          console.log('✅ Loading: Token set in AuthManager:', auth.token?.substring(0, 20) + '...');
          
          // ✅ Загружаем subscription И userData ПЕРЕД переходом на MainStack
          // Это гарантирует, что Redux будет содержать ПОЛНЫЕ данные (включая portfolios)
          // когда MainWorkerWrapper начнёт проверять статус онбординга
          try {
            // 1. Загружаем subscription
            await subscriptionsService.getCurrentSubscription();
            console.log('✅ Loading: Subscription loaded successfully');
            
            // 2. Загружаем полные данные пользователя (включая portfolios)
            const userResponse = await api.user.apiUserMe();
            if (userResponse.success) {
              const apiUserData = userResponse.user || userResponse.result?.user || userResponse.result;
              if (apiUserData) {
                console.log('✅ Loading: User data loaded, dispatching to Redux');
                console.log('✅ Loading: Has portfolios:', apiUserData.portfolios?.length || apiUserData.executor_portfolios?.length || 0);
                console.log('✅ Loading: User type:', apiUserData.type, 'typeof:', typeof apiUserData.type);
                
                // ✅ НОВАЯ ЛОГИКА: Проверяем роль менеджера (type = 3) и партнёра (type = 4)
                // Проверяем как число и как строку для совместимости
                if (apiUserData.type === 3 || apiUserData.type === '3') {
                  console.log('✅ Loading: Manager detected (type = 3), navigating to ManagerDashboard');
                  navigation.replace('ManagerDashboard');
                  setOnboardingChecked(true);
                  clearTimeout(fallbackTimeout);
                  return;
                }
                
                if (apiUserData.type === 4 || apiUserData.type === '4') {
                  console.log('✅ Loading: Partner detected (type = 4), navigating to PartnerDashboard');
                  navigation.replace('PartnerDashboard');
                  setOnboardingChecked(true);
                  clearTimeout(fallbackTimeout);
                  return;
                }
                
                dispatch({
                  type: 'SET_USERDATA',
                  payload: apiUserData,
                });
              }
            }
          } catch (error) {
            console.warn('⚠️ Loading: Failed to load initial data:', error);
            // Если ошибка 401 - токен невалидный, показываем онбординг
            if (error.response?.status === 401 || error.message?.includes('401')) {
              console.log('Loading: Token invalid, showing onboarding');
              setIsFirstTime(!hasAnyOnboarding);
              setShowOnboarding(true);
              setOnboardingChecked(true);
              clearTimeout(fallbackTimeout);
              return;
            }
            // Продолжаем даже если не удалось загрузить данные
            // MainWorkerWrapper покажет онбординг в этом случае
          }
          
          console.log('Loading: Navigating to MainStack');
          navigation.replace('MainStack');
        } else {
          // Если не залогинен - ВСЕГДА показываем онбординг
          // hasAnyOnboarding = false для неавторизованных (определено выше)
          logger.info('🔓 User not logged in: showing onboarding', {
            authLogged: auth.logged,
            authToken: !!auth.token,
          });
          setIsFirstTime(true); // Для неавторизованных всегда первый запуск
          setShowOnboarding(true);
        }
        setOnboardingChecked(true);
        clearTimeout(fallbackTimeout); // Очищаем таймаут при успешном завершении
      } catch (error) {
        console.error('Error checking auth and onboarding status:', error);
        // В случае ошибки показываем онбординг для безопасности и считаем первым запуском
        setIsFirstTime(true);
        setShowOnboarding(true);
        setOnboardingChecked(true);
        clearTimeout(fallbackTimeout); // Очищаем таймаут при ошибке
      }
    };

    checkAuthAndOnboardingStatus();

    // Очищаем таймаут при размонтировании компонента
    return () => clearTimeout(fallbackTimeout);
  }, [auth.logged, auth.token, navigation, route?.params?.showOnboarding]); // ✅ Используем auth.token вместо auth._persist

  const handleOnboardingComplete = async () => {
    try {
      // 🔧 ОПТИМИЗАЦИЯ: Больше НЕ используем AsyncStorage
      // Онбординг будет отмечен как завершенный в БД при первом отклике
      logger.info('🎯 Onboarding completed (unauth user)', {
        action: 'navigate_to_auth',
      });
      setShowOnboarding(false);
      // 🔥 ИЗМЕНЕНО: Сразу переходим к экрану авторизации (без Welcome экрана)
      navigation.replace('Auth', {fromOnboarding: true});
    } catch (error) {
      logger.error('Error during onboarding completion:', error);
      setShowOnboarding(false);
      navigation.replace('Auth', {fromOnboarding: true});
    }
  };

  const handleOnboardingCompleteToRegistration = async selectedRole => {
    try {
      // 🔧 ОПТИМИЗАЦИЯ: Больше НЕ используем AsyncStorage
      // Онбординг будет отмечен как завершенный в БД при первом отклике
      logger.info('🎯 Onboarding completed (unauth user) -> Registration', {
        action: 'navigate_to_register',
        selectedRole,
      });
      setShowOnboarding(false);
      // После завершения разрешений переходим к экрану регистрации
      navigation.replace('Register', {fromOnboarding: true, selectedRole});
    } catch (error) {
      logger.error(
        'Error during onboarding completion to registration:',
        error,
      );
      setShowOnboarding(false);
      navigation.replace('Register', {fromOnboarding: true, selectedRole});
    }
  };

  // Показываем красивый экран загрузки пока не проверили статус онбординга
  if (!onboardingChecked) {
    return <LoadingComponent showLogo={true} text="Loading..." />;
  }

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        backgroundColor: styles.colors.background,
      }}>
      {/* Показываем онбординг только при первом запуске */}
      <OnboardingModal
        visible={showOnboarding}
        userType="1" // Можно поменять на "0" для тестирования версии исполнителя
        isFirstTime={isFirstTime}
        onComplete={handleOnboardingComplete}
        onCompleteToRegistration={handleOnboardingCompleteToRegistration}
      />
    </View>
  );
}

const loadingStyles = {
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  content: {
    alignItems: 'center',
    zIndex: 10,
  },
  logoContainer: {
    marginBottom: 32,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  logoText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'Inter',
  },
  appName: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'Inter',
    marginBottom: 8,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    fontFamily: 'Inter',
    textAlign: 'center',
    marginBottom: 48,
  },
  loadingContainer: {
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontFamily: 'Inter',
    fontWeight: '500',
  },
  // Декоративные элементы
  decorativeCircle1: {
    position: 'absolute',
    top: 100,
    right: 50,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: 150,
    left: 30,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  decorativeCircle3: {
    position: 'absolute',
    top: 200,
    left: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  // Стили для универсального компонента
  simpleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: styles.colors.background,
  },
  simpleContent: {
    alignItems: 'center',
    gap: 24,
  },
  simpleLogoContainer: {
    marginBottom: 8,
  },
  simpleLogoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: styles.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  simpleLogoText: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 28,
    color: '#FFFFFF',
    fontFamily: 'Inter',
  },
  simpleLoadingContainer: {
    alignItems: 'center',
    gap: 12,
  },
  simpleLoadingText: {
    fontSize: styles.fonSize.md,
    fontWeight: '500',
    color: styles.colors.titles,
    fontFamily: 'Inter',
  },
};
