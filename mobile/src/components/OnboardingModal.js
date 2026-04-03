import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Modal,
  Dimensions,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  PermissionsAndroid,
  Alert,
  Linking,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  notifyError,
  notifyInfo,
  notifySuccess,
  notifyWarning,
  showConfirm,
} from '../services/notify';
import {useTranslation} from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Text from './Text';
import StandardButton from './StandardButton';
import RadioSelect from './RadioSelect';
import styles from '../styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import {useWelcomeScreen} from '../hooks/useWelcomeScreen';

const {width: screenWidth} = Dimensions.get('window');

const OnboardingModal = ({
  visible,
  userType,
  isFirstTime = true,
  onComplete,
  onCompleteToRegistration,
}) => {
  const {t, i18n} = useTranslation();
  const insets = useSafeAreaInsets(); // ✅ Вызываем ОДИН раз на верхнем уровне
  // 🔥 УПРОЩЕННАЯ ЛОГИКА: Всегда начинаем с welcome screen (там есть кнопка смены языка)
  const [showLanguageSelection, setShowLanguageSelection] = useState(false);
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(true);
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [showUserAgreement, setShowUserAgreement] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(
    i18n.language || 'en-US',
  ); // Текущий язык приложения
  
  // Получаем настройки приветственного экрана
  const {setting: welcomeSetting, loading: settingsLoading, error: settingsError} = useWelcomeScreen(selectedLanguage);
  
  // Состояния для карусели
  const [carouselItems, setCarouselItems] = useState([]);
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [isCarouselAutoPlaying, setIsCarouselAutoPlaying] = useState(true);
  const carouselIntervalRef = useRef(null);
  const carouselTranslateX = useRef(new Animated.Value(0)).current;
  
  // Логирование для отладки
  useEffect(() => {
    console.log('OnboardingModal - Welcome Settings:', {
      language: selectedLanguage,
      loading: settingsLoading,
      error: settingsError,
      setting: welcomeSetting,
      media_url: welcomeSetting?.media_url,
      media_type: welcomeSetting?.media_type,
    });
  }, [selectedLanguage, settingsLoading, settingsError, welcomeSetting]);

  // Загружаем карусель из настроек
  useEffect(() => {
    if (welcomeSetting && welcomeSetting.carousel && Array.isArray(welcomeSetting.carousel)) {
      console.log('Loading carousel items:', welcomeSetting.carousel);
      setCarouselItems(welcomeSetting.carousel);
      setCurrentCarouselIndex(0);
      carouselTranslateX.setValue(0); // Сбрасываем позицию
    } else {
      // Если нет карусели, создаем один элемент из основных настроек
      if (welcomeSetting && welcomeSetting.media_url) {
        setCarouselItems([{
          title: welcomeSetting.title,
          description: welcomeSetting.description,
          media_url: welcomeSetting.media_url,
          media_type: welcomeSetting.media_type,
        }]);
        setCurrentCarouselIndex(0);
        carouselTranslateX.setValue(0);
      } else {
        setCarouselItems([]);
      }
    }
  }, [welcomeSetting, carouselTranslateX]);

  // Автоматическое переключение карусели
  useEffect(() => {
    if (carouselItems.length > 1 && isCarouselAutoPlaying && visible) {
      // Очищаем предыдущий интервал
      if (carouselIntervalRef.current) {
        clearInterval(carouselIntervalRef.current);
      }
      
      // Устанавливаем новый интервал (переключение каждые 5 секунд)
      carouselIntervalRef.current = setInterval(() => {
        setCurrentCarouselIndex((prevIndex) => {
          const newIndex = (prevIndex + 1) % carouselItems.length;
          animateToSlide(newIndex, prevIndex);
          return newIndex;
        });
      }, 5000);
    } else {
      // Очищаем интервал если карусель не активна
      if (carouselIntervalRef.current) {
        clearInterval(carouselIntervalRef.current);
        carouselIntervalRef.current = null;
      }
    }

    // Очистка при размонтировании
    return () => {
      if (carouselIntervalRef.current) {
        clearInterval(carouselIntervalRef.current);
        carouselIntervalRef.current = null;
      }
    };
  }, [carouselItems.length, isCarouselAutoPlaying, visible]);

  // Останавливаем автопрокрутку при взаимодействии пользователя
  const handleCarouselInteraction = () => {
    setIsCarouselAutoPlaying(false);
    // Перезапускаем автопрокрутку через 5 секунд после взаимодействия
    setTimeout(() => {
      setIsCarouselAutoPlaying(true);
    }, 5000);
  };

  // Функция для преобразования URL изображения для React Native
  const formatImageUrl = (url) => {
    if (!url) return null;
    
    // Всегда возвращаем объект с uri — изображения приходят с сервера
    return {uri: url};
  };

  // Анимированное переключение слайдов
  const animateToSlide = (newIndex, prevIndex) => {
    // Если переходим с последнего на первый (infinite loop)
    if (prevIndex === carouselItems.length - 1 && newIndex === 0) {
      // Анимируем до "виртуального" следующего слайда
      Animated.timing(carouselTranslateX, {
        toValue: -carouselItems.length * screenWidth,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        // После завершения анимации мгновенно перемещаемся на первый слайд
        carouselTranslateX.setValue(0);
      });
    } else {
      // Обычная анимация
      Animated.timing(carouselTranslateX, {
        toValue: -newIndex * screenWidth,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  };
  
  // Для повторного входа соглашения уже приняты
  const [agreedToTerms, setAgreedToTerms] = useState(!isFirstTime);

  // Состояния для разрешений
  const [permissionsStatus, setPermissionsStatus] = useState({
    camera: 'not-requested', // 'not-requested', 'granted', 'denied'
    notifications: 'not-requested',
    location: 'not-requested',
  });
  const [requestingPermissions, setRequestingPermissions] = useState(false);
  
  // Состояние для кастомной модалки результатов разрешений
  const [permissionsResultModal, setPermissionsResultModal] = useState({
    visible: false,
    type: 'partial', // 'partial', 'none', 'all'
    grantedPermissions: [],
  });

  // Состояния для экранов заказчика и исполнителя
  const [showCustomerSteps, setShowCustomerSteps] = useState(false); // Показывать шаги заказчика (3 экрана про функции)
  const [showPerformerBenefitsSteps, setShowPerformerBenefitsSteps] = useState(false); // Показывать преимущества для исполнителя (3 экрана про преимущества)
  const [showPermissions, setShowPermissions] = useState(false); // Показывать страницу доступов
  const [currentStep, setCurrentStep] = useState(0); // 0, 1, 2 для шагов
  const currentStepRef = useRef(0); // Ref для актуального значения currentStep
  const targetStepRef = useRef(0); // Ref для целевого шага (куда анимируем)
  const agreementTranslateY = useRef(new Animated.Value(0)).current;
  const slideAnimation = useRef(new Animated.Value(0)).current;

  // Инициализация выбранного языка при открытии
  useEffect(() => {
    if (visible) {
      // Устанавливаем текущий язык приложения как выбранный
      const currentLanguage = i18n.language || 'en-US';
      setSelectedLanguage(currentLanguage);
    }
  }, [visible, i18n.language]);

  // Опции языков: только английский и арабский
  const languageOptions = [
    {key: 'en-US', value: 'English'}, // Английский
    {key: 'ar-SA', value: 'العربية'}, // Арабский
  ];

  // Функция для изменения языка
  const changeLanguage = async languageCode => {
    try {
      await i18n.changeLanguage(languageCode);
      await AsyncStorage.setItem('language', languageCode);
      setSelectedLanguage(languageCode);
    } catch (error) {
      console.error('Error changing language:', error);
    }
  };

  // Функция для продолжения с страницы выбора языка
  const proceedFromLanguageSelection = () => {
    setShowLanguageSelection(false);
    // Возвращаемся к экрану приветствия
    setShowWelcomeScreen(true);
  };

  // Функция для продолжения с экрана приветствия
  const proceedFromWelcomeScreen = () => {
    setShowWelcomeScreen(false);
    setShowRoleSelection(true); // Переходим к экрану выбора роли
  };

  // Функции для открытия экранов соглашений
  const openUserAgreement = () => {
    setShowUserAgreement(true);
  };

  const openPrivacyPolicy = () => {
    setShowPrivacyPolicy(true);
  };

  const goBackToWelcome = () => {
    setShowUserAgreement(false);
    setShowPrivacyPolicy(false);
  };

  // Функции для управления экраном выбора роли
  const [selectedRole, setSelectedRole] = useState('1'); // По умолчанию выбран заказчик

  const goBackToWelcome2 = () => {
    setShowRoleSelection(false);
    setShowWelcomeScreen(true);
  };

  const selectRole = roleType => {
    setSelectedRole(roleType);
  };

  const proceedWithRole = () => {
    console.log('🔍 proceedWithRole called:', {
      selectedRole,
      showPerformerBenefitsSteps,
      showCustomerSteps,
      showPermissions,
    });

    if (selectedRole) {
      // 🔥 УПРОЩЕННАЯ ЛОГИКА: Всегда показываем экраны с преимуществами для регистрации
      // Пользователь регистрируется только 1 раз, поэтому isFirstTime не нужен
      
      if (selectedRole === '1') {
        // Для заказчика показываем дополнительные экраны
        console.log('👤 Customer selected - showing customer steps');
        setShowRoleSelection(false);
        setCurrentStep(0);
        currentStepRef.current = 0;
        targetStepRef.current = 0;
        slideAnimation.setValue(0);
        setShowCustomerSteps(true);
      } else if (selectedRole === '0') {
        // Для исполнителя СНАЧАЛА показываем экраны с преимуществами
        console.log('🔨 Performer selected - showing BENEFITS steps');
        setShowRoleSelection(false);
        setCurrentStep(0);
        currentStepRef.current = 0;
        targetStepRef.current = 0;
        slideAnimation.setValue(0);
        setShowPerformerBenefitsSteps(true);
        console.log('✅ setShowPerformerBenefitsSteps(true) called');
      } else if (selectedRole === '2') {
        // Для посредника сразу переходим к разрешениям
        console.log('🤝 Mediator selected - going to permissions');
        setShowRoleSelection(false);
        setShowPermissions(true);
      } else {
        console.log('❓ Unknown role - calling onComplete');
        onComplete();
      }
    }
  };

  // Функции навигации для экранов заказчика
  const animateToStep = stepIndex => {
    console.log(
      'animateToStep called with:',
      stepIndex,
      'currentStep:',
      currentStep,
      'currentStepRef:',
      currentStepRef.current,
    );

    // Останавливаем предыдущую анимацию
    slideAnimation.stopAnimation();

    // Устанавливаем целевой шаг сразу
    targetStepRef.current = stepIndex;

    Animated.timing(slideAnimation, {
      toValue: -stepIndex * screenWidth,
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      console.log('Animation completed to step:', stepIndex);
      currentStepRef.current = stepIndex;
      setCurrentStep(stepIndex);
    });
  };

  const completeCustomerOnboarding = () => {
    setShowCustomerSteps(false);
    setShowPermissions(true);
  };

  // Функции для запроса разрешений (временная реализация)
  const requestCameraPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: t('Camera Permission'),
            message: t(
              'This app needs camera access to take photos for your orders',
            ),
            buttonNeutral: t('Ask Me Later'),
            buttonNegative: t('Cancel'),
            buttonPositive: t('OK'),
          },
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        // На iOS показываем сообщение, что разрешение будет запрошено при использовании
        return true;
      }
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      return false;
    }
  };

  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: t('Location Permission'),
            message: t(
              'This app needs location access to show you relevant nearby orders',
            ),
            buttonNeutral: t('Ask Me Later'),
            buttonNegative: t('Cancel'),
            buttonPositive: t('OK'),
          },
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        // На iOS показываем сообщение, что разрешение будет запрошено при использовании
        return true;
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      return false;
    }
  };

  const requestNotificationsPermission = async () => {
    try {
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: t('Notifications Permission'),
            message: t(
              'This app needs notification access to inform you about important updates',
            ),
            buttonNeutral: t('Ask Me Later'),
            buttonNegative: t('Cancel'),
            buttonPositive: t('OK'),
          },
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        // На iOS и старых версиях Android возвращаем true
        return true;
      }
    } catch (error) {
      console.error('Error requesting notifications permission:', error);
      return false;
    }
  };

  const requestAllPermissions = async () => {
    setRequestingPermissions(true);

    try {
      // Запрашиваем разрешения по очереди
      const cameraGranted = await requestCameraPermission();
      setPermissionsStatus(prev => ({
        ...prev,
        camera: cameraGranted ? 'granted' : 'denied',
      }));

      const locationGranted = await requestLocationPermission();
      setPermissionsStatus(prev => ({
        ...prev,
        location: locationGranted ? 'granted' : 'denied',
      }));

      const notificationsGranted = await requestNotificationsPermission();
      setPermissionsStatus(prev => ({
        ...prev,
        notifications: notificationsGranted ? 'granted' : 'denied',
      }));

      // Показываем результат
      const allGranted =
        cameraGranted && locationGranted && notificationsGranted;
      const someGranted =
        cameraGranted || locationGranted || notificationsGranted;

      // Небольшая задержка для лучшего UX
      setTimeout(() => {
        if (Platform.OS === 'ios') {
          // На iOS показываем информационное сообщение
          Alert.alert(
            t('Permissions Setup'),
            t(
              'Permissions will be requested when you first use each feature. You can manage them later in Settings > Buildify.',
            ),
            [{text: t('OK'), onPress: () => completeToRegistration()}],
          );
        } else {
          // На Android показываем результаты запроса разрешений
          if (allGranted) {
            notifySuccess(
              t('Success'),
              t('All permissions granted! You can now use all app features.'),
              {onPress: () => completeToRegistration()},
            );
          } else if (someGranted) {
            const grantedList = [];
            if (cameraGranted) grantedList.push(t('Camera'));
            if (locationGranted) grantedList.push(t('Location'));
            if (notificationsGranted) grantedList.push(t('Notifications'));
            
            // Показываем кастомную модалку
            setPermissionsResultModal({
              visible: true,
              type: 'partial',
              grantedPermissions: grantedList,
            });
          } else {
            // Показываем кастомную модалку
            setPermissionsResultModal({
              visible: true,
              type: 'none',
              grantedPermissions: [],
            });
          }
        }
      }, 500);
    } catch (error) {
      console.error('Error requesting permissions:', error);
      notifyError(
        t('Error'),
        t(
          'Something went wrong while requesting permissions. Please try again.',
        ),
        {onPress: () => completeToRegistration()},
      );
    } finally {
      setRequestingPermissions(false);
    }
  };

  const completePermissions = () => {
    requestAllPermissions();
  };

  // Функция для завершения онбординга с переходом к регистрации
  const completeToRegistration = async () => {
    // 🔧 ОПТИМИЗАЦИЯ: НЕ записываем в AsyncStorage для неавторизованных пользователей
    // Онбординг будет отмечен в БД при первом отклике после регистрации
    // (удалено: await AsyncStorage.setItem('hasCompletedOnboarding', 'true'))

    if (onCompleteToRegistration) {
      onCompleteToRegistration(selectedRole);
    } else {
      onComplete();
    }
  };

  const goBackToRoleSelection = () => {
    setShowCustomerSteps(false);
    setShowPerformerBenefitsSteps(false);
    setShowPermissions(false);
    setShowRoleSelection(true);
    setCurrentStep(0);
    currentStepRef.current = 0;
    targetStepRef.current = 0;
    slideAnimation.setValue(0);
    // Сбрасываем состояния разрешений
    setPermissionsStatus({
      camera: 'not-requested',
      notifications: 'not-requested',
      location: 'not-requested',
    });
    setRequestingPermissions(false);
  };

  // Инициализация анимации только при первом показе
  React.useEffect(() => {
    if ((showCustomerSteps || showPerformerBenefitsSteps) && currentStep === 0) {
      slideAnimation.setValue(0);
      currentStepRef.current = 0;
      targetStepRef.current = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCustomerSteps, showPerformerBenefitsSteps]);

  // PanResponder для свайпов на картинке
  const imageSwipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderGrant: () => {
        // Запоминаем текущее значение анимации
        slideAnimation.stopAnimation();
      },
      onPanResponderMove: (evt, gestureState) => {
        // Двигаем картинки в реальном времени
        const currentOffset = -targetStepRef.current * screenWidth;
        let newValue = currentOffset + gestureState.dx;

        // Ограничиваем границы
        const minValue = -2 * screenWidth; // максимум влево (третий экран)
        const maxValue = 0; // максимум вправо (первый экран)

        newValue = Math.max(minValue, Math.min(maxValue, newValue));
        slideAnimation.setValue(newValue);
      },
      onPanResponderRelease: (evt, gestureState) => {
        const swipeThreshold = 50;
        const velocityThreshold = 0.3;
        const actualCurrentStep = targetStepRef.current;

        console.log('PanResponder Release:', {
          dx: gestureState.dx,
          vx: gestureState.vx,
          currentStep: actualCurrentStep,
          targetStep: targetStepRef.current,
        });

        // Свайп влево - следующий экран
        if (
          gestureState.dx < -swipeThreshold ||
          gestureState.vx < -velocityThreshold
        ) {
          console.log('Swiping left from step:', actualCurrentStep);
          if (actualCurrentStep < 2) {
            animateToStep(actualCurrentStep + 1);
          } else {
            // Возвращаем на место если на последнем шаге
            animateToStep(actualCurrentStep);
          }
        }
        // Свайп вправо - предыдущий экран
        else if (
          gestureState.dx > swipeThreshold ||
          gestureState.vx > velocityThreshold
        ) {
          console.log('Swiping right from step:', actualCurrentStep);
          if (actualCurrentStep > 0) {
            animateToStep(actualCurrentStep - 1);
          } else {
            // Возвращаем на место если на первом шаге
            animateToStep(actualCurrentStep);
          }
        } else {
          console.log('Return to current position:', actualCurrentStep);
          // Возвращаем на текущую позицию
          animateToStep(actualCurrentStep);
        }
      },
      onPanResponderTerminate: () => {
        animateToStep(targetStepRef.current);
      },
    }),
  ).current;

  // Отдельный PanResponder для индикатора свайпа
  const swipeIndicatorPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        // Активируем при любом движении на индикаторе
        return Math.abs(gestureState.dy) > 2;
      },
      onPanResponderGrant: () => {
        agreementTranslateY.setOffset(0);
        agreementTranslateY.setValue(0);
      },
      onPanResponderMove: (evt, gestureState) => {
        // Анимация движения панели (только вниз)
        if (gestureState.dy > 0) {
          // Ограничиваем движение для лучшего UX
          const translateValue = Math.min(gestureState.dy, 200);
          agreementTranslateY.setValue(translateValue);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        // Если свайп вниз достаточно длинный - закрываем с анимацией
        if (gestureState.dy > 100 || gestureState.vy > 0.5) {
          // Анимация закрытия
          Animated.timing(agreementTranslateY, {
            toValue: 400,
            duration: 300,
            useNativeDriver: false, // Исправлено: false для translateY
          }).start(() => {
            agreementTranslateY.setValue(0);
            goBackToWelcome();
          });
        } else {
          // Возвращаем в исходное положение
          Animated.spring(agreementTranslateY, {
            toValue: 0,
            useNativeDriver: false, // Исправлено: false для translateY
            tension: 100,
            friction: 8,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        // Возвращаем в исходное положение при прерывании
        Animated.spring(agreementTranslateY, {
          toValue: 0,
          useNativeDriver: false, // Исправлено: false для translateY
        }).start();
      },
    }),
  ).current;

  // PanResponder для свайпов карусели
  const carouselSwipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderGrant: () => {
        // Останавливаем автопрокрутку при начале взаимодействия
        handleCarouselInteraction();
      },
      onPanResponderMove: (evt, gestureState) => {
        // Можно добавить визуальную обратную связь при движении
      },
      onPanResponderRelease: (evt, gestureState) => {
        const swipeThreshold = 50;
        const velocityThreshold = 0.3;

        // Свайп влево - следующий слайд
        if (
          gestureState.dx < -swipeThreshold ||
          gestureState.vx < -velocityThreshold
        ) {
          if (carouselItems.length > 1) {
            setCurrentCarouselIndex((prevIndex) => {
              const newIndex = (prevIndex + 1) % carouselItems.length;
              animateToSlide(newIndex, prevIndex);
              return newIndex;
            });
          }
        }
        // Свайп вправо - предыдущий слайд
        else if (
          gestureState.dx > swipeThreshold ||
          gestureState.vx > velocityThreshold
        ) {
          if (carouselItems.length > 1) {
            setCurrentCarouselIndex((prevIndex) => {
              const newIndex = prevIndex === 0 ? carouselItems.length - 1 : prevIndex - 1;
              animateToSlide(newIndex, prevIndex);
              return newIndex;
            });
          }
        }
      },
    }),
  ).current;

  if (!visible) return null;

  // Функция рендера полноэкранной карусели
  const renderFullScreenCarousel = () => {
    // Для step screens используем их собственный рендеринг
    if (showCustomerSteps || showPerformerBenefitsSteps) {
      return null;
    }

    if (settingsLoading) {
      return (
        <View style={onboardingStyles.carouselContainer}>
          <View style={onboardingStyles.backgroundImagePlaceholder}>
            <Text style={onboardingStyles.loadingText}>Loading...</Text>
          </View>
        </View>
      );
    }
    
    // Если есть карусель, показываем её
    if (carouselItems.length > 0) {
      const currentItem = carouselItems[currentCarouselIndex];
      console.log('Rendering carousel:', currentCarouselIndex, 'of', carouselItems.length);
      
      // Создаем массив слайдов с дублированным первым элементом в конце для infinite loop
      const slidesWithLoop = [...carouselItems, carouselItems[0]];
      
      return (
        <View style={onboardingStyles.carouselContainer}>
          <View 
            style={onboardingStyles.carouselBackground}
            {...carouselSwipeResponder.panHandlers}
          >
            {/* Контейнер с всеми слайдами + дубликат первого */}
            <Animated.View 
              style={[
                onboardingStyles.carouselSlidesContainer,
                {
                  transform: [{translateX: carouselTranslateX}],
                  width: screenWidth * slidesWithLoop.length,
                }
              ]}
            >
              {slidesWithLoop.map((item, index) => {
                const rawImageUrl = item.image_url || item.media_url;
                const imageUrl = formatImageUrl(rawImageUrl);
                const isOriginalSlide = index < carouselItems.length;
                const originalIndex = index % carouselItems.length;
                
                return (
                  <View key={`slide-${index}`} style={onboardingStyles.carouselSlide}>
                    {item.media_type === 'video' ? (
                      <Video
                        source={typeof imageUrl === 'object' ? imageUrl : {uri: imageUrl}}
                        style={onboardingStyles.fullScreenBackgroundImage}
                        resizeMode="cover"
                        repeat={true}
                        muted={true}
                        paused={originalIndex !== currentCarouselIndex}
                        onError={(error) => {
                          console.error('Carousel video loading error:', error);
                        }}
                      />
                    ) : (
                      <Image
                        source={typeof imageUrl === 'number' ? imageUrl : (typeof imageUrl === 'object' ? imageUrl : {uri: imageUrl})}
                        style={onboardingStyles.fullScreenBackgroundImage}
                        resizeMode="cover"
                        onError={(error) => {
                          console.error('Carousel image loading error:', error, imageUrl);
                        }}
                        onLoad={() => {
                          console.log('Carousel image loaded:', index, imageUrl);
                        }}
                      />
                    )}
                  </View>
                );
              })}
            </Animated.View>
            
            {/* Градиентный оверлей для лучшей читаемости текста */}
            <View style={onboardingStyles.gradientOverlay} />
            
            {/* Контент поверх изображения */}
            <View style={onboardingStyles.carouselContent}>
              {!showWelcomeScreen && (
                <>
                  <Text style={onboardingStyles.carouselTitle}>
                    {showLanguageSelection 
                      ? t('Choose Language')
                      : showRoleSelection
                        ? t('Choose Your Role')
                        : showPermissions
                          ? t('Permissions')
                          : ''
                    }
                  </Text>
                  <Text style={onboardingStyles.carouselDescription}>
                    {showLanguageSelection 
                      ? t('Select your preferred language')
                      : showRoleSelection
                        ? t('Choose how you want to use Buildlify')
                        : showPermissions
                          ? t('We need some permissions to provide you with the best experience')
                          : ''
                    }
                  </Text>
                </>
              )}
            </View>
          </View>
          
          {/* Индикаторы карусели */}
          {carouselItems.length > 1 && (
            <View style={onboardingStyles.carouselIndicators}>
              {carouselItems.map((_, index) => (
                <View
                  key={index}
                  style={[
                    onboardingStyles.carouselIndicator,
                    index === currentCarouselIndex && onboardingStyles.carouselIndicatorActive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>
      );
    }
    
    // Fallback на старое поведение (единое изображение)
    if (welcomeSetting && welcomeSetting.media_url) {
      return (
        <View style={onboardingStyles.carouselContainer}>
          <View style={onboardingStyles.carouselBackground}>
            {welcomeSetting.media_type === 'video' ? (
              <Video
                source={{uri: welcomeSetting.media_url}}
                style={onboardingStyles.fullScreenBackgroundImage}
                resizeMode="cover"
                repeat={true}
                muted={true}
                paused={false}
                onError={(error) => {
                  console.error('Video loading error:', error);
                }}
              />
            ) : (
              <Image
                source={{uri: welcomeSetting.media_url}}
                style={onboardingStyles.fullScreenBackgroundImage}
                resizeMode="cover"
                onError={(error) => {
                  console.error('Image loading error:', error);
                }}
                onLoad={() => {
                  console.log('Image loaded successfully:', welcomeSetting.media_url);
                }}
              />
            )}
            
            {/* Градиентный оверлей */}
            <View style={onboardingStyles.gradientOverlay} />
            
            {/* Контент поверх изображения */}
            <View style={onboardingStyles.carouselContent}>
              {!showWelcomeScreen && (
                <>
                  <Text style={onboardingStyles.carouselTitle}>
                    {showLanguageSelection 
                      ? t('Choose Language')
                      : showRoleSelection
                        ? t('Choose Your Role')
                        : showPermissions
                          ? t('Permissions')
                          : ''
                    }
                  </Text>
                  <Text style={onboardingStyles.carouselDescription}>
                    {showLanguageSelection 
                      ? t('Select your preferred language')
                      : showRoleSelection
                        ? t('Choose how you want to use Buildlify')
                        : showPermissions
                          ? t('We need some permissions to provide you with the best experience')
                          : ''
                    }
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      );
    }
    
    // Дефолтное изображение
    return (
      <View style={onboardingStyles.carouselContainer}>
        <View style={onboardingStyles.carouselBackground}>
          <Image
            source={require('../images/worker.png')}
            style={onboardingStyles.fullScreenBackgroundImage}
            resizeMode="cover"
          />
          <View style={onboardingStyles.gradientOverlay} />
          
          {/* Контент поверх изображения */}
          <View style={onboardingStyles.carouselContent}>
            {!showWelcomeScreen && (
              <>
                <Text style={onboardingStyles.carouselTitle}>
                  {showLanguageSelection 
                    ? t('Choose Language')
                    : showRoleSelection
                      ? t('Choose Your Role')
                      : showPermissions
                        ? t('Permissions')
                        : ''
                  }
                </Text>
                <Text style={onboardingStyles.carouselDescription}>
                  {showLanguageSelection 
                    ? t('Select your preferred language')
                    : showRoleSelection
                      ? t('Choose how you want to use Buildlify')
                      : showPermissions
                        ? t('We need some permissions to provide you with the best experience')
                        : ''
                  }
                </Text>
              </>
            )}
          </View>
        </View>
      </View>
    );
  };

  // Функция рендера шагов заказчика
  const renderCustomerSteps = () => {
    console.log('🎨 renderCustomerSteps called! currentStep:', currentStep);
    const stepData = [
      {
        title: t('Only verified professionals with licenses'),
        description: t(
          'Every contractor is verified and licensed in Dubai. Real portfolios, real reviews, real quality. Your home deserves the best.',
        ),
        icon: '✅',
        iconBg: '#10B981',
        gradient: ['#10B981', '#059669'],
        buttonText: t('Next'),
        onPress: () => animateToStep(1),
      },
      {
        title: t('AI shows results before renovation starts'),
        description: t(
          'Generate stunning interior designs in minutes. See your dream space before any work begins. Make confident decisions.',
        ),
        icon: '🛋️',
        iconBg: '#8B5CF6',
        gradient: ['#8B5CF6', '#7C3AED'],
        buttonText: t('Next'),
        onPress: () => animateToStep(2),
      },
      {
        title: t('Compare 10+ offers in 5 minutes'),
        description: t(
          'Post once, receive multiple bids. Compare prices, portfolios, and reviews. Choose the perfect match for your project and budget.',
        ),
        icon: '⚡',
        iconBg: '#F59E0B',
        gradient: ['#F59E0B', '#D97706'],
        buttonText: t('Get Started'),
        onPress: completeCustomerOnboarding,
      },
    ];

    const currentStepData = stepData[currentStep];

    return (
      <>
          {/* Хедер */}
          <View style={onboardingStyles.stepHeader}>
            <View style={onboardingStyles.stepHeaderContent}>
              <TouchableOpacity
                style={onboardingStyles.stepBackButton}
                onPress={goBackToRoleSelection}>
                <View style={onboardingStyles.stepBackButtonInner}>
                  <Ionicons name="arrow-back" size={14} color="#323232" />
                </View>
              </TouchableOpacity>
            </View>
            <View style={onboardingStyles.stepHeaderDivider} />
          </View>

          {/* Контейнер с анимированными изображениями */}
          <View style={onboardingStyles.stepImageFrame}>
            <Animated.View
              style={[
                onboardingStyles.stepImagesContainer,
                {transform: [{translateX: slideAnimation}]},
              ]}
              {...imageSwipeResponder.panHandlers}>
              {stepData.map((step, index) => (
                <View key={index} style={onboardingStyles.stepSlide}>
                  <LinearGradient
                    colors={step.gradient}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    style={onboardingStyles.stepBenefitContainer}>
                    {/* Декоративные круги для глубины */}
                    <View style={[onboardingStyles.decorativeCircleLarge, {backgroundColor: 'rgba(255, 255, 255, 0.1)'}]} />
                    <View style={[onboardingStyles.decorativeCircleMedium, {backgroundColor: 'rgba(255, 255, 255, 0.08)'}]} />
                    <View style={[onboardingStyles.decorativeCircleSmall, {backgroundColor: 'rgba(255, 255, 255, 0.12)'}]} />
                    
                    {/* Центральная иконка */}
                    <View style={onboardingStyles.benefitIconContainer}>
                      <View style={[onboardingStyles.benefitIconBg, {backgroundColor: 'rgba(255, 255, 255, 0.25)'}]}>
                        {step.logo ? (
                          <Image
                            source={step.logo}
                            style={onboardingStyles.benefitLogoImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={onboardingStyles.benefitIcon}>{step.icon}</Text>
                        )}
                      </View>
                    </View>
                  </LinearGradient>
                </View>
              ))}
            </Animated.View>
          </View>

          {/* Нижняя панель с контентом */}
          <View style={onboardingStyles.stepBottomPanel}>
            {/* Контент */}
            <View style={onboardingStyles.stepContentContainer}>
              <Text style={onboardingStyles.stepTitleText}>
                {currentStepData.title}
              </Text>
              <Text style={onboardingStyles.stepDescriptionText}>
                {currentStepData.description}
              </Text>
            </View>

            {/* Нижний контейнер с кнопкой и индикаторами */}
            <View style={onboardingStyles.stepBottomContainer}>
              <TouchableOpacity
                style={onboardingStyles.stepPrimaryButton}
                onPress={currentStepData.onPress}>
                <Text style={onboardingStyles.stepPrimaryButtonText}>
                  {currentStepData.buttonText}
                </Text>
              </TouchableOpacity>

              <View style={onboardingStyles.stepIndicatorsContainer}>
                {stepData.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      index === currentStep
                        ? onboardingStyles.stepActiveIndicator
                        : onboardingStyles.stepInactiveIndicator,
                    ]}
                    onPress={() => animateToStep(index)}
                  />
                ))}
              </View>
            </View>
          </View>
      </>
    );
  };

  // 🔥 НОВАЯ ФУНКЦИЯ: Рендер экранов с преимуществами для исполнителя
  const renderPerformerBenefitsSteps = () => {
    console.log('🎨 renderPerformerBenefitsSteps called! currentStep:', currentStep);
    const stepData = [
      {
        title: t('Get clients while others wait for calls'),
        description: t(
          'Access hundreds of verified orders daily. No more cold calls or waiting. Customers find YOU through your portfolio and ratings.',
        ),
        icon: '📱',
        iconBg: '#10B981',
        gradient: ['#10B981', '#059669'],
        buttonText: t('Next'),
        onPress: () => animateToStep(1),
      },
      {
        title: t('Your rating is your income'),
        description: t(
          'Build trust with verified reviews. Higher rating = more orders = premium prices. Top-rated professionals earn 3x more.',
        ),
        icon: '⭐',
        iconBg: '#F59E0B',
        gradient: ['#F59E0B', '#D97706'],
        buttonText: t('Next'),
        onPress: () => animateToStep(2),
      },
      {
        title: t('Platform works for you 24/7'),
        description: t(
          'Automatic order matching, instant notifications, built-in calculator for quotes. Focus on work, not paperwork.',
        ),
        logo: require('../images/homeicon.png'), // Используем логотип вместо эмодзи
        iconBg: '#3B82F6',
        gradient: ['#3B82F6', '#2563EB'],
        buttonText: t('Get Started'),
        onPress: () => {
          // После преимуществ переходим к разрешениям
          setShowPerformerBenefitsSteps(false);
          setShowPermissions(true);
        },
      },
    ];

    const currentStepData = stepData[currentStep];

    return (
      <>
          {/* Хедер */}
          <View style={onboardingStyles.stepHeader}>
            <View style={onboardingStyles.stepHeaderContent}>
              <TouchableOpacity
                style={onboardingStyles.stepBackButton}
                onPress={goBackToRoleSelection}>
                <View style={onboardingStyles.stepBackButtonInner}>
                  <Ionicons name="arrow-back" size={14} color="#323232" />
                </View>
              </TouchableOpacity>
            </View>
            <View style={onboardingStyles.stepHeaderDivider} />
          </View>

          {/* Контейнер с анимированными баннерами преимуществ */}
          <View style={onboardingStyles.stepImageFrame}>
            <Animated.View
              style={[
                onboardingStyles.stepImagesContainer,
                {transform: [{translateX: slideAnimation}]},
              ]}
              {...imageSwipeResponder.panHandlers}>
              {stepData.map((step, index) => (
                <View key={index} style={onboardingStyles.stepSlide}>
                  <LinearGradient
                    colors={step.gradient}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    style={onboardingStyles.stepBenefitContainer}>
                    {/* Декоративные круги для глубины */}
                    <View style={[onboardingStyles.decorativeCircleLarge, {backgroundColor: 'rgba(255, 255, 255, 0.1)'}]} />
                    <View style={[onboardingStyles.decorativeCircleMedium, {backgroundColor: 'rgba(255, 255, 255, 0.08)'}]} />
                    <View style={[onboardingStyles.decorativeCircleSmall, {backgroundColor: 'rgba(255, 255, 255, 0.12)'}]} />
                    
                    {/* Центральная иконка */}
                    <View style={onboardingStyles.benefitIconContainer}>
                      <View style={[onboardingStyles.benefitIconBg, {backgroundColor: 'rgba(255, 255, 255, 0.25)'}]}>
                        {step.logo ? (
                          <Image
                            source={step.logo}
                            style={onboardingStyles.benefitLogoImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={onboardingStyles.benefitIcon}>{step.icon}</Text>
                        )}
                      </View>
                    </View>
                  </LinearGradient>
                </View>
              ))}
            </Animated.View>
          </View>

          {/* Нижняя панель с контентом */}
          <View style={onboardingStyles.stepBottomPanel}>
            {/* Контент */}
            <View style={onboardingStyles.stepContentContainer}>
              <Text style={onboardingStyles.stepTitleText}>
                {currentStepData.title}
              </Text>
              <Text style={onboardingStyles.stepDescriptionText}>
                {currentStepData.description}
              </Text>
            </View>

            {/* Нижний контейнер с кнопкой и индикаторами */}
            <View style={onboardingStyles.stepBottomContainer}>
              <TouchableOpacity
                style={onboardingStyles.stepPrimaryButton}
                onPress={currentStepData.onPress}>
                <Text style={onboardingStyles.stepPrimaryButtonText}>
                  {currentStepData.buttonText}
                </Text>
              </TouchableOpacity>

              <View style={onboardingStyles.stepIndicatorsContainer}>
                {stepData.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      index === currentStep
                        ? onboardingStyles.stepActiveIndicator
                        : onboardingStyles.stepInactiveIndicator,
                    ]}
                    onPress={() => animateToStep(index)}
                  />
                ))}
              </View>
            </View>
          </View>
      </>
    );
  };


  // Функция рендера экрана доступов
  const renderPermissionsScreen = () => {
    // ✅ Используем insets из верхнего уровня компонента
    
    return (
      <View style={onboardingStyles.permissionsContainer}>
        {/* Header */}
        <View style={[onboardingStyles.permissionsHeader, {paddingTop: insets.top + 64}]}>
          <TouchableOpacity
            style={onboardingStyles.permissionsBackButton}
            onPress={goBackToRoleSelection}
            activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <View style={{width: 40}} />
        </View>

        {/* Content */}
        <ScrollView 
          style={onboardingStyles.permissionsScrollView}
          contentContainerStyle={[onboardingStyles.permissionsScrollContent, {paddingTop: 56, paddingBottom: insets.bottom + 120}]}
          showsVerticalScrollIndicator={false}>
          {/* Title */}
          <View style={onboardingStyles.permissionsTitleContainer}>
            <Text style={onboardingStyles.permissionsTitle}>{t('Permissions')}</Text>
            <Text style={onboardingStyles.permissionsSubtitle}>
              {t('We need some permissions to provide you with the best experience')}
            </Text>
          </View>

          {/* Permission Cards */}
          <View style={onboardingStyles.permissionsCardsContainer}>
            {/* Camera Card */}
            <View style={onboardingStyles.permissionCardPremium}>
              <LinearGradient
                colors={['#10B981', '#059669']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={onboardingStyles.permissionIconGradient}>
                <Ionicons name="camera" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <View style={onboardingStyles.permissionCardContent}>
                <Text style={onboardingStyles.permissionCardTitle}>
                  {t('Camera')}
                </Text>
                <Text style={onboardingStyles.permissionCardDescription}>
                  {t('For creating and adding photos')}
                </Text>
              </View>

              {permissionsStatus.camera !== 'not-requested' && (
                <View style={onboardingStyles.permissionStatus}>
                  <Ionicons
                    name={
                      permissionsStatus.camera === 'granted'
                        ? 'checkmark-circle'
                        : 'close-circle'
                    }
                    size={24}
                    color={
                      permissionsStatus.camera === 'granted'
                        ? '#10B981'
                        : '#EF4444'
                    }
                  />
                </View>
              )}
            </View>

            {/* Notifications Card */}
            <View style={onboardingStyles.permissionCardPremium}>
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={onboardingStyles.permissionIconGradient}>
                <Ionicons name="notifications" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <View style={onboardingStyles.permissionCardContent}>
                <Text style={onboardingStyles.permissionCardTitle}>
                  {t('Notifications')}
                </Text>
                <Text style={onboardingStyles.permissionCardDescription}>
                  {t('To not miss important things')}
                </Text>
              </View>

              {permissionsStatus.notifications !== 'not-requested' && (
                <View style={onboardingStyles.permissionStatus}>
                  <Ionicons
                    name={
                      permissionsStatus.notifications === 'granted'
                        ? 'checkmark-circle'
                        : 'close-circle'
                    }
                    size={24}
                    color={
                      permissionsStatus.notifications === 'granted'
                        ? '#10B981'
                        : '#EF4444'
                    }
                  />
                </View>
              )}
            </View>

            {/* Geolocation Card */}
            <View style={onboardingStyles.permissionCardPremium}>
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={onboardingStyles.permissionIconGradient}>
                <Ionicons name="location" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <View style={onboardingStyles.permissionCardContent}>
                <Text style={onboardingStyles.permissionCardTitle}>
                  {t('Geolocation')}
                </Text>
                <Text style={onboardingStyles.permissionCardDescription}>
                  {t('To show relevant orders')}
                </Text>
              </View>

              {permissionsStatus.location !== 'not-requested' && (
                <View style={onboardingStyles.permissionStatus}>
                  <Ionicons
                    name={
                      permissionsStatus.location === 'granted'
                        ? 'checkmark-circle'
                        : 'close-circle'
                    }
                    size={24}
                    color={
                      permissionsStatus.location === 'granted'
                        ? '#10B981'
                        : '#EF4444'
                    }
                  />
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Bottom Actions */}
        <View style={[onboardingStyles.permissionsBottomActions, {paddingBottom: insets.bottom + 24}]}>
          <TouchableOpacity
            style={[
              onboardingStyles.permissionsAllowButton,
              requestingPermissions && onboardingStyles.permissionsButtonDisabled,
            ]}
            disabled={requestingPermissions}
            onPress={completePermissions}
            activeOpacity={0.8}>
            <Text style={onboardingStyles.permissionsAllowButtonText}>
              {requestingPermissions ? t('Processing...') : t('Allow')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => completeToRegistration()}>
            <Text style={onboardingStyles.permissionsSkipLink}>{t('Skip')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Функция рендера экрана выбора роли
  const renderRoleSelection = () => {
    // ✅ Используем insets из верхнего уровня компонента
    
    return (
      <View style={onboardingStyles.roleSelectionContainer}>
        {/* Header */}
        <View style={[onboardingStyles.roleHeader, {paddingTop: insets.top + 64}]}>
          <TouchableOpacity
            style={onboardingStyles.roleBackButton}
            onPress={goBackToWelcome2}
            activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView 
          style={onboardingStyles.roleScrollView}
          contentContainerStyle={onboardingStyles.roleScrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Title */}
          <View style={onboardingStyles.roleTitleContainer}>
            <Text style={onboardingStyles.roleTitle}>{t('Choose Your Role')}</Text>
            <Text style={onboardingStyles.roleSubtitle}>
              {t('Choose how you want to use Buildlify')}
            </Text>
          </View>

          {/* Role Cards */}
          <View style={onboardingStyles.roleCardsContainerPremium}>
            {/* Customer Card */}
            <TouchableOpacity
              style={[
                onboardingStyles.roleCardPremium,
                selectedRole === '1' && onboardingStyles.roleCardPremiumSelected,
              ]}
              onPress={() => selectRole('1')}
              activeOpacity={0.7}>
              {/* Gradient Background for Icon */}
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={onboardingStyles.roleIconGradient}>
                <Ionicons name="person" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <View style={onboardingStyles.roleCardContent}>
                <Text style={onboardingStyles.roleCardTitlePremium}>
                  {t('I am a customer')}
                </Text>
                <Text style={onboardingStyles.roleCardDescriptionPremium}>
                  {t('I post orders and look for performers for my orders')}
                </Text>
              </View>

              {selectedRole === '1' && (
                <View style={onboardingStyles.roleCheckmark}>
                  <Ionicons name="checkmark-circle" size={28} color="#3B82F6" />
                </View>
              )}
            </TouchableOpacity>

            {/* Performer Card */}
            <TouchableOpacity
              style={[
                onboardingStyles.roleCardPremium,
                selectedRole === '0' && onboardingStyles.roleCardPremiumSelected,
              ]}
              onPress={() => selectRole('0')}
              activeOpacity={0.7}>
              {/* Gradient Background for Icon */}
              <LinearGradient
                colors={['#10B981', '#059669']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={onboardingStyles.roleIconGradient}>
                <Ionicons name="hammer" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <View style={onboardingStyles.roleCardContent}>
                <Text style={onboardingStyles.roleCardTitlePremium}>
                  {t('I am a performer')}
                </Text>
                <Text style={onboardingStyles.roleCardDescriptionPremium}>
                  {t('I respond to orders and perform them')}
                </Text>
              </View>

              {selectedRole === '0' && (
                <View style={onboardingStyles.roleCheckmark}>
                  <Ionicons name="checkmark-circle" size={28} color="#10B981" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Bottom Actions */}
        <View style={[onboardingStyles.roleBottomActions, {paddingBottom: insets.bottom + 24}]}>
          <TouchableOpacity
            style={[
              onboardingStyles.roleNextButton,
              !selectedRole && onboardingStyles.roleNextButtonDisabled,
            ]}
            disabled={!selectedRole}
            onPress={proceedWithRole}
            activeOpacity={0.8}>
            <Text style={onboardingStyles.roleNextButtonText}>{t('Next')}</Text>
          </TouchableOpacity>

          <View style={onboardingStyles.roleSignInContainer}>
            <Text style={onboardingStyles.roleSignInText}>
              {t('Already have an account?')}
            </Text>
            <TouchableOpacity onPress={() => onComplete()}>
              <Text style={onboardingStyles.roleSignInLink}>{t('Sign in')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // Функция рендера экрана приветствия
  const renderWelcomeScreen = () => {
    return (
      <>
          {/* Кнопка смены языка в верхнем правом углу */}
          <TouchableOpacity
            style={onboardingStyles.welcomeLanguageButtonTop}
            onPress={() => {
              setShowWelcomeScreen(false);
              setShowLanguageSelection(true);
            }}>
            <Ionicons
              name="language"
              size={20}
              color="#FFFFFF"
            />
            <Text style={onboardingStyles.welcomeLanguageButtonTextTop}>
              {selectedLanguage === 'ar-SA' ? 'العربية' : 'English'}
            </Text>
          </TouchableOpacity>

          {/* Кнопка и текстовая ссылка внизу экрана */}
          <View style={onboardingStyles.welcomeButtonsContainer}>
            {/* Кнопка Зарегистрироваться */}
            <TouchableOpacity
              style={onboardingStyles.welcomeSignUpButton}
              onPress={proceedFromWelcomeScreen}>
              <Text style={onboardingStyles.welcomeSignUpButtonText}>
                {t('Sign up')}
              </Text>
            </TouchableOpacity>

            {/* Текстовая ссылка Sign in */}
            <View style={onboardingStyles.welcomeSignInLinkContainer}>
              <Text style={onboardingStyles.welcomeSignInLinkText}>
                {t('Already have an account?')}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  onComplete(); // Переход к экрану авторизации
                }}>
                <Text style={onboardingStyles.welcomeSignInLinkButton}>
                  {t('Sign in')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Оверлей пользовательского соглашения */}
          {showUserAgreement && (
            <Animated.View
              style={[
                onboardingStyles.basePanel,
                onboardingStyles.agreementBottomPanel,
                {
                  transform: [{translateY: agreementTranslateY}],
                },
              ]}>
              {/* Хедер с индикатором и заголовком - обрабатывает свайпы */}
              <View {...swipeIndicatorPanResponder.panHandlers}>
                {/* Индикатор свайпа */}
                <View style={onboardingStyles.swipeIndicator} />

                {/* Заголовок с кнопкой назад */}
                <View style={onboardingStyles.agreementHeader}>
                  <TouchableOpacity
                    style={[
                      onboardingStyles.baseBackButton,
                      onboardingStyles.backButtonInHeader,
                    ]}
                    onPress={goBackToWelcome}>
                    <Ionicons name="arrow-back" size={14} color="#323232" />
                  </TouchableOpacity>
                  <Text style={onboardingStyles.mediumTitle}>
                    {t('User Agreement')}
                  </Text>
                </View>
              </View>

              {/* Текст соглашения - скроллируемый */}
              <ScrollView
                style={onboardingStyles.agreementTextContainer}
                showsVerticalScrollIndicator={false}>
                <Text style={onboardingStyles.agreementText}>
                  Lorem ipsum dolor sit amet consectetur. Tempus sagittis
                  dapibus ut amet. In facilisis eget ornare vulputate turpis
                  consequat donec consequat. Sed imperdiet rhoncus sed eget
                  pharetra ullamcorper tempus. In scelerisque arcu ultrices
                  tortor eget dolor netus in risus.
                  {'\n\n'}
                  Lorem ipsum dolor sit amet consectetur. Tempus sagittis
                  dapibus ut amet. In facilisis eget ornare vulputate turpis
                  consequat donec consequat. Sed imperdiet rhoncus sed eget
                  pharetra ullamcorper tempus. In scelerisque arcu ultrices
                  tortor eget dolor netus in risus.
                  {'\n\n'}
                  Lorem ipsum dolor sit amet consectetur. Tempus sagittis
                  dapibus ut amet. In facilisis eget ornare vulputate turpis
                  consequat donec consequat. Sed imperdiet rhoncus sed eget
                  pharetra ullamcorper tempus. In scelerisque arcu ultrices
                  tortor eget dolor netus in risus.
                </Text>
              </ScrollView>
            </Animated.View>
          )}

          {/* Оверлей политики конфиденциальности */}
          {showPrivacyPolicy && (
            <Animated.View
              style={[
                onboardingStyles.basePanel,
                onboardingStyles.agreementBottomPanel,
                {
                  transform: [{translateY: agreementTranslateY}],
                },
              ]}>
              {/* Хедер с индикатором и заголовком - обрабатывает свайпы */}
              <View {...swipeIndicatorPanResponder.panHandlers}>
                {/* Индикатор свайпа */}
                <View style={onboardingStyles.swipeIndicator} />

                {/* Заголовок с кнопкой назад */}
                <View style={onboardingStyles.agreementHeader}>
                  <TouchableOpacity
                    style={[
                      onboardingStyles.baseBackButton,
                      onboardingStyles.backButtonInHeader,
                    ]}
                    onPress={goBackToWelcome}>
                    <Ionicons name="arrow-back" size={14} color="#323232" />
                  </TouchableOpacity>
                  <Text style={onboardingStyles.mediumTitle}>
                    {t('Privacy Policy')}
                  </Text>
                </View>
              </View>

              {/* Текст политики - скроллируемый */}
              <ScrollView
                style={onboardingStyles.agreementTextContainer}
                showsVerticalScrollIndicator={false}>
                <Text style={onboardingStyles.agreementText}>
                  Lorem ipsum dolor sit amet consectetur. Tempus sagittis
                  dapibus ut amet. In facilisis eget ornare vulputate turpis
                  consequat donec consequat. Sed imperdiet rhoncus sed eget
                  pharetra ullamcorper tempus. In scelerisque arcu ultrices
                  tortor eget dolor netus in risus.
                  {'\n\n'}
                  Lorem ipsum dolor sit amet consectetur. Tempus sagittis
                  dapibus ut amet. In facilisis eget ornare vulputate turpis
                  consequat donec consequat. Sed imperdiet rhoncus sed eget
                  pharetra ullamcorper tempus. In scelerisque arcu ultrices
                  tortor eget dolor netus in risus.
                  {'\n\n'}
                  Lorem ipsum dolor sit amet consectetur. Tempus sagittis
                  dapibus ut amet. In facilisis eget ornare vulputate turpis
                  consequat donec consequat. Sed imperdiet rhoncus sed eget
                  pharetra ullamcorper tempus. In scelerisque arcu ultrices
                  tortor eget dolor netus in risus.
                </Text>
              </ScrollView>
            </Animated.View>
          )}
      </>
    );
  };

  // Функция рендера кастомной модалки результатов разрешений
  const renderPermissionsResultModal = () => {
    // ✅ Используем insets из верхнего уровня компонента
    
    const getModalContent = () => {
      if (permissionsResultModal.type === 'partial') {
        return {
          icon: 'checkmark-circle',
          iconColor: '#F59E0B',
          iconBg: ['#FEF3C7', '#FDE68A'],
          title: t('Partial Access'),
          message: t('Granted: {{permissions}}. You can change permissions later in device settings.', {
            permissions: permissionsResultModal.grantedPermissions.join(', ')
          }),
        };
      } else {
        return {
          icon: 'alert-circle',
          iconColor: '#EF4444',
          iconBg: ['#FEE2E2', '#FECACA'],
          title: t('Limited Access'),
          message: t('No permissions were granted. You can enable them later in device settings for full functionality.'),
        };
      }
    };
    
    const content = getModalContent();
    
    return (
      <Modal
        visible={permissionsResultModal.visible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setPermissionsResultModal({...permissionsResultModal, visible: false});
          completeToRegistration();
        }}>
        <View style={onboardingStyles.permissionsResultOverlay}>
          <View style={[onboardingStyles.permissionsResultContainer, {paddingBottom: insets.bottom + 24}]}>
            {/* Icon */}
            <LinearGradient
              colors={content.iconBg}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={onboardingStyles.permissionsResultIconContainer}>
              <Ionicons name={content.icon} size={48} color={content.iconColor} />
            </LinearGradient>
            
            {/* Title */}
            <Text style={onboardingStyles.permissionsResultTitle}>{content.title}</Text>
            
            {/* Message */}
            <Text style={onboardingStyles.permissionsResultMessage}>{content.message}</Text>
            
            {/* Buttons */}
            <View style={onboardingStyles.permissionsResultButtons}>
              <TouchableOpacity
                style={onboardingStyles.permissionsResultSettingsButton}
                onPress={() => {
                  setPermissionsResultModal({...permissionsResultModal, visible: false});
                  Linking.openSettings();
                }}
                activeOpacity={0.7}>
                <Text style={onboardingStyles.permissionsResultSettingsButtonText}>
                  {t('Settings')}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={onboardingStyles.permissionsResultContinueButton}
                onPress={() => {
                  setPermissionsResultModal({...permissionsResultModal, visible: false});
                  completeToRegistration();
                }}
                activeOpacity={0.8}>
                <Text style={onboardingStyles.permissionsResultContinueButtonText}>
                  {t('Continue')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // Функция рендера страницы выбора языка
  const renderLanguageSelection = () => {
    // ✅ Используем insets из верхнего уровня компонента
    
    return (
      <Modal
        visible={showLanguageSelection}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowLanguageSelection(false);
          setShowWelcomeScreen(true);
        }}>
        <TouchableOpacity 
          style={onboardingStyles.languageSheetOverlay}
          activeOpacity={1}
          onPress={() => {
            setShowLanguageSelection(false);
            setShowWelcomeScreen(true);
          }}>
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={(e) => e.stopPropagation()}
            style={[onboardingStyles.languageSheetContainer, {paddingBottom: insets.bottom + 24}]}>
            {/* Handle */}
            <View style={onboardingStyles.languageSheetHandle} />
            
            {/* Title */}
            <Text style={onboardingStyles.languageSheetTitle}>{t('Choose language')}</Text>
            
            {/* Language Options */}
            <View style={onboardingStyles.languageSheetOptions}>
              {languageOptions.map(option => {
                const isSelected = selectedLanguage === option.key;
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      onboardingStyles.languageSheetOption,
                      isSelected && onboardingStyles.languageSheetOptionSelected,
                    ]}
                    onPress={() => {
                      changeLanguage(option.key);
                      setTimeout(() => {
                        setShowLanguageSelection(false);
                        setShowWelcomeScreen(true);
                      }, 300);
                    }}
                    activeOpacity={0.7}>
                    <Text style={[
                      onboardingStyles.languageSheetOptionText,
                      isSelected && onboardingStyles.languageSheetOptionTextSelected,
                    ]}>
                      {option.value}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={24} color="#3B82F6" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  };

  // Рендерим контент в зависимости от активного экрана
  // ВАЖНО: Используем единый Modal, чтобы кнопка "назад" работала правильно
  return (
    <>
      <Modal
        visible={visible}
        animationType="fade"
        statusBarTranslucent={true}
        statusBarBackgroundColor="transparent"
        presentationStyle="fullScreen">
        <View style={onboardingStyles.container}>
          {/* Рендерим полноэкранную карусель */}
          {renderFullScreenCarousel()}

          {/* Рендерим активный экран */}
          {showCustomerSteps && renderCustomerSteps()}
          {showPerformerBenefitsSteps && renderPerformerBenefitsSteps()}
          {showPermissions && renderPermissionsScreen()}
          {showRoleSelection && renderRoleSelection()}
          {showWelcomeScreen && renderWelcomeScreen()}
        </View>
      </Modal>
      
      {/* Шторка выбора языка - отдельная Modal */}
      {renderLanguageSelection()}
      
      {/* Модалка результатов разрешений - отдельная Modal */}
      {renderPermissionsResultModal()}
    </>
  );
};

const onboardingStyles = StyleSheet.create({
  // Базовые стили
  container: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },

  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: screenWidth,
    height: '100%',
    resizeMode: 'cover',
  },

  // Стили для полноэкранной карусели
  carouselContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: screenWidth,
    height: '100%',
  },
  carouselBackground: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  carouselSlidesContainer: {
    flexDirection: 'row',
    height: '100%',
  },
  carouselSlide: {
    width: screenWidth,
    height: '100%',
    position: 'relative',
  },
  fullScreenBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  carouselContent: {
    position: 'absolute',
    top: '20%',
    left: 20,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselTitle: {
    fontFamily: 'Inter',
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: {width: 0, height: 2},
    textShadowRadius: 4,
  },
  carouselDescription: {
    fontFamily: 'Inter',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2,
  },
  carouselIndicators: {
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  carouselIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  carouselIndicatorActive: {
    backgroundColor: '#FFFFFF',
    width: 24,
  },
  backgroundImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    fontSize: 16,
    color: '#8A94A0',
    fontFamily: 'Inter',
  },

  // Базовые стили для BottomSheet панелей
  basePanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: 'rgba(0, 0, 0, 0.1)',
    shadowOffset: {width: 0, height: -2},
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 10,
  },
  bottomPanel: {
    height: 384,
  },
  bottomPanelRegistration: {
    height: 414,
  },
  agreementBottomPanel: {
    padding: 16,
    height: 552,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    shadowColor: 'rgba(168, 168, 168, 0.39)',
    shadowOffset: {width: 0, height: -2},
    shadowOpacity: 1,
    shadowRadius: 31.8,
    elevation: 10,
  },

  // Базовые стили для кнопок
  baseButton: {
    borderRadius: 16,
    width: '100%',
    height: 49,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 1,
    shadowRadius: 6.2,
    elevation: 5,
  },
  primaryButton: {
    backgroundColor: '#3579F5',
    borderWidth: 1,
    borderColor: '#AFCCFF',
    shadowColor: 'rgba(26, 74, 163, 0.39)',
  },
  disabledButton: {
    backgroundColor: '#E9ECEF',
    borderColor: '#E9ECEF',
  },
  tryFreeButton: {
    backgroundColor: '#F6F6F6',
    borderRadius: 12,
  },

  // Базовые стили для текста кнопок
  baseButtonText: {
    fontFamily: 'Inter',
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.006,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  tryFreeButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#3579F5',
  },
  disabledTryFreeText: {
    color: '#C7C8CA',
  },

  // Базовые стили для заголовков
  baseTitle: {
    fontFamily: 'Inter',
    fontWeight: '600',
    color: '#323232',
    marginBottom: 24,
  },
  largeTitle: {
    fontSize: 24,
    lineHeight: 36,
  },
  mediumTitle: {
    fontSize: 17,
    lineHeight: 17,
    color: '#000000',
    zIndex: 1,
    fontWeight: '500',
    marginLeft: 12,
    top: 2,
  },

  // Базовые стили для текста
  baseText: {
    fontFamily: 'Inter',
    color: '#323232',
  },
  regularText: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '500',
    color: '#8A94A0',
    letterSpacing: -0.006,
  },
  linkText: {
    color: '#323232',
    textDecorationLine: 'underline',
  },
  termsText: {
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '400',
    color: '#8A94A0',
  },

  // Базовые стили для карточек/опций
  baseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EBEBEB', // Светло-серый цвет по умолчанию
    width: '100%',
  },
  languageOption: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  selectedCard: {
    borderColor: '#3579F5',
    paddingVertical: 20,
  },
  unselectedCard: {
    borderColor: '#EBEBEB',
    paddingVertical: 10,
    shadowColor: 'rgba(213, 213, 213, 0.25)',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 1,
    shadowRadius: 16.9,
    elevation: 5,
  },
  roleCard: {
    height: 84,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    paddingHorizontal: 16,
  },

  // Базовые стили для кнопок назад
  baseBackButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F3F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonOnly: {
    alignSelf: 'flex-start',
  },
  backButtonInHeader: {
    position: 'relative',
    zIndex: 2,
    marginBottom: 0,
  },

  // Базовые стили для радиокнопок и чекбоксов
  baseRadioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioButtonSelected: {
    backgroundColor: '#3579F5',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E9ECEF',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkedBox: {
    backgroundColor: '#3579F5',
    borderColor: '#3579F5',
  },

  // Специфичные стили (которые не повторяются)
  cardsContainer: {
    gap: 12,
    width: '100%',
    marginBottom: 12,
  },
  languageOptionsContainerFigma: {
    width: '100%',
    gap: 12,
    marginBottom: 24,
  },
  roleIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E7EFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  roleTextContainer: {
    flex: 1,
    gap: 7,
  },
  roleCardTitle: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 15,
    fontWeight: '500',
    color: '#323232',
  },
  roleCardDescription: {
    fontFamily: 'Inter',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    color: '#8A94A0',
  },
  languageOptionTextFigma: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 15,
    fontWeight: '500',
    color: '#323232',
    flex: 1,
  },
  signInLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'baseline', // Выравнивание по базовой линии!
    gap: 4,
    width: '100%',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: styles.colors.background || '#F8F9FA',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: styles.colors.border || '#E5E5E5',
    gap: 6,
  },
  languageButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: styles.colors.primary,
  },
  roleSelectionHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  languageSelectionHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 10,
  },
  languageTitleCentered: {
    fontSize: 24,
    lineHeight: 28,
    marginBottom: 19, // Убираем отступ снизу, так как он в контейнере
  },
  signInLinkContainerWelcome: {
    alignItems: 'center',
    width: '100%',
    marginTop: 16,
  },
  signInRegularText: {
    fontSize: 14,
    fontFamily: 'Inter',
    fontWeight: '500',
    color: '#8A94A0',
    letterSpacing: -0.006,
    includeFontPadding: false, // Убираем лишние отступы шрифта (Android)
  },
  signInLinkText: {
    fontSize: 14,
    fontFamily: 'Inter',
    fontWeight: '500',
    color: '#323232',
    letterSpacing: -0.006,
    includeFontPadding: false, // Убираем лишние отступы шрифта (Android)
    textDecorationLine: 'underline',
  },
  signInLinkContainerRegistration: {
    marginTop: 24,
    marginBottom: 40,
  },
  continueButtonContainerRegistration: {
    marginTop: 24,
    marginBottom: 0,
  },
  swipeIndicator: {
    width: 46,
    height: 6,
    backgroundColor: '#F1F1F1',
    borderRadius: 30,
    alignSelf: 'center',
    marginBottom: 16,
  },
  agreementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
    position: 'relative',
  },
  agreementTextContainer: {
    width: '100%',
    paddingTop: 8,
  },
  agreementText: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#8A94A0',
    width: '100%',
  },

  // Компоновочные стили для комбинирования
  marginBottom24: {marginBottom: 24},
  marginBottom20: {marginBottom: 20},
  marginBottom16: {marginBottom: 16},
  marginBottom12: {marginBottom: 12},

  // Стили для экранов шагов (step screens)
  stepHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 98,
    backgroundColor: '#FFFFFF',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  stepHeaderContent: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  stepHeaderDivider: {
    width: '100%',
    height: 1,
    backgroundColor: '#F0F0F0',
    marginTop: 8,
  },
  stepBackButton: {
    position: 'absolute',
    left: 16,
    top: 4,
  },
  stepBackButtonInner: {
    width: 28,
    height: 28,
    borderRadius: 25,
    backgroundColor: '#F3F3F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepImageFrame: {
    position: 'absolute',
    width: screenWidth,
    height: 361,
    left: 0,
    top: 129,
    overflow: 'hidden',
  },
  stepImagesContainer: {
    flexDirection: 'row',
    width: screenWidth * 3, // Ширина для 3 экранов
    height: 361,
  },
  stepSlide: {
    width: screenWidth,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  stepBlueContainer: {
    width: 361,
    height: 361,
    backgroundColor: '#3579F5',
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  // 🔥 НОВЫЕ СТИЛИ: Баннер с преимуществами для исполнителя
  stepBenefitContainer: {
    width: 361,
    height: 361,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  // Декоративные круги
  decorativeCircleLarge: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -50,
    right: -50,
  },
  decorativeCircleMedium: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    bottom: -30,
    left: -30,
  },
  decorativeCircleSmall: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    top: '50%',
    right: -20,
  },
  // Контейнер иконки
  benefitIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  benefitIconBg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  benefitIcon: {
    fontSize: 64,
    lineHeight: 72,
  },
  benefitLogoImage: {
    width: 90,
    height: 90,
  },
  stepDecorativeElement: {
    position: 'absolute',
    width: 530,
    height: 260,
    left: -113,
    top: -58,
    borderWidth: 16,
    borderColor: 'rgba(175, 204, 255, 0.45)',
    borderRadius: 0,
    transform: [{rotate: '-23.31deg'}],
  },
  stepImageWrapper: {
    position: 'absolute',
    width: 241,
    height: 325,
    left: (361 - 241) / 2,
    top: 36,
    borderWidth: 16,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 16,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
  },
  stepImage: {
    width: '100%',
    height: '100%',
  },
  stepBottomPanel: {
    position: 'absolute',
    width: screenWidth,
    height: 350,
    left: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepContentContainer: {
    width: '100%',
  },
  stepBottomContainer: {
    width: '100%',
    gap: 24,
    alignItems: 'center',
  },
  stepTitleText: {
    fontFamily: 'Inter',
    fontSize: 24,
    lineHeight: 36,
    fontWeight: '600',
    color: '#323232',
    width: '100%',
    marginBottom: 12,
  },
  stepDescriptionText: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#8A94A0',
    width: '100%',
  },

  stepPrimaryButton: {
    width: '100%',
    height: 49,
    backgroundColor: '#3579F5',
    borderWidth: 1,
    borderColor: '#AFCCFF',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: 'rgba(26, 74, 163, 0.39)',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 1,
    shadowRadius: 6.2,
    elevation: 5,
  },
  stepPrimaryButtonText: {
    fontFamily: 'Inter',
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.006,
  },
  stepIndicatorsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    width: 28,
    height: 8,
  },
  stepActiveIndicator: {
    width: 8,
    height: 8,
    backgroundColor: '#3579F5',
    borderRadius: 4,
  },
  stepInactiveIndicator: {
    width: 6,
    height: 6,
    backgroundColor: '#D9D9D9',
    borderRadius: 3,
  },

  // Стили для экрана разрешений
  permissionsPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 479,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  permissionsTopSection: {
    width: '100%',
    flexDirection: 'column',
  },
  permissionsContent: {
    width: '100%',
    gap: 12,
    marginBottom: 24,
  },
  permissionsTitle: {
    fontFamily: 'Inter',
    fontSize: 24,
    lineHeight: 36,
    fontWeight: '600',
    color: '#323232',
    width: '100%',
  },
  permissionsDescription: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#8A94A0',
    width: '100%',
  },
  permissionsList: {
    width: '100%',
    gap: 12,
  },
  permissionCard: {
    width: '100%',
    height: 68,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBEBEB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 15,
    shadowColor: 'rgba(213, 213, 213, 0.25)',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 1,
    shadowRadius: 16.9,
    elevation: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  permissionIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E7EFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionText: {
    flex: 1,
    gap: 7,
  },
  permissionTitle: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 15,
    fontWeight: '500',
    color: '#323232',
  },
  permissionSubtitle: {
    fontFamily: 'Inter',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    color: '#8A94A0',
  },
  permissionsButton: {
    width: '100%',
    height: 49,
    backgroundColor: '#3579F5',
    borderWidth: 1,
    borderColor: '#AFCCFF',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: 'rgba(26, 74, 163, 0.39)',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 1,
    shadowRadius: 6.2,
    elevation: 5,
  },
  permissionsButtonText: {
    fontFamily: 'Inter',
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.006,
  },
  permissionStatus: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },

  // Стили для Welcome Screen BottomSheet
  welcomeBottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: 'rgba(0, 0, 0, 0.1)',
    shadowOffset: {width: 0, height: -2},
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 10,
  },
  welcomeHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  welcomeContentSection: {
    width: '100%',
    marginBottom: 32,
  },
  welcomeTitle: {
    fontFamily: 'Inter',
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '700',
    color: '#323232',
    marginBottom: 12,
    textAlign: 'left',
  },
  welcomeDescription: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#8A94A0',
    textAlign: 'left',
  },

  // Стили для кнопки языка в верхнем правом углу
  welcomeLanguageButtonTop: {
    position: 'absolute',
    top: 50,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    gap: 6,
    zIndex: 10,
  },
  welcomeLanguageButtonTextTop: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: -0.01,
  },

  // Стили для кнопки назад в верхнем левом углу
  welcomeBackButtonTop: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    zIndex: 10,
  },

  // Стили для контента выбора роли поверх карусели
  roleSelectionContent: {
    position: 'absolute',
    top: '30%',
    left: 20,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardsContainer: {
    width: '100%',
    gap: 16,
  },
  roleCardOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
  },
  roleCardSelected: {
    backgroundColor: 'rgba(53, 121, 245, 0.3)',
    borderColor: 'rgba(53, 121, 245, 0.6)',
  },
  roleIconContainerOverlay: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  roleTextContainerOverlay: {
    flex: 1,
    gap: 8,
  },
  roleCardTitleOverlay: {
    fontFamily: 'Inter',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2,
  },
  roleCardDescriptionOverlay: {
    fontFamily: 'Inter',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 1,
  },
  welcomeButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Стили для контента выбора языка поверх карусели
  languageSelectionContent: {
    position: 'absolute',
    top: '30%',
    left: 20,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  languageOptionsContainerOverlay: {
    width: '100%',
    gap: 16,
  },
  languageOptionOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
  },
  languageOptionSelected: {
    backgroundColor: 'rgba(53, 121, 245, 0.3)',
    borderColor: 'rgba(53, 121, 245, 0.6)',
  },
  languageRadioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  languageRadioButtonSelected: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#3579F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  languageOptionTextOverlay: {
    fontFamily: 'Inter',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2,
    flex: 1,
  },

  // Стили для контента разрешений поверх карусели
  permissionsContentOverlay: {
    position: 'absolute',
    top: '35%',
    left: 20,
    right: 20,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  permissionsListOverlay: {
    width: '100%',
    gap: 16,
    marginTop: 40,
  },
  permissionCardOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
  },
  permissionIconCircleOverlay: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  permissionTextOverlay: {
    flex: 1,
    gap: 8,
  },
  permissionTitleOverlay: {
    fontFamily: 'Inter',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2,
  },
  permissionSubtitleOverlay: {
    fontFamily: 'Inter',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 1,
  },
  permissionStatusOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },

  // Стили для двух кнопок внизу экрана
  welcomeButtonsContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    flexDirection: 'column',
    gap: 12,
    alignItems: 'center',
  },
  welcomeSignUpButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#3579F5',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: 'rgba(53, 121, 245, 0.3)',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 8,
  },
  welcomeSignUpButtonText: {
    fontFamily: 'Inter',
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.01,
  },

  // Стили для текстовой ссылки Sign in
  welcomeSignInLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  welcomeSignInLinkText: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: -0.01,
  },
  welcomeSignInLinkButton: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: -0.01,
    textDecorationLine: 'underline',
  },

  // 🎨 НОВЫЕ ПРЕМИУМ СТИЛИ: Экран выбора роли
  roleSelectionContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    minHeight: 80,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
  },
  roleBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleScrollView: {
    flex: 1,
  },
  roleScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 24,
  },
  roleTitleContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  roleTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 34,
  },
  roleSubtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  roleCardsContainerPremium: {
    gap: 16,
  },
  roleCardPremium: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  roleCardPremiumSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#3B82F6',
    shadowOpacity: 0.12,
    elevation: 4,
  },
  roleIconGradient: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  roleCardContent: {
    flex: 1,
    marginLeft: 16,
    gap: 4,
  },
  roleCardTitlePremium: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  roleCardDescriptionPremium: {
    fontSize: 14,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 20,
  },
  roleCheckmark: {
    marginLeft: 12,
  },
  roleBottomActions: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.04)',
    backgroundColor: '#FFFFFF',
  },
  roleNextButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 16,
  },
  roleNextButtonDisabled: {
    backgroundColor: '#E5E7EB',
    shadowOpacity: 0,
    elevation: 0,
  },
  roleNextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  roleSignInContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  roleSignInText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#6B7280',
  },
  roleSignInLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    textDecorationLine: 'underline',
  },

  // 🎨 СТИЛИ ДЛЯ ШТОРКИ ВЫБОРА ЯЗЫКА
  languageSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  languageSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  languageSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  languageSheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
  },
  languageSheetOptions: {
    gap: 12,
    marginBottom: 8,
  },
  languageSheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  languageSheetOptionSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  languageSheetOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  languageSheetOptionTextSelected: {
    color: '#1F2937',
    fontWeight: '600',
  },

  // 🎨 НОВЫЕ ПРЕМИУМ СТИЛИ: Экран разрешений (Permissions)
  permissionsContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  permissionsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    minHeight: 80,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
  },
  permissionsBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionsScrollView: {
    flex: 1,
  },
  permissionsScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 24,
  },
  permissionsTitleContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  permissionsTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 34,
  },
  permissionsSubtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  permissionsCardsContainer: {
    gap: 16,
  },
  permissionCardPremium: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  permissionIconGradient: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  permissionCardContent: {
    flex: 1,
    marginLeft: 16,
    gap: 4,
  },
  permissionCardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  permissionCardDescription: {
    fontSize: 14,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 20,
  },
  permissionStatus: {
    marginLeft: 12,
  },
  permissionsBottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.04)',
    backgroundColor: '#FFFFFF',
  },
  permissionsAllowButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 16,
  },
  permissionsButtonDisabled: {
    backgroundColor: '#E5E7EB',
    shadowOpacity: 0,
    elevation: 0,
  },
  permissionsAllowButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  permissionsSkipLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 8,
  },

  // 🎨 СТИЛИ ДЛЯ МОДАЛКИ РЕЗУЛЬТАТОВ РАЗРЕШЕНИЙ
  permissionsResultOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  permissionsResultContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  permissionsResultIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  permissionsResultTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
    lineHeight: 32,
  },
  permissionsResultMessage: {
    fontSize: 15,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  permissionsResultButtons: {
    width: '100%',
    gap: 12,
  },
  permissionsResultSettingsButton: {
    width: '100%',
    height: 52,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  permissionsResultSettingsButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  permissionsResultContinueButton: {
    width: '100%',
    height: 52,
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  permissionsResultContinueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default OnboardingModal;
