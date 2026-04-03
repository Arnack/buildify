import React from 'react';
import {View, FlatList, StyleSheet, RefreshControl, StatusBar, Animated, TouchableOpacity, Text} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useNavigation} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import Ionicons from 'react-native-vector-icons/Ionicons';

// Компоненты
import AvailableOrdersHeader from './components/AvailableOrdersHeader';
import PlatformInfoBanner from './components/PlatformInfoBanner';
import OrderCardEnhanced from './components/OrderCardEnhanced';
import OrderCardSkeleton from './components/OrderCardSkeleton';
import PaginationLoader from './components/PaginationLoader';
import EmptyOrdersState from './components/EmptyOrdersState';

// Хук
import {useAvailableOrders} from './hooks/useAvailableOrders';

/**
 * Экран "Доступные заказы" для исполнителя
 * Премиум дизайн в соответствии с фирменным стилем
 * 
 * Отображает:
 * - Информационный баннер о логике платформы и лимитах
 * - Список доступных заказов с пагинацией
 * - Кнопки отклика на заказы
 * - Skeleton loading для плавной загрузки
 */
const AvailableOrders = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  
  // Redux состояние для уведомлений
  const notifications = useSelector(state => state.notifications);
  const notificationsCount = notifications?.unread_count || 0;

  // Получаем данные и методы из хука
  const {
    orders,
    remainingLeads,
    totalLeads,
    tariffName,
    loading,
    refreshing,
    isLoadingMore,
    respondingOrderId,
    hasMore,
    error,
    loadMore,
    handleRefresh,
    handleRespond,
    hasRespondedToOrder,
    retryLoad,
  } = useAvailableOrders();

  /**
   * Обработчик кнопки "Назад"
   */
  const goBack = () => {
    navigation.goBack();
  };

  /**
   * Рендер карточки заказа с индексом для анимации
   */
  const renderOrderCard = ({item, index}) => {
    return (
      <OrderCardEnhanced
        order={item}
        onRespond={() => handleRespond(item.id, navigation)}
        isLoading={respondingOrderId === item.id}
        hasResponded={hasRespondedToOrder(item.id)}
        index={index}
      />
    );
  };

  /**
   * Заголовок списка (баннер с информацией)
   */
  const ListHeaderComponent = () => (
    <View style={styles.headerContainer}>
      <PlatformInfoBanner mode="availableOrders" />
    </View>
  );

  /**
   * Футер списка (индикатор загрузки следующей страницы)
   */
  const ListFooterComponent = () => {
    if (isLoadingMore && hasMore) {
      return <PaginationLoader />;
    }
    return null;
  };

  /**
   * Пустое состояние
   */
  const ListEmptyComponent = () => {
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
    if (!loading && orders.length === 0) {
      return <EmptyOrdersState />;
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
    orders.length === 0
      ? [styles.emptyContentContainer, {paddingBottom: listPaddingBottom}]
      : [styles.contentContainer, {paddingBottom: listPaddingBottom}];

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <SafeAreaView style={styles.container} edges={['bottom']}>
        {/* Заголовок */}
        <AvailableOrdersHeader
          title={t('availableOrders.title')}
          onBack={goBack}
          showHeaderActions={true}
          notificationsCount={notificationsCount}
          onNotificationsPress={() => navigation.navigate('Notifications')}
          onArchivePress={() => navigation.navigate('ArchivedOrders')}
          showArchive={true}
        />

        {/* Список заказов */}
        <View style={{flex: 1}}>
          <FlatList
            data={orders}
            renderItem={renderOrderCard}
            keyExtractor={keyExtractor}
            ListHeaderComponent={ListHeaderComponent}
            ListFooterComponent={ListFooterComponent}
            ListEmptyComponent={ListEmptyComponent}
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
            // Пагинация
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            // Оптимизация производительности
            maxToRenderPerBatch={5}
            updateCellsBatchingPeriod={100}
            initialNumToRender={5}
            windowSize={10}
            removeClippedSubviews={true}
            // Дополнительная настройка
            showsVerticalScrollIndicator={false}
          />
        </View>
      </SafeAreaView>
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
});

export default AvailableOrders;
