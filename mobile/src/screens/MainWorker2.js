import React, {useRef, useEffect, useState} from 'react';
import {View, ScrollView, RefreshControl, Animated} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';

// Hooks
import {useWorkerMainScreen} from './MainWorker/hooks/useWorkerMainScreen';

// Skeleton loader
import {WorkerMainScreenSkeleton} from '../components/SkeletonLoader';

// Existing components from MainWorker
import WelcomeHeader from './MainWorker/components/WelcomeHeader';
import QuickStats from './MainWorker/components/QuickStats';
import AvailableOrdersPreview from './MainWorker/components/AvailableOrdersPreview';
import LicenseUploadSheet from './MainWorker/components/LicenseUploadSheet';

// New components for MainWorker2
import QuickAccessCard from './MainWorker2/components/QuickAccessCard';

// Premium components
import {EmptyState} from '../components/premium';

/**
 * Главный экран 2.0 для исполнителя (после завершения онбординга)
 * 
 * Показывается после:
 * - Верификации лицензии
 * - Добавления портфолио
 * - Покупки подписки
 * - Первого отклика
 */
const MainWorker2 = ({navigation, route}) => {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // States
  const [showLicenseSheet, setShowLicenseSheet] = useState(false);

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
    hasWorkDirection,
    workDirectionKey,
    handleRefresh,
  } = useWorkerMainScreen(navigation);

  // Проверяем параметры навигации для открытия шторки
  useEffect(() => {
    if (route.params?.openLicenseSheet) {
      setShowLicenseSheet(true);
      // Очищаем параметр после открытия
      navigation.setParams({openLicenseSheet: undefined});
    }
  }, [route.params?.openLicenseSheet]);

  // Анимация при загрузке
  useEffect(() => {
    if (!loading) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [loading]);

  // Skeleton при первой загрузке
  if (loading && !userData) {
    return <WorkerMainScreenSkeleton />;
  }

  // Error state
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
            title={t('main_worker_2.error_loading')}
            message={error}
            actionText={t('main_worker_2.retry')}
            actionIcon="refresh"
            onActionPress={handleRefresh}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 100,
        }}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={handleRefresh}
            tintColor="#3B82F6"
            colors={['#3B82F6']}
          />
        }>
        
        {/* Header with fade-in animation */}
        <Animated.View style={{opacity: fadeAnim, transform: [{translateY: slideAnim}]}}>
          <WelcomeHeader
            userData={userData}
            notificationsCount={notificationsCount}
            portfolioCount={portfolioCount}
            onAvatarPress={() => navigation.navigate('WorkerProfile')}
            onNotificationsPress={() => navigation.navigate('Notifications')}
            onPortfolioPress={() => navigation.navigate('Portfolio')}
          />
        </Animated.View>

        {/* Quick Access Block with stagger animation */}
        <Animated.View 
          style={{
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}],
            marginTop: 24,
          }}>
          <QuickAccessCard
            userData={userData}
            portfolioCount={portfolioCount}
            isVerified={isVerified}
            workDirectionKey={workDirectionKey}
            onLicensePress={() => setShowLicenseSheet(true)}
            onPortfolioPress={() => navigation.navigate('Portfolio')}
            onSubscriptionPress={() => navigation.navigate('Subscription')}
          />
        </Animated.View>

        {/* Quick Stats with stagger animation */}
        <Animated.View 
          style={{
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}],
          }}>
          <QuickStats
            availableOrdersCount={
              stats?.availableOrdersCount ?? availableOrders?.length ?? 0
            }
            pendingResponsesCount={stats?.pendingResponsesCount || 0}
            activeOrdersCount={stats?.activeOrdersCount || 0}
            onAvailablePress={() => navigation.navigate('AvailableOrders')}
            onPendingPress={() =>
              navigation.navigate('MainStack', {
                screen: 'OrdersList',
                params: {initialTab: 'responses'},
              })
            }
            onActivePress={() =>
              navigation.navigate('MainStack', {
                screen: 'OrdersList',
                params: {initialTab: 'in_work'},
              })
            }
          />
        </Animated.View>

        {/* Available Orders Preview with stagger animation */}
        <Animated.View 
          style={{
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}],
          }}>
          <AvailableOrdersPreview
            orders={availableOrders || []}
            onOrderPress={(order) => navigation.navigate('OrderWorker', {
              orderId: order.id
            })}
            onViewAllPress={() => navigation.navigate('AvailableOrders')}
            isBlurred={false}
          />
        </Animated.View>

      </ScrollView>

      {/* License Upload Sheet */}
      <LicenseUploadSheet
        visible={showLicenseSheet}
        onClose={() => setShowLicenseSheet(false)}
        currentLicense={userData?.license_file_path}
        currentDirection={userData?.work_direction}
        onSuccess={handleRefresh}
      />
    </View>
  );
};

export default MainWorker2;

