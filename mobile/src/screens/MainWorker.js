import React from 'react';
import {View, ScrollView, RefreshControl, TouchableOpacity, Alert} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useDispatch} from 'react-redux'; // ✅ Добавлен useDispatch
import {api, retryApiCall} from '../services';
import {notifySuccess, notifyError} from '../services/notify';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../components/Text';
import unifiedApi from '../services/unified-api';

// Компоненты главного экрана исполнителя
import WelcomeHeader from './MainWorker/components/WelcomeHeader';
import VerificationAlert from './MainWorker/components/VerificationAlert';
import HeroSectionWorker from './MainWorker/components/HeroSectionWorker';
import GettingStartedSteps from './MainWorker/components/GettingStartedSteps';
import AvailableOrdersPreview from './MainWorker/components/AvailableOrdersPreview';
// Экран 1.0 (онбординг) показывает только базовые блоки

// Шторки для онбординга
import LicenseUploadSheet from './MainWorker/components/LicenseUploadSheet';
import PortfolioAddSheet from './MainWorker/components/PortfolioAddSheet';

// Hook для логики
import {useWorkerMainScreen} from './MainWorker/hooks/useWorkerMainScreen';

// Skeleton loader
import {WorkerMainScreenSkeleton} from '../components/SkeletonLoader';

// Premium компоненты
import {EmptyState} from '../components/premium';

/**
 * Главный экран для исполнителя (Worker/Performer)
 * 
 * Показывает:
 * - Преимущества платформы
 * - Статус верификации
 * - Подписку с лимитами
 * - Статистику работы
 * - Отклики на заказы
 * - Активные заказы
 */
const MainWorker = ({navigation, route}) => {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const dispatch = useDispatch(); // ✅ Добавлен dispatch

  // Состояния для шторок
  const [showLicenseSheet, setShowLicenseSheet] = React.useState(false);
  const [showPortfolioSheet, setShowPortfolioSheet] = React.useState(false);

  // Получаем данные из hook
  const {
    loading,
    refreshing,
    error,
    userData,
    subscription,
    availableOrders,
    stats,
    portfolioCount,
    notificationsCount,
    isVerified,
    licenseStatus,
    hasWorkDirection, // Выбрано ли направление работы
    handleRefresh,
  } = useWorkerMainScreen(navigation);

  // ✅ Обработка параметров навигации для открытия шторки
  React.useEffect(() => {
    if (route?.params?.openLicenseSheet) {
      setShowLicenseSheet(true);
      // Очищаем параметр после использования
      navigation.setParams({ openLicenseSheet: undefined });
    }
  }, [route?.params?.openLicenseSheet]);

  // Показываем skeleton при первой загрузке
  if (loading && !userData) {
    return <WorkerMainScreenSkeleton />;
  }

  // ✅ ИСПРАВЛЕНИЕ: Шаг 4 (первый отклик) берем из Redux (реактивно к WebSocket)
  // Когда пользователь отправляет первый отклик:
  // 1. Backend обновляет БД: onboarding_completed = true
  // 2. WebSocket отправляет событие OnboardingCompletedEvent
  // 3. Frontend обновляет Redux: userData.onboarding_completed = true
  // 4. Компонент ре-рендерится с новым значением → бейдж появляется НЕМЕДЛЕННО!
  const hasFirstResponse = userData?.onboarding_completed === true;

  // Показываем ошибку если есть
  if (error && !userData) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <View
          style={{
            backgroundColor: '#FFFFFF',
            paddingTop: insets.top + 24,
            paddingBottom: 16,
            paddingHorizontal: 16,
          }}>
          <EmptyState
            icon="alert-circle"
            iconColor="#EF4444"
            title={t('Error loading data')}
            message={error}
            actionText={t('Retry')}
            actionIcon="refresh"
            onActionPress={handleRefresh}
          />
        </View>
      </View>
    );
  }

  /**
   * ЛОГИКА ОНБОРДИНГА
   * 
   * Определяем состояние заполнения обязательных шагов для нового исполнителя:
   * 1. license - загружена и верифицирована лицензия (verification_status === 1)
   * 2. portfolio - добавлены работы в портфолио (portfolio_count > 0)
   * 
   * Примечание: Контактные данные компании (имя, телефон) заполняются при регистрации,
   * поэтому не включены в онбординг.
   * 
   * В зависимости от заполненности шагов показываем:
   * - Если НЕ все шаги заполнены (showOnboarding = true):
   *   → Hero Section с преимуществами
   *   → Блок "Начните получать заказы за 2 шага" с прогрессом
   *   → Превью доступных заказов (всегда разблюрены, доступ есть сразу)
   * 
   * - Если ВСЕ шаги заполнены (showOnboarding = false):
   *   → Полный экран опытного исполнителя:
   *   → Статус подписки, статистика, отклики, активные заказы, кошелек
   */
  
  // ✅ Реальные данные из хука
  const completedSteps = {
    // ✅ ИСПРАВЛЕНИЕ: Лицензия считается выполненной ТОЛЬКО после верификации:
    // - verification_status === 1 (Approved) - одобрена админом
    license: licenseStatus === 1,
    portfolio: portfolioCount > 0,              // Хотя бы одна работа в портфолио
    // Подписка считается выполненной если:
    // 1. Есть активная подписка (is_active === true)
    // 2. И тариф НЕ Free (name !== 'Free')
    // 3. Или есть платная подписка с датами
    subscription: subscription && subscription.is_active && (
      (subscription.tariff && subscription.tariff.name !== 'Free') ||
      (subscription.subscription_ends_at && new Date(subscription.subscription_ends_at) > new Date())
    ),
    // Первый отклик - проверяем через AsyncStorage
    firstResponse: hasFirstResponse,
  };

  // Логирование для отладки
  console.log('🔍 MainWorker - License check:', {
    licenseStatus,
    licenseCompleted: completedSteps.license,
    portfolioCount,
    portfolioCompleted: completedSteps.portfolio,
  });
  
  console.log('🔍 MainWorker - Subscription check:', {
    subscription,
    hasSubscription: !!subscription,
    hasTariff: !!subscription?.tariff,
    tariff: subscription?.tariff,
    is_active: subscription?.is_active,
    expired: subscription?.expired,
    result: completedSteps.subscription,
  });

  // Показываем блок онбординга если хотя бы один из шагов не завершен
  // Примечание: MainWorker теперь используется ТОЛЬКО для онбординга
  // Переключение на MainWorker2 происходит в MainWorkerWrapper
  const showOnboarding = !completedSteps.license || !completedSteps.portfolio || !completedSteps.subscription || !completedSteps.firstResponse;

  console.log('🔍 MainWorker - Onboarding display logic:', {
    completedSteps,
    showOnboarding,
    hasWorkDirection,
    portfolioCount,
  });

  // Обработчик нажатия на шаг онбординга
  const handleStepPress = async (action) => {
    if (action === 'PersonalData') {
      // Открываем шторку загрузки лицензии
      setShowLicenseSheet(true);
    } else if (action === 'Portfolio') {
      // Открываем экран портфолио (существующий экран)
      navigation.navigate('Portfolio');
    } else if (action === 'Subscription') {
      // Открываем экран подписок
      navigation.navigate('Subscription');
    } else if (action === 'AvailableOrders') {
      // Открываем экран доступных заказов
      navigation.navigate('AvailableOrders');
    }
  };

  // Обработчик загрузки лицензии
  const handleLicenseUpload = async (data) => {
    try {
      console.log('📤 Uploading license...', {
        fileName: data.file.name,
        direction: data.direction,
      });

      // Подготовка FormData для загрузки
      const formData = new FormData();
      formData.append('license_file', {
        uri: data.file.uri,
        type: data.file.type,
        name: data.file.name,
      });

      // Загружаем лицензию
      const uploadResponse = await retryApiCall(() =>
        api.user.uploadLicense(formData),
      );

      console.log('📥 License upload response:', JSON.stringify(uploadResponse, null, 2));

      if (!uploadResponse.success) {
        throw new Error(uploadResponse.message || 'Failed to upload license');
      }

      console.log('✅ License uploaded successfully');

      // Обновляем направление работы (это также может сбросить верификацию, если направление изменилось)
      const workSettings = {
        'work-settings': [
          {
            direction: data.direction,
            types: [],
          },
        ],
      };

      const settingsResponse = await retryApiCall(() =>
        api.user.setWorkSettings(workSettings),
      );

      if (!settingsResponse.success) {
        console.warn('⚠️ Failed to update work settings, but license uploaded');
      }

      console.log('✅ Work settings updated');

      // ✅ Получаем обновленные данные пользователя и обновляем Redux
      try {
        console.log('🔄 Fetching updated user data...');
        const userResponse = await retryApiCall(() => api.user.apiUserMe());
        console.log('📥 User data response FULL:', userResponse);
        console.log('📥 User data response.data:', userResponse?.data);
        console.log('📥 User data response.result:', userResponse?.result);
        console.log('📥 User data response.user:', userResponse?.user);
        
        if (userResponse && userResponse.success) {
          // ✅ ИСПРАВЛЕНИЕ: Правильно извлекаем user data из вложенных структур
          let freshUserData = null;
          
          // Приоритет: сначала ищем вложенный user объект, потом плоские данные
          if (userResponse.data?.user) {
            freshUserData = userResponse.data.user;
          } else if (userResponse.result?.user) {
            freshUserData = userResponse.result.user;
          } else if (userResponse.user) {
            freshUserData = userResponse.user;
          } else if (userResponse.data) {
            freshUserData = userResponse.data;
          } else if (userResponse.result) {
            freshUserData = userResponse.result;
          }
          
          console.log('🔍 Extracted freshUserData:', {
            verification_status: freshUserData?.verification_status,
            license_file_path: freshUserData?.license_file_path,
          });
          
          if (freshUserData) {
            console.log('✅ Dispatching SET_USERDATA:', {
              verification_status: freshUserData.verification_status,
              license_file_path: freshUserData.license_file_path,
            });
            dispatch({
              type: 'SET_USERDATA',
              payload: freshUserData,
            });
            console.log('✅ User data updated in Redux after license upload');
          } else {
            console.warn('⚠️ No user data in response');
          }
        } else {
          console.warn('⚠️ User data fetch unsuccessful');
        }
      } catch (userError) {
        console.error('❌ Error fetching user data:', userError);
        // Продолжаем выполнение даже если не удалось получить userData
      }

      // Показываем уведомление
      notifySuccess(
        t('Success'),
        t('License uploaded successfully and sent for review'),
      );

      // ✅ ОПТИМИЗАЦИЯ: НЕ вызываем handleRefresh - Redux уже обновлен через dispatch выше
      // Компонент автоматически ре-рендерится с новыми данными
      // Дополнительный API запрос создаст ненужную нагрузку и может вызвать цикл обновлений
    } catch (error) {
      console.error('❌ License upload error:', error);
      notifyError(t('Error'), error.message || t('Failed to upload license'));
      throw error;
    }
  };

  // Обработчик добавления работы в портфолио
  const handlePortfolioAdd = async (data) => {
    try {
      console.log('📤 Adding portfolio item...', {
        title: data.title,
        imagesCount: data.images.length,
      });

      // Подготовка FormData для загрузки
      const formData = new FormData();
      formData.append('title', data.title);
      if (data.description) {
        formData.append('description', data.description);
      }

      // Добавляем изображения
      data.images.forEach((image, index) => {
        formData.append(`images[${index}]`, {
          uri: image.uri,
          type: image.type,
          name: image.name,
        });
      });

      // TODO: Когда будет готов API endpoint для портфолио, раскомментируйте:
      // const response = await retryApiCall(() =>
      //   api.portfolio.create(formData),
      // );
      //
      // if (!response.success) {
      //   throw new Error(response.message || 'Failed to add portfolio item');
      // }

      console.log('✅ Portfolio item added successfully (mock)');

      // Показываем уведомление
      notifySuccess(
        t('Success'),
        t('Portfolio item added successfully'),
      );

      // Обновляем данные пользователя
      await handleRefresh();
    } catch (error) {
      console.error('❌ Portfolio add error:', error);
      notifyError(t('Error'), error.message || t('Failed to add portfolio item'));
      throw error;
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      {/* Шапка с приветствием */}
      <WelcomeHeader
        userData={userData}
        notificationsCount={notificationsCount}
        portfolioCount={portfolioCount}
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onPortfolioPress={() => navigation.navigate('Portfolio')}
        onAvatarPress={() => navigation.navigate('PersonalData')}
      />

      {/* Разделитель */}
      <View style={{height: 1, backgroundColor: '#E5E7EB'}} />

      {/* Основной контент */}
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 100, // Tab Bar + extra space
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#10B981"
            colors={['#10B981']}
          />
        }>
        {/* Блок 2: Предупреждение о верификации (условный) */}
        {/* Показываем ТОЛЬКО если:
            1. verification_status === 4 (NotUploaded - лицензия сброшена)
            2. И hasWorkDirection === true (направление выбрано)
            Это значит: пользователь был верифицирован, поменял направление, 
            и теперь нужно загрузить новую лицензию
        */}
        {/* Блок 2: Алерт верификации (статус 0=Pending, 2=Rejected, 4=NotUploaded) */}
        {(licenseStatus === 0 || licenseStatus === 2 || licenseStatus === 4) && hasWorkDirection && (
          <VerificationAlert
            licenseStatus={licenseStatus}
            onPress={() => setShowLicenseSheet(true)}
          />
        )}

        {/* Блок 3: Hero Section с преимуществами */}
        <HeroSectionWorker />

        {/* Блок 3.5: Онбординг (условно - только для новых пользователей) */}
        {showOnboarding && (
          <GettingStartedSteps
            completedSteps={completedSteps}
            onStepPress={handleStepPress}
            licenseStatus={licenseStatus}
          />
        )}

        {/* Блоки для новых пользователей (Main 1.0) */}
        {showOnboarding && (
          <>
            {/* Блок 4: Доступные заказы */}
            <AvailableOrdersPreview
              orders={
                !hasWorkDirection && (!availableOrders || availableOrders.length === 0)
                  ? // Если направление не выбрано И нет заказов - показываем mock данные
                    [
                      {
                        id: 'mock-1',
                        title: t('Sample Order 1'),
                        category: 'repair_and_construction',
                        budget: '5,000',
                        currency: 'AED',
                        created_at: new Date().toISOString(),
                      },
                      {
                        id: 'mock-2',
                        title: t('Sample Order 2'),
                        category: 'electrical',
                        budget: '3,500',
                        currency: 'AED',
                        created_at: new Date().toISOString(),
                      },
                      {
                        id: 'mock-3',
                        title: t('Sample Order 3'),
                        category: 'plumbing',
                        budget: '2,800',
                        currency: 'AED',
                        created_at: new Date().toISOString(),
                      },
                    ]
                  : availableOrders || []
              }
              onOrderPress={order =>
                navigation.navigate('OrderWorker', {orderId: order.id})
              }
              onViewAllPress={() => navigation.navigate('AvailableOrders')}
              isBlurred={!hasWorkDirection} // ✅ Блюрим если направление не выбрано
              onUnlockPress={() => setShowLicenseSheet(true)} // ✅ Открываем шторку выбора направления
            />
          </>
        )}
      </ScrollView>

      {/* Шторки для онбординга */}
      <LicenseUploadSheet
        visible={showLicenseSheet}
        onClose={() => {
          setShowLicenseSheet(false);
          // ✅ ОПТИМИЗАЦИЯ: Не вызываем handleRefresh здесь, так как данные уже обновлены в handleLicenseUpload
          // Это ускоряет появление VerificationAlert после загрузки лицензии
        }}
        onDirectionChanged={() => {
          // ✅ НЕ вызываем handleRefresh - LicenseUploadSheet уже обновил Redux через dispatch
          // Компонент автоматически ре-рендерится с новыми данными
          console.log('🔄 Direction changed - Redux already updated');
        }}
        onSubmit={handleLicenseUpload}
        licenseStatus={licenseStatus} // ✅ Передаем актуальный статус из хука
        hasWorkDirection={hasWorkDirection} // ✅ Передаем флаг наличия направления
        userData={userData} // ✅ Передаем userData напрямую
      />

      <PortfolioAddSheet
        visible={showPortfolioSheet}
        onClose={() => setShowPortfolioSheet(false)}
        onSubmit={handlePortfolioAdd}
      />
    </View>
  );
};

export default MainWorker;
