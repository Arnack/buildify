import React, {useState, useRef, useEffect} from 'react';
import {View, FlatList, StyleSheet, RefreshControl, StatusBar, Animated} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Компоненты из AvailableOrders (переиспользуем)
import AvailableOrdersHeader from '../AvailableOrders/components/AvailableOrdersHeader';
import PlatformInfoBanner from '../AvailableOrders/components/PlatformInfoBanner';
import OrderCardSkeleton from '../AvailableOrders/components/OrderCardSkeleton';
import EmptyOrdersState from '../AvailableOrders/components/EmptyOrdersState';
import ContextBanner from '../../components/premium/ContextBanner';

// Карточка "Моих заказов"
import MyOrderCardPremium from '../../components/MyOrderCard_Premium';

// Новые компоненты для табов
import OrdersTabNavigation from '../OrdersList/components/OrdersTabNavigation';

// Модальное окно первого отклика
import FirstResponseModal from './components/FirstResponseModal';

// Хук
import {useMyOrdersExecutor} from './hooks/useMyOrdersExecutor';

/**
 * Экран "Мои заказы" для исполнителя
 * Премиум дизайн в соответствии с фирменным стилем
 * 
 * Отображает:
 * - Информационный баннер о лимитах
 * - Таб-навигацию: "Отклики" | "В работе"
 * - Список заказов с разными действиями
 */
const MyOrdersExecutor = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const [activeTab, setActiveTab] = useState('responses'); // 'responses' | 'inWork'
  const insets = useSafeAreaInsets();
  
  // Redux состояние для уведомлений
  const notifications = useSelector(state => state.notifications);
  const notificationsCount = notifications?.unread_count || 0;
  
  // Состояние для отображения дисклеймеров
  const [showResponsesDisclaimer, setShowResponsesDisclaimer] = useState(true);
  const [showInWorkDisclaimer, setShowInWorkDisclaimer] = useState(true);
  
  // Состояние для модального окна первого отклика
  const [showFirstResponseModal, setShowFirstResponseModal] = useState(false);
  
  // Анимация для плавного появления экрана при первой загрузке
  const screenFadeAnim = useRef(new Animated.Value(0)).current;

  // Получаем данные и методы из хука
  const {
    orders,
    responsesOrders,
    inWorkOrders,
    loading,
    refreshing,
    error,
    handleRefresh,
    handleWithdrawResponse,
    handleOrderAction,
    fetchOrders, // ✅ Добавляем fetchOrders для принудительного обновления
  } = useMyOrdersExecutor();
  
  /**
   * Загрузка сохраненного состояния дисклеймеров
   */
  useEffect(() => {
    loadDisclaimersState();
  }, []);
  
  /**
   * Обработка параметров навигации
   * Срабатывает при переходе с экрана "Доступные заказы" после отклика
   */
  useEffect(() => {
    let shouldRefresh = false;
    
    if (route.params?.activeTab) {
      setActiveTab(route.params.activeTab);
      shouldRefresh = true; // ✅ Если пришел параметр activeTab - обновляем данные
    }
    
    // Показ модального окна для первого отклика
    if (route.params?.showFirstResponseModal) {
      console.log('🎉 [MyOrdersExecutor] Showing first response modal');
      setShowFirstResponseModal(true);
      // Очищаем параметр чтобы модальное окно не показывалось повторно
      navigation.setParams({ showFirstResponseModal: undefined });
    } else {
      console.log('ℹ️ [MyOrdersExecutor] Not first response, skipping modal:', {
        showFirstResponseModal: route.params?.showFirstResponseModal,
        hasParams: !!route.params
      });
    }
    
    // Подсветка нового заказа (опционально, можно реализовать позже)
    if (route.params?.highlightOrderId) {
      console.log('[MyOrdersExecutor] Highlight order:', route.params.highlightOrderId);
      shouldRefresh = true; // ✅ Если пришел новый заказ - обновляем данные
      // TODO: Анимация подсветки нового заказа
      navigation.setParams({ highlightOrderId: undefined });
    }
    
    // ✅ Принудительно обновляем данные если пришли параметры навигации
    if (shouldRefresh) {
      console.log('[MyOrdersExecutor] Refreshing orders after navigation with params');
      // Небольшая задержка чтобы бэкенд успел обработать отклик
      setTimeout(() => {
        fetchOrders(false);
      }, 300);
    }
  }, [route.params, fetchOrders]);
  
  const loadDisclaimersState = async () => {
    try {
      const responsesState = await AsyncStorage.getItem('@my_orders_responses_disclaimer_dismissed');
      const inWorkState = await AsyncStorage.getItem('@my_orders_inwork_disclaimer_dismissed');
      
      if (responsesState !== null) {
        setShowResponsesDisclaimer(!JSON.parse(responsesState));
      }
      if (inWorkState !== null) {
        setShowInWorkDisclaimer(!JSON.parse(inWorkState));
      }
    } catch (error) {
      console.error('Error loading disclaimers state:', error);
    }
  };
  
  /**
   * Обработчик закрытия дисклеймера "Отклики"
   */
  const handleDismissResponsesDisclaimer = async () => {
    try {
      await AsyncStorage.setItem('@my_orders_responses_disclaimer_dismissed', JSON.stringify(true));
      setShowResponsesDisclaimer(false);
    } catch (error) {
      console.error('Error saving responses disclaimer state:', error);
    }
  };
  
  /**
   * Обработчик закрытия дисклеймера "В работе"
   */
  const handleDismissInWorkDisclaimer = async () => {
    try {
      await AsyncStorage.setItem('@my_orders_inwork_disclaimer_dismissed', JSON.stringify(true));
      setShowInWorkDisclaimer(false);
    } catch (error) {
      console.error('Error saving in work disclaimer state:', error);
    }
  };
  
  /**
   * Плавное появление экрана при первой загрузке
   */
  useEffect(() => {
    Animated.timing(screenFadeAnim, {
          toValue: 1,
      duration: 300,
          useNativeDriver: true,
    }).start();
  }, []);

  /**
   * Обработчик кнопки "Назад"
   */
  const goBack = () => {
    navigation.goBack();
  };

  /**
   * Фильтрованные заказы в зависимости от активной вкладки
   */
  const filteredOrders = activeTab === 'responses' ? responsesOrders : inWorkOrders;

  /**
   * Рендер карточки заказа с анимацией
   */
  const renderOrderCard = ({item, index}) => (
    <MyOrderCardPremium
      order={item}
      onPress={() => navigation.navigate('OrderWorker', {orderId: item.id})}
      index={index}
      hideResponsesCount={false}
    />
  );

  /**
   * Пустое состояние с анимацией
   */
  const AnimatedEmptyState = () => {
    // Если загрузка - показываем skeleton
    if (loading && orders.length === 0) {
      return (
        <View style={styles.skeletonContainer}>
          <OrderCardSkeleton />
          <OrderCardSkeleton />
          <OrderCardSkeleton />
        </View>
      );
    }

    // Если нет заказов - показываем пустое состояние
    if (!loading && filteredOrders.length === 0) {
      return (
        <EmptyOrdersState
          mode={activeTab}
          onAction={() => {
            if (activeTab === 'responses') {
              navigation.navigate('AvailableOrders');
            } else {
              setActiveTab('responses');
            }
          }}
        />
      );
    }

    return null;
  };

  /**
   * Key extractor для FlatList
   */
  const keyExtractor = item => item.id.toString();
  const TAB_BAR_HEIGHT = 64;
  const listPaddingBottom = TAB_BAR_HEIGHT + 32 + insets.bottom;
  const contentContainerStyle =
    filteredOrders.length === 0
      ? [styles.emptyContentContainer, {paddingBottom: listPaddingBottom}]
      : [styles.contentContainer, {paddingBottom: listPaddingBottom}];

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Animated.View style={{flex: 1, opacity: screenFadeAnim}}>
        {/* Заголовок */}
        <AvailableOrdersHeader
          title={t('myOrders.title')}
          onBack={goBack}
            showHeaderActions={true}
            notificationsCount={notificationsCount}
            onNotificationsPress={() => navigation.navigate('Notifications')}
            onArchivePress={() => navigation.navigate('ArchivedOrders')}
            showArchive={true}
        />

          {/* Статичный header (баннер + табы) - не анимируется */}
          <View style={styles.headerContainer}>
            {/* Информационный баннер в режиме "myOrders" */}
            <PlatformInfoBanner mode="myOrders" />
            
            {/* Таб-навигация */}
            <OrdersTabNavigation
              activeTab={activeTab}
              onTabChange={setActiveTab}
              responsesCount={responsesOrders.length}
              inWorkCount={inWorkOrders.length}
            />
            
            {/* Дисклеймер в зависимости от активной вкладки */}
            {activeTab === 'responses' && showResponsesDisclaimer && (
              <View style={styles.disclaimerContainer}>
                <ContextBanner
                  type="info"
                  icon="bulb"
                  backgroundColor="#FFF7ED"
                  borderColor="#FB923C"
                  textColor="#9A3412"
                  iconColor="#FB923C"
                  message={t('myOrders.responses.disclaimer')}
                  dismissible={true}
                  onDismiss={handleDismissResponsesDisclaimer}
                />
              </View>
            )}
            
            {activeTab === 'inWork' && showInWorkDisclaimer && (
              <View style={styles.disclaimerContainer}>
                <ContextBanner
                  type="info"
                  icon="bulb"
                  backgroundColor="#FFF7ED"
                  borderColor="#FB923C"
                  textColor="#9A3412"
                  iconColor="#FB923C"
                  message={t('myOrders.inWork.disclaimer')}
                  dismissible={true}
                  onDismiss={handleDismissInWorkDisclaimer}
                />
              </View>
            )}
          </View>

          {/* Список заказов - только карточки с анимацией */}
          <FlatList
            data={filteredOrders}
            renderItem={renderOrderCard}
            keyExtractor={keyExtractor}
            ListEmptyComponent={AnimatedEmptyState}
            contentContainerStyle={contentContainerStyle}
            // Pull-to-refresh с фирменным цветом
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#3B82F6"
                colors={['#3B82F6']}
              />
            }
            // Оптимизация производительности
            maxToRenderPerBatch={5}
            updateCellsBatchingPeriod={100}
            initialNumToRender={5}
            windowSize={10}
            removeClippedSubviews={true}
            // Дополнительная настройка
            showsVerticalScrollIndicator={false}
          />
        </Animated.View>
      </SafeAreaView>
      
      {/* Модальное окно первого отклика */}
      <FirstResponseModal
        visible={showFirstResponseModal}
        onClose={() => setShowFirstResponseModal(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB', // Фирменный фон приложения
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  skeletonContainer: {
    paddingHorizontal: 16,
  },
  contentContainer: {
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  emptyContentContainer: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  disclaimerContainer: {
    marginTop: 12,
  },
});

export default MyOrdersExecutor;

