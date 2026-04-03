import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  View,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Animated,
  Easing,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../components/Text';
import DatePickerInput from '../components/DatePickerInput';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {useTranslation} from 'react-i18next';
import {api, retryApiCall} from '../services';
import {notifyError, notifySuccess} from '../services/notify';
import {formatPrice} from '../utils/orderUtils';
import {
  PremiumCard,
  CardContent,
  CardTitle,
  EmptyState,
  ActionButton,
  PremiumDialog,
  PremiumConfirmDialog,
  StatusBadge,
  MetaItem,
  PriceDisplay,
  InfoBadge,
} from '../components/premium';

// Transaction types and statuses are now translated using t() function

// Премиум заголовок с анимацией
const PremiumHeader = ({title, notificationsCount, onBack, insets, t}) => (
  <View
    style={{
      backgroundColor: '#FFFFFF',
      paddingTop: insets.top + 16,
      paddingBottom: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#EBEBEB',
    }}>
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
      <TouchableOpacity
        onPress={onBack}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: '#F3F4F6',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
        <Ionicons name="arrow-back" size={20} color="#111827" />
      </TouchableOpacity>

      <Text
        style={{
          fontSize: 18,
          fontWeight: '700',
          color: '#111827',
          letterSpacing: -0.5,
        }}>
        {title}
      </Text>

      <View style={{width: 40}} />
    </View>
  </View>
);

// Компонент статистической карточки с анимацией
const PremiumStatCard = ({title, value, icon, iconColor, gradientColors, trend, tooltip}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={{
        transform: [{scale: scaleAnim}],
        width: '48%',
        marginBottom: 12,
      }}>
      <LinearGradient
        colors={gradientColors || ['#FFFFFF', '#FFFFFF']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={{
          borderRadius: 16,
          padding: 12,
          minHeight: 120,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 4},
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 4,
          borderWidth: 1,
          borderColor: gradientColors ? 'transparent' : '#EBEBEB',
        }}>
        <View style={{flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8}}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: iconColor + '20',
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <Ionicons name={icon} size={18} color={iconColor} />
          </View>
          {trend && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: trend > 0 ? '#10B981' : '#EF4444',
                paddingHorizontal: 6,
                paddingVertical: 3,
                borderRadius: 10,
                marginLeft: 'auto',
              }}>
              <Ionicons
                name={trend > 0 ? 'trending-up' : 'trending-down'}
                size={10}
                color="#FFFFFF"
              />
              <Text style={{fontSize: 9, fontWeight: '700', color: '#FFFFFF', marginLeft: 3}}>
                {Math.abs(trend)}%
              </Text>
            </View>
          )}
          {tooltip && !trend && (
            <TouchableOpacity
              style={{
                marginLeft: 'auto',
              }}>
              <Ionicons name="information-circle-outline" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        <View style={{flex: 1, justifyContent: 'center'}}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '800',
              color: '#111827',
              marginBottom: 4,
              letterSpacing: -0.5,
            }}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.6}>
            {value}
          </Text>

          <Text
            style={{
              fontSize: 11,
              color: '#6B7280',
              lineHeight: 14,
              fontWeight: '500',
            }}
            numberOfLines={2}>
            {title}
          </Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

// Компонент фильтра периода
const PeriodFilterCard = ({filterApplied, filterText, onPress, t}) => (
  <TouchableOpacity
    onPress={onPress}
    style={{
      backgroundColor: '#FFFFFF',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: filterApplied ? '#3B82F6' : '#EBEBEB',
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    }}>
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
      }}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#EBF5FF',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <Ionicons name="calendar-outline" size={20} color="#3B82F6" />
        </View>
        <View>
          <Text style={{fontSize: 12, fontWeight: '500', color: '#6B7280', marginBottom: 2}}>
            {t('Period Filter')}
          </Text>
          <Text style={{fontSize: 14, fontWeight: '600', color: '#111827'}}>
            {filterApplied ? filterText : t('All time')}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
    </View>
  </TouchableOpacity>
);

// Компонент транзакции
const TransactionCard = ({transaction, t}) => {
  const isPositive = transaction.type === 'commission' || transaction.type === 'bonus';
  const statusColor = {
    completed: '#10B981',
    pending: '#F59E0B',
    cancelled: '#EF4444',
    failed: '#DC2626',
  }[transaction.status] || '#6B7280';

  const typeIcon = {
    commission: 'cash',
    bonus: 'gift',
    penalty: 'warning',
    withdrawal: 'wallet',
  }[transaction.type] || 'receipt';

  return (
    <TouchableOpacity
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#EBEBEB',
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
      }}>
      <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12}}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: isPositive ? '#10B98115' : '#EF444415',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 12,
          }}>
          <Ionicons
            name={typeIcon}
            size={24}
            color={isPositive ? '#10B981' : '#EF4444'}
          />
        </View>

        <View style={{flex: 1}}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '600',
              color: '#111827',
              marginBottom: 4,
              lineHeight: 20,
            }}>
            {t(transaction.type)}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: '#6B7280',
              lineHeight: 16,
            }}>
            {new Date(transaction.created_at).toLocaleDateString('ru-RU', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>

        <View style={{alignItems: 'flex-end', maxWidth: '40%'}}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '700',
              color: isPositive ? '#10B981' : '#EF4444',
              marginBottom: 6,
              letterSpacing: -0.5,
            }}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.7}>
            {isPositive ? '+' : '-'}
            {formatPrice(Math.abs(transaction.commission_amount))}
          </Text>
          <View
            style={{
              backgroundColor: statusColor + '20',
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: statusColor + '30',
            }}>
            <Text
              style={{
                fontSize: 11,
                color: statusColor,
                fontWeight: '600',
                letterSpacing: 0.5,
              }}>
              {t(transaction.status)}
            </Text>
          </View>
        </View>
      </View>

      {transaction.order && (
        <View
          style={{
            backgroundColor: '#F9FAFB',
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 8,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          <Ionicons name="document-text-outline" size={14} color="#6B7280" />
          <Text
            style={{
              fontSize: 12,
              color: '#6B7280',
              fontStyle: 'italic',
              marginLeft: 6,
              flex: 1,
            }}>
            {t('Order')}: {transaction.order.title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default function MediatorFinances({navigation}) {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [showPeriodFilter, setShowPeriodFilter] = useState(false);
  
  // Пагинация для транзакций
  const [transactionsPagination, setTransactionsPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
    perPage: 20,
  });
  const [loadingMoreTransactions, setLoadingMoreTransactions] = useState(false);
  const loadMoreTriggeredRef = useRef(false);
  const lastLoadedIndexRef = useRef(-1);

  // Фильтр по периоду
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [filterApplied, setFilterApplied] = useState(false);

  // Управление StatusBar при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content');
      StatusBar.setBackgroundColor('#FFFFFF');
    }, []),
  );

  const goBack = () => {
    navigation.goBack();
  };

  // Загрузка статистики
  const loadStats = async () => {
    try {
      const params = {};
      
      if (fromDate) {
        params.from_date = fromDate;
      }
      if (toDate) {
        params.to_date = toDate;
      }
      
      const response = await retryApiCall(() => api.mediator.getStats(params));
      if (response.success) {
        setStats(response.result || {});
      }
    } catch (error) {
      console.error('Error loading stats:', error);
      notifyError(t('Error'), t('Failed to load statistics'));
    }
  };

  // Загрузка истории транзакций
  const loadTransactions = async (filters = {}, page = 1, append = false) => {
    try {
      const params = {
        page: page,
      };

      if (filters.from_date || fromDate) {
        params.from_date = filters.from_date || fromDate;
      }
      if (filters.to_date || toDate) {
        params.to_date = filters.to_date || toDate;
      }

      const response = await retryApiCall(() =>
        api.mediator.getTransactionHistory(params),
      );
      if (response.success) {
        const newTransactions = response.result || [];
        const pagination = response.pagination || {};
        
        if (append) {
          setTransactions(prev => [...prev, ...newTransactions]);
        } else {
          setTransactions(newTransactions);
        }
        
        setTransactionsPagination({
          currentPage: pagination.current_page || page,
          lastPage: pagination.last_page || 1,
          total: pagination.total || 0,
          perPage: pagination.per_page || 20,
        });
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
      notifyError(t('Error'), t('Failed to load transaction history'));
    }
  };
  
  // Загрузка следующей страницы транзакций
  const loadMoreTransactions = async () => {
    if (
      loadingMoreTransactions ||
      transactionsPagination.currentPage >= transactionsPagination.lastPage ||
      loadMoreTriggeredRef.current
    ) {
      return;
    }
    
    loadMoreTriggeredRef.current = true;
    setLoadingMoreTransactions(true);
    try {
      const nextPage = transactionsPagination.currentPage + 1;
      await loadTransactions({}, nextPage, true);
    } catch (error) {
      console.error('Error loading more transactions:', error);
    } finally {
      setLoadingMoreTransactions(false);
      loadMoreTriggeredRef.current = false;
    }
  };
  
  // Сбрасываем флаги при изменении фильтра
  useEffect(() => {
    loadMoreTriggeredRef.current = false;
    lastLoadedIndexRef.current = -1;
  }, [fromDate, toDate]);

  // Загрузка всех данных
  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([loadStats(), loadTransactions()]);
    } finally {
      setLoading(false);
    }
  };

  // Обновление данных
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Применить фильтр по периоду
  const applyPeriodFilter = async () => {
    if (!fromDate && !toDate) {
      notifyError(t('Error'), t('Please select at least one date'));
      return;
    }

    let fromDateObj = null;
    let toDateObj = null;
    
    if (fromDate) {
      fromDateObj = new Date(fromDate);
      if (isNaN(fromDateObj.getTime())) {
        const parts = fromDate.split('.');
        if (parts.length === 3) {
          fromDateObj = new Date(parts[2], parts[1] - 1, parts[0]);
        }
      }
      
      if (isNaN(fromDateObj?.getTime())) {
        notifyError(t('Error'), t('Invalid start date'));
        return;
      }
    }
    
    if (toDate) {
      toDateObj = new Date(toDate);
      if (isNaN(toDateObj.getTime())) {
        const parts = toDate.split('.');
        if (parts.length === 3) {
          toDateObj = new Date(parts[2], parts[1] - 1, parts[0]);
        }
      }
      
      if (isNaN(toDateObj?.getTime())) {
        notifyError(t('Error'), t('Invalid end date'));
        return;
      }
    }

    if (fromDateObj && toDateObj && fromDateObj > toDateObj) {
      notifyError(t('Error'), t('Start date cannot be later than end date'));
      return;
    }

    setFilterApplied(true);
    setShowPeriodFilter(false);
    setTransactionsPagination({
      currentPage: 1,
      lastPage: 1,
      total: 0,
      perPage: 20,
    });
    await Promise.all([loadStats(), loadTransactions({}, 1, false)]);
  };

  // Сбросить фильтр
  const clearPeriodFilter = async () => {
    setFromDate(null);
    setToDate(null);
    setFilterApplied(false);
    setTransactionsPagination({
      currentPage: 1,
      lastPage: 1,
      total: 0,
      perPage: 20,
    });
    await Promise.all([loadStats(), loadTransactions({}, 1, false)]);
  };

  // Получить текст примененного фильтра
  const getFilterText = () => {
    if (!filterApplied) return null;

    const formatDate = date => {
      if (!date) return null;
      return new Date(date).toLocaleDateString('ru-RU');
    };

    if (fromDate && toDate) {
      return `${formatDate(fromDate)} - ${formatDate(toDate)}`;
    } else if (fromDate) {
      return `${t('From')} ${formatDate(fromDate)}`;
    } else if (toDate) {
      return `${t('Until')} ${formatDate(toDate)}`;
    }
    return null;
  };

  // Быстрые фильтры по периодам
  const applyQuickFilter = async period => {
    const today = new Date();
    let startDate, endDate;

    switch (period) {
      case 'today':
        startDate = new Date(today);
        endDate = new Date(today);
        break;
      case 'week':
        startDate = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = new Date(today);
        break;
      case 'month':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today);
        break;
      case 'quarter':
        const quarter = Math.floor(today.getMonth() / 3);
        startDate = new Date(today.getFullYear(), quarter * 3, 1);
        endDate = new Date(today);
        break;
      default:
        return;
    }

    setFromDate(startDate.toISOString().split('T')[0]);
    setToDate(endDate.toISOString().split('T')[0]);
    setFilterApplied(true);
    setShowPeriodFilter(false);
    setTransactionsPagination({
      currentPage: 1,
      lastPage: 1,
      total: 0,
      perPage: 20,
    });
    await Promise.all([loadStats(), loadTransactions({}, 1, false)]);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Loading state с premium loader
  if (loading) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <PremiumHeader
          title={t('Finances')}
          onBack={goBack}
          insets={insets}
          t={t}
        />
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{marginTop: 16, fontSize: 14, color: '#6B7280'}}>
            {t('Loading finances...')}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <PremiumHeader
        title={t('Finances')}
        onBack={goBack}
        insets={insets}
        t={t}
      />

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 100,
        }}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor="#3B82F6"
            colors={['#3B82F6']}
          />
        }
        showsVerticalScrollIndicator={false}>
        
        {/* Фильтр периода */}
        <PeriodFilterCard
          filterApplied={filterApplied}
          filterText={getFilterText()}
          onPress={() => setShowPeriodFilter(true)}
          t={t}
        />

        {/* Индикатор примененного фильтра */}
        {filterApplied && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#EFF6FF',
              borderRadius: 12,
              padding: 12,
              paddingHorizontal: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#3B82F6',
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
              <Ionicons name="funnel" size={16} color="#3B82F6" style={{marginRight: 8}} />
              <Text style={{fontSize: 13, color: '#3B82F6', fontWeight: '600', flex: 1}}>
                {t('Showing data for')}: {getFilterText()}
              </Text>
            </View>
            <TouchableOpacity
              onPress={clearPeriodFilter}
              style={{
                padding: 6,
                borderRadius: 12,
                backgroundColor: '#FFFFFF',
              }}>
              <Ionicons name="close" size={16} color="#6B7280" />
            </TouchableOpacity>
          </View>
        )}

        {/* Статистика - Основные показатели */}
        <View style={{marginBottom: 24}}>
          <View style={{marginBottom: 16, flexDirection: 'row', alignItems: 'center'}}>
            <View style={{flex: 1}}>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '800',
                  color: '#111827',
                  letterSpacing: -0.5,
                }}>
                {t('Statistics')}
              </Text>
              <Text style={{fontSize: 13, color: '#6B7280', marginTop: 2}}>
                {t('Overview of your earnings')}
              </Text>
            </View>
          </View>

          <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'}}>
            <PremiumStatCard
              title={t('Total Earnings')}
              value={formatPrice(stats.total_earnings || 0)}
              icon="cash"
              iconColor="#10B981"
              gradientColors={['#F0FDF4', '#DCFCE7']}
              tooltip={true}
            />
            <PremiumStatCard
              title={t('Pending Earnings')}
              value={formatPrice(stats.pending_earnings || 0)}
              icon="time-outline"
              iconColor="#F59E0B"
              gradientColors={['#FFFBEB', '#FEF3C7']}
            />
            <PremiumStatCard
              title={t('Completed Deals')}
              value={stats.completed_deals || 0}
              icon="checkmark-circle"
              iconColor="#8B5CF6"
              trend={12}
            />
            <PremiumStatCard
              title={t('Success Rate')}
              value={`${stats.success_rate || 0}%`}
              icon="trending-up"
              iconColor="#3B82F6"
              trend={5}
            />
          </View>

          {/* Average Commission - Highlight Card */}
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              borderRadius: 20,
              paddingVertical: 20,
              paddingHorizontal: 20,
              alignItems: 'center',
              marginTop: 4,
              shadowColor: '#3B82F6',
              shadowOffset: {width: 0, height: 8},
              shadowOpacity: 0.3,
              shadowRadius: 16,
              elevation: 8,
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12, justifyContent: 'center'}}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#FFFFFF30',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 10,
                }}>
                <Ionicons name="stats-chart" size={18} color="#FFFFFF" />
              </View>
              <Text style={{fontSize: 13, color: '#FFFFFF', fontWeight: '600', opacity: 0.9}}>
                {t('Average Commission')}
              </Text>
            </View>
            
            <View style={{width: '100%', paddingHorizontal: 20}}>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  letterSpacing: -0.5,
                  textAlign: 'center',
                  lineHeight: 36,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit={true}
                minimumFontScale={0.6}>
                {formatPrice(stats.average_commission || 0)}
              </Text>
            </View>
            
            <Text style={{fontSize: 11, color: '#FFFFFF', opacity: 0.8, marginTop: 6}}>
              {t('per completed deal')}
            </Text>
          </LinearGradient>
        </View>

        {/* Workflow Statistics */}
        {stats.workflow_stats && (
          <PremiumCard style={{marginBottom: 24}}>
            <View style={{padding: 20}}>
              <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 20}}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#EFF6FF',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 12,
                  }}>
                  <Ionicons name="git-network-outline" size={20} color="#3B82F6" />
                </View>
                <View style={{flex: 1}}>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: '#111827',
                      letterSpacing: -0.5,
                    }}>
                    {t('Workflow Statistics')}
                  </Text>
                  <Text style={{fontSize: 12, color: '#6B7280', marginTop: 2}}>
                    {t('Distribution of deals by stage')}
                  </Text>
                </View>
              </View>

              <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 16}}>
                <PremiumStatCard
                  title={t('Step 1: Details')}
                  value={stats.workflow_stats.step1_count || 0}
                  icon="clipboard-outline"
                  iconColor="#3B82F6"
                />
                <PremiumStatCard
                  title={t('Step 2: Executor')}
                  value={stats.workflow_stats.step2_count || 0}
                  icon="people-outline"
                  iconColor="#EC4899"
                />
                <PremiumStatCard
                  title={t('Step 3: Implementation')}
                  value={stats.workflow_stats.step3_count || 0}
                  icon="construct-outline"
                  iconColor="#F59E0B"
                />
                <PremiumStatCard
                  title={t('Archived')}
                  value={stats.archived_deals || 0}
                  icon="archive-outline"
                  iconColor="#6B7280"
                />
              </View>

              {/* Efficiency metrics */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#F9FAFB',
                  borderRadius: 12,
                  padding: 12,
                  gap: 12,
                }}>
                <View style={{flex: 1, alignItems: 'center'}}>
                  <Text style={{fontSize: 10, color: '#6B7280', fontWeight: '600', marginBottom: 6, textAlign: 'center'}} numberOfLines={2}>
                    {t('Completion Rate')}
                  </Text>
                  <Text 
                    style={{fontSize: 16, fontWeight: '800', color: '#10B981', letterSpacing: -0.5, width: '100%', textAlign: 'center'}}
                    numberOfLines={1}
                    adjustsFontSizeToFit={true}
                    minimumFontScale={0.6}>
                    {stats.workflow_efficiency?.completion_rate || 0}%
                  </Text>
                </View>
                <View style={{width: 1, backgroundColor: '#E5E7EB'}} />
                <View style={{flex: 1, alignItems: 'center'}}>
                  <Text style={{fontSize: 10, color: '#6B7280', fontWeight: '600', marginBottom: 6, textAlign: 'center'}} numberOfLines={2}>
                    {t('Average Margin')}
                  </Text>
                  <Text 
                    style={{fontSize: 16, fontWeight: '800', color: '#3B82F6', letterSpacing: -0.5, width: '100%', textAlign: 'center'}}
                    numberOfLines={1}
                    adjustsFontSizeToFit={true}
                    minimumFontScale={0.6}>
                    {formatPrice(stats.average_margin || 0)}
                  </Text>
                </View>
              </View>
            </View>
          </PremiumCard>
        )}


        {/* История транзакций */}
        <View>
          <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 16, justifyContent: 'space-between'}}>
            <View style={{flex: 1}}>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '800',
                  color: '#111827',
                  letterSpacing: -0.5,
                }}>
                {t('Transaction History')}
              </Text>
              {transactionsPagination.total > 0 && (
                <Text style={{fontSize: 13, color: '#6B7280', marginTop: 2}}>
                  {transactionsPagination.total}{' '}
                  {transactionsPagination.total === 1 ? t('transaction') : t('transactions')}
                </Text>
              )}
            </View>
            {transactionsPagination.total > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#EFF6FF',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                }}>
                <Ionicons name="receipt-outline" size={14} color="#3B82F6" />
                <Text style={{fontSize: 12, fontWeight: '600', color: '#3B82F6', marginLeft: 6}}>
                  {transactionsPagination.total}
                </Text>
              </View>
            )}
          </View>

          {transactions.length > 0 ? (
            <View>
              {transactions.map((transaction, index) => {
                const triggerIndex = transactions.length - 3;
                const shouldLoadMore =
                  index === triggerIndex &&
                  index > lastLoadedIndexRef.current &&
                  !loadingMoreTransactions &&
                  !loadMoreTriggeredRef.current &&
                  transactionsPagination.currentPage <
                    transactionsPagination.lastPage;
                
                if (shouldLoadMore) {
                  lastLoadedIndexRef.current = index;
                  setTimeout(() => {
                    loadMoreTransactions();
                  }, 100);
                }
                
                return (
                  <View key={transaction.id?.toString() || index}>
                    <TransactionCard transaction={transaction} t={t} />
                  </View>
                );
              })}
              
              {/* Индикатор загрузки */}
              {loadingMoreTransactions && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 20,
                    gap: 8,
                  }}>
                  <ActivityIndicator size="small" color="#3B82F6" />
                  <Text style={{fontSize: 13, color: '#6B7280'}}>
                    {t('Loading more...')}
                  </Text>
                </View>
              )}
              
              {/* Индикатор конца списка */}
              {!loadingMoreTransactions &&
                transactionsPagination.currentPage >=
                  transactionsPagination.lastPage &&
                transactions.length > 0 && (
                  <View style={{paddingVertical: 20, alignItems: 'center'}}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#F9FAFB',
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 20,
                      }}>
                      <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                      <Text
                        style={{
                          fontSize: 12,
                          color: '#6B7280',
                          fontStyle: 'italic',
                          marginLeft: 6,
                        }}>
                        {t('All transactions loaded')}
                      </Text>
                    </View>
                  </View>
                )}
            </View>
          ) : (
            <EmptyState
              icon="receipt-outline"
              title={t('No Transactions')}
              description={t('Your transaction history will appear here')}
            />
          )}
        </View>
      </ScrollView>

      {/* Модальное окно фильтра по периоду */}
      <PremiumDialog
        visible={showPeriodFilter}
        onClose={() => setShowPeriodFilter(false)}
        title={t('Filter by Period')}>
        <View>
          {/* Быстрые фильтры */}
          <Text style={{fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12}}>
            {t('Quick Filters')}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              marginBottom: 24,
              gap: 8,
            }}>
            {[
              {key: 'today', label: t('Today'), icon: 'today'},
              {key: 'week', label: t('Week'), icon: 'calendar'},
              {key: 'month', label: t('Month'), icon: 'calendar'},
              {key: 'quarter', label: t('Quarter'), icon: 'calendar'},
            ].map(filter => (
              <TouchableOpacity
                key={filter.key}
                onPress={() => applyQuickFilter(filter.key)}
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  minWidth: '22%',
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 6,
                }}>
                <Ionicons name={filter.icon} size={14} color="#6B7280" />
                <Text style={{fontSize: 13, color: '#374151', fontWeight: '600'}}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Кастомный период */}
          <Text style={{fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12}}>
            {t('Custom Period')}
          </Text>

          <Text style={{fontSize: 13, fontWeight: '500', color: '#6B7280', marginBottom: 8, marginTop: 16}}>
            {t('From Date')}
          </Text>
          <DatePickerInput
            value={fromDate}
            onChangeDate={setFromDate}
            placeholder={t('Select start date')}
          />

          <Text style={{fontSize: 13, fontWeight: '500', color: '#6B7280', marginBottom: 8, marginTop: 16}}>
            {t('To Date')}
          </Text>
          <DatePickerInput
            value={toDate}
            onChangeDate={setToDate}
            placeholder={t('Select end date')}
          />

          <View style={{flexDirection: 'row', marginTop: 24, gap: 12}}>
            <TouchableOpacity
              onPress={() => setShowPeriodFilter(false)}
              style={{
                flex: 1,
                backgroundColor: '#F3F4F6',
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
              }}>
              <Text style={{fontSize: 15, color: '#6B7280', fontWeight: '600'}}>
                {t('Cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={applyPeriodFilter}
              style={{
                flex: 1,
                backgroundColor: '#3B82F6',
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
                shadowColor: '#3B82F6',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 4,
              }}>
              <Text style={{fontSize: 15, color: '#FFFFFF', fontWeight: '700'}}>
                {t('Apply Filter')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </PremiumDialog>

    </View>
  );
}
