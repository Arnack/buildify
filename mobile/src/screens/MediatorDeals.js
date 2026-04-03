import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../components/Text';
import {useTranslation} from 'react-i18next';
import {api, retryApiCall} from '../services';
import {notifyError, notifySuccess} from '../services/notify';
import {formatPrice} from '../utils/orderUtils';
import {getWorkDirectionName} from '../utils/workTranslations';
import {
  PremiumCard,
  CardContent,
  EmptyState,
} from '../components/premium';
import {OrdersListSkeleton} from '../components/SkeletonLoader';
import ActiveDealCard from '../components/mediator/ActiveDealCard';

const STATUS_COLORS = {
  0: '#FFA500', // SearchExecutor - orange
  1: '#FF6B6B', // Cancelled - red
  2: '#4ECDC4', // SelectingExecutor - turquoise
  3: '#45B7D1', // ExecutorSelected - blue
  4: '#96CEB4', // InWork - green
  5: '#FFEAA7', // AwaitingConfirmation - yellow
  6: '#FF7675', // Rejected - red
  7: '#00B894', // Closed - dark green
  8: '#6C5CE7', // Completed - purple
  // Новые цвета для статусов посредника
  10: '#55A3FF', // Step 1 - blue
  11: '#FD79A8', // Step 2 - pink
  12: '#FDCB6E', // Step 3 - yellow
  13: '#636E72', // Archived - gray
};

const STATUS_NAMES = {
  0: 'Looking for performer',
  1: 'Cancelled',
  2: 'Selecting performer',
  3: 'Performer selected',
  4: 'In progress',
  5: 'Awaiting confirmation',
  6: 'Rejected',
  7: 'Closed',
  8: 'Completed',
  // Новые статусы для посредника
  10: 'Step 1: Details',
  11: 'Step 2: Executor',
  12: 'Step 3: Implementation',
  13: 'Archived',
};

export default function MediatorDeals({navigation, route}) {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deals, setDeals] = useState([]);
  const [availableOrders, setAvailableOrders] = useState([]);
  // Используем параметр initialTab из маршрута, если он передан
  const [activeTab, setActiveTab] = useState(route?.params?.initialTab || 'active'); // 'active' or 'available'

  const goBack = () => {
    navigation.goBack();
  };

  // Loading active deals
  const loadActiveDeals = async () => {
    try {
      const response = await retryApiCall(() => api.mediator.getActiveDeals());
      if (response.success) {
        const dealsData = response.result || [];
        // Сортируем активные сделки от новых к старым по дате создания
        const sortedDeals = dealsData.sort((a, b) => {
          const dateA = new Date(a.created_at || 0);
          const dateB = new Date(b.created_at || 0);
          return dateB.getTime() - dateA.getTime(); // Убывающий порядок (новые первые)
        });
        setDeals(sortedDeals);
      }
    } catch (error) {
      console.error('Error loading active deals:', error);
      notifyError(t('Error'), t('Failed to load active deals'));
    }
  };

  // Loading available orders
  const loadAvailableOrders = async () => {
    try {
      const response = await retryApiCall(() =>
        api.mediator.getAvailableOrders(),
      );
      if (response.success) {
        const ordersData = response.result || [];
        // Сортируем доступные заказы от новых к старым по дате создания
        const sortedOrders = ordersData.sort((a, b) => {
          const dateA = new Date(a.created_at || 0);
          const dateB = new Date(b.created_at || 0);
          return dateB.getTime() - dateA.getTime(); // Убывающий порядок (новые первые)
        });
        setAvailableOrders(sortedOrders);
      }
    } catch (error) {
      console.error('Error loading available orders:', error);
      notifyError(t('Error'), t('Failed to load available orders'));
    }
  };

  // Loading all data
  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([loadActiveDeals(), loadAvailableOrders()]);
    } finally {
      setLoading(false);
    }
  };

  // Data refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Take order to work
  const takeOrder = async orderId => {
    try {
      const response = await api.mediator.takeOrder(orderId);
      if (response.success) {
        notifySuccess(t('Order taken successfully'));
        await loadData(); // Refresh data

        // Автоматически переходим к workflow для взятого заказа
        navigation.navigate('MediatorOrderSteps', {orderId});
      } else {
        notifyError(t('Error'), response.message || t('Failed to take order'));
      }
    } catch (error) {
      console.error('Error taking order:', error);
      notifyError(t('Error'), t('Failed to take order'));
    }
  };

  // Update order status
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await api.mediator.updateOrderStatus(orderId, {
        status: newStatus,
      });
      if (response.success) {
        notifySuccess(t('Status updated successfully'));
        await loadActiveDeals(); // Refresh active deals
      } else {
        notifyError(
          t('Error'),
          response.message || t('Failed to update status'),
        );
      }
    } catch (error) {
      console.error('Error updating status:', error);
      notifyError(t('Error'), t('Failed to update status'));
    }
  };

  // Navigate to order details
  const navigateToOrderDetails = (orderId, orderStatus) => {
    // Посредник всегда использует свой специальный экран MediatorOrderSteps
    // чтобы избежать проблем с доступом к откликам на заказы
    navigation.navigate('MediatorOrderSteps', {orderId});
  };

  // Загружаем данные при монтировании компонента
  useEffect(() => {
    loadData();
  }, []);

  // Управление StatusBar при фокусе экрана (для плавных переходов)
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content');
      StatusBar.setBackgroundColor('#F9FAFB');
    }, []),
  );

  // Автоматически обновляем данные при возврате на экран
  useFocusEffect(
    useCallback(() => {
      console.log('[MediatorDeals] Screen focused, refreshing data');
      
      // Проверяем, передан ли параметр initialTab и обновляем activeTab
      if (route?.params?.initialTab) {
        console.log('[MediatorDeals] Setting active tab to:', route.params.initialTab);
        setActiveTab(route.params.initialTab);
        
        // Сбрасываем параметр после использования, чтобы при следующем фокусе
        // не переключалась вкладка автоматически
        navigation.setParams({initialTab: undefined});
      }
      
      loadData();
    }, [route?.params?.initialTab]),
  );

  // Рендер карточки активной сделки
  const renderActiveDeal = deal => (
    <View key={deal.id} style={{marginBottom: 12}}>
      <ActiveDealCard
        deal={deal}
        onPress={navigateToOrderDetails}
      />
    </View>
  );

  // Рендер карточки доступного заказа (такой же стиль, как на главной)
  const renderAvailableOrder = order => {
    // Получаем название категории
      const directionMapping = {
        5: 'repair_and_construction',
        6: 'handyman_services',
        7: 'air_conditioning',
        8: 'painting_and_finishing',
        9: 'electrical',
        10: 'plumbing',
        11: 'cleaning',
        12: 'custom_furniture',
        13: 'interior_design',
        14: 'landscape_design',
        15: 'roofing_and_facade',
        16: 'building_construction',
      };
    const workDirectionId = order.work_direction;
    const categoryKey = directionMapping[workDirectionId] || workDirectionId;
    const categoryName = categoryKey ? getWorkDirectionName(categoryKey) : t('Category not specified');

    // Форматируем дату и время создания
    const formatDateTime = (dateString) => {
      if (!dateString) return '';
      try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        
        return `${day}.${month}.${year} ${hours}:${minutes}`;
      } catch {
        return dateString;
      }
    };

    return (
      <TouchableOpacity
        key={order.id}
        style={{
          backgroundColor: '#EFF6FF', // Светло-синий фон
          borderRadius: 12,
          padding: 16,
          borderWidth: 1,
          borderColor: '#DBEAFE', // Синяя граница
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 1},
          shadowOpacity: 0.05,
          shadowRadius: 2,
          elevation: 1,
          marginBottom: 12,
        }}
        onPress={() =>
          navigation.navigate('MediatorOrderDetails', {
            orderId: order.id,
            isAvailable: true,
          })
        }>
        {/* Title */}
        <Text
          style={{
            fontSize: 16,
            fontWeight: '700',
            color: '#111827',
            marginBottom: 8,
            lineHeight: 22,
          }}>
          {order.title || `${t('Order')} #${order.id}`}
        </Text>

        {/* Category */}
        <Text
          style={{
            fontSize: 14,
            color: '#6B7280',
            marginBottom: 6,
            lineHeight: 20,
          }}>
          {categoryName}
        </Text>

        {/* Дата и время создания */}
        {order.created_at && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginBottom: 8,
            }}>
            <Ionicons name="time-outline" size={16} color="#6B7280" />
            <Text
              style={{
                fontSize: 13,
                color: '#6B7280',
                lineHeight: 18,
              }}>
              {formatDateTime(order.created_at)}
            </Text>
          </View>
        )}

        {/* Budget */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          }}>
          <Ionicons name="cash-outline" size={16} color="#3B82F6" />
          <Text
            style={{
              fontSize: 15,
              fontWeight: '600',
              color: '#3B82F6', // Синий цвет
              lineHeight: 20,
            }}>
            {t('Budget')}: {formatPrice(order.max_amount || 0)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Loading State - Premium loader
  if (loading) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        {/* Premium Header */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            paddingTop: insets.top + 16,
            paddingBottom: 16,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            borderBottomWidth: 1,
            borderBottomColor: '#E5E7EB',
          }}>
          <TouchableOpacity
            onPress={goBack}
            style={{
              width: 40,
              height: 40,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text
            style={{
              flex: 1,
              fontSize: 20,
              fontWeight: '700',
              color: '#111827',
              marginLeft: 12,
              lineHeight: 28,
            }}>
            {t('My Deals')}
          </Text>
        </View>

        {/* Loading Content */}
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{marginTop: 16, fontSize: 14, color: '#6B7280'}}>
            {t('Loading deals...')}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      
      {/* Premium Header */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          paddingTop: insets.top + 16,
          paddingBottom: 16,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          borderBottomWidth: 1,
          borderBottomColor: '#E5E7EB',
        }}>
        <TouchableOpacity
          onPress={goBack}
          style={{
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text
          style={{
            flex: 1,
            fontSize: 20,
            fontWeight: '700',
            color: '#111827',
            marginLeft: 12,
            lineHeight: 28,
          }}>
          {t('My Deals')}
        </Text>
      </View>

      {/* Premium Tabs */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: '#E5E7EB',
        }}>
        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 16,
            alignItems: 'center',
            borderBottomWidth: activeTab === 'active' ? 3 : 0,
            borderBottomColor: '#3B82F6',
          }}
          onPress={() => setActiveTab('active')}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: activeTab === 'active' ? '700' : '500',
              color: activeTab === 'active' ? '#3B82F6' : '#6B7280',
              lineHeight: 20,
            }}>
            {t('Active Deals')} ({deals.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 16,
            alignItems: 'center',
            borderBottomWidth: activeTab === 'available' ? 3 : 0,
            borderBottomColor: '#3B82F6',
          }}
          onPress={() => setActiveTab('available')}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: activeTab === 'available' ? '700' : '500',
              color: activeTab === 'available' ? '#3B82F6' : '#6B7280',
              lineHeight: 20,
            }}>
            {t('Available Orders')} ({availableOrders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content Area */}
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 100, // Space for bottom navigation
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {activeTab === 'active' ? (
          deals.length > 0 ? (
            deals.map(renderActiveDeal)
          ) : (
            <EmptyState
              icon="briefcase-outline"
              title={t('No Active Deals')}
              message={t('Take some orders to start earning commissions')}
            />
          )
        ) : availableOrders.length > 0 ? (
          availableOrders.map(renderAvailableOrder)
        ) : (
          <EmptyState
            icon="search-outline"
            title={t('No Available Orders')}
            message={t('Check back later for new opportunities')}
          />
        )}
      </ScrollView>
    </View>
  );
}

