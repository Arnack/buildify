import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  StatusBar,
  Animated,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../components/Text';
import {api, retryApiCall} from '../services';
import {useSelector} from 'react-redux';
import {notifyError, notifySuccess} from '../services/notify';
import {
  PremiumCard,
  CardContent,
  Avatar,
  RatingDisplay,
  EmptyState,
  InfoBadge,
  ActionButton,
} from '../components/premium';

// Premium Header Component
const PremiumHeader = ({title, onBack, insets}) => (
  <View
    style={{
      backgroundColor: '#FFFFFF',
      paddingTop: insets.top + 16,
      paddingBottom: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#EBEBEB',
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 3,
    }}>
    <View
      style={{
        flexDirection: 'row',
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
          flex: 1,
          fontSize: 18,
          fontWeight: '700',
          color: '#111827',
          textAlign: 'center',
          marginRight: 40,
        }}>
        {title}
      </Text>
    </View>
  </View>
);

const MediatorExecutorSelection = ({navigation, route}) => {
  const {dealId} = route.params || {};
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const auth = useSelector(state => state.auth);
  const [executors, setExecutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name'); // name, rating, orders_count
  const [sortDirection, setSortDirection] = useState('asc'); // asc, desc
  const [filterRating, setFilterRating] = useState(0); // 0 = all, 1-5 = minimum rating
  const [searchFocused, setSearchFocused] = useState(false);
  const [addingExecutorId, setAddingExecutorId] = useState(null); // Для индикатора загрузки
  const searchBorderAnim = useRef(new Animated.Value(0)).current;

  // Управление StatusBar при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content');
      StatusBar.setBackgroundColor('#FFFFFF');
    }, []),
  );

  useEffect(() => {
    fetchExecutors();
  }, []);

  const fetchExecutors = async () => {
    try {
      setLoading(true);
      const response = await api.executors.executorsList();
      
      if (response.success) {
        const executorsList = response.result || response.data || [];
        setExecutors(executorsList);
      } else {
        notifyError(t('Error'), response.message || t('Failed to load executors'));
      }
    } catch (error) {
      console.error('Error fetching executors:', error);
      notifyError(t('Error'), t('Failed to load executors'));
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchExecutors();
    setRefreshing(false);
  };

  // Фильтрация, поиск и сортировка
  const filteredAndSortedExecutors = executors
    .filter(executor => {
      // Фильтр по рейтингу
      if (filterRating > 0) {
        const rating = executor.average_rating || executor.executor_rating || 0;
        if (rating < filterRating) return false;
      }

      // Поиск
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const name = (executor.name || '').toLowerCase();
        const email = (executor.email || '').toLowerCase();
        const phone = (executor.phone || '').toLowerCase();
        const categories = (executor.categories || []).join(' ').toLowerCase();

        return (
          name.includes(query) ||
          email.includes(query) ||
          phone.includes(query) ||
          categories.includes(query)
        );
      }

      return true;
    })
    .sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'rating':
          aValue = a.average_rating || a.executor_rating || 0;
          bValue = b.average_rating || b.executor_rating || 0;
          break;
        case 'orders_count':
          aValue = a.orders_count || 0;
          bValue = b.orders_count || 0;
          break;
        case 'name':
        default:
          aValue = (a.name || '').toLowerCase();
          bValue = (b.name || '').toLowerCase();
          break;
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  const handleSort = field => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const handleAddToDeal = async executor => {
    if (!dealId) {
      notifyError(t('Error'), t('Deal ID is missing'));
      return;
    }

    try {
      setAddingExecutorId(executor.id);
      
      console.log('[MediatorExecutorSelection] Adding executor:', JSON.stringify(executor, null, 2));
      
      const userId = executor.user_id || executor.id;
      const payload = {
        user_id: userId,
        company_name: executor.name || executor.company_name,
        phone: executor.phone,
      };
      
      console.log('[MediatorExecutorSelection] Payload:', JSON.stringify(payload, null, 2));
      
      const res = await retryApiCall(() =>
        api.mediatorDeals.addExecutor(dealId, payload),
      );
      
      console.log('[MediatorExecutorSelection] API Response:', JSON.stringify(res, null, 2));
      
      if (res.success) {
        notifySuccess(t('Success'), t('Executor added successfully'));
        navigation.goBack(); // Возвращаемся на Step2
      } else {
        console.error('[MediatorExecutorSelection] Error:', res.error);
        notifyError(t('Error'), res.message || res.error?.message || t('Failed to add executor'));
      }
    } catch (error) {
      console.error('[MediatorExecutorSelection] Exception:', error);
      notifyError(t('Error'), t('Failed to add executor'));
    } finally {
      setAddingExecutorId(null);
    }
  };

  const renderExecutorCard = executor => {
    const rating = executor.average_rating || executor.executor_rating || 0;
    const reviewsCount = executor.reviews_count || 0;
    const ordersCount = executor.orders_count || 0;

    return (
      <PremiumCard
        key={executor.id}
        style={{marginBottom: 16}}>
        <CardContent>
          {/* Header с Avatar и базовой информацией */}
          <View style={{flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16}}>
            <Avatar
              source={executor.avatar}
              size={56}
              style={{marginRight: 12}}
            />
            
            <View style={{flex: 1}}>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '700',
                  color: '#111827',
                  marginBottom: 6,
                  lineHeight: 24,
                }}>
                {executor.name}
              </Text>

              <RatingDisplay
                rating={rating}
                reviewsCount={reviewsCount}
                size="small"
                style={{marginBottom: 4}}
              />

              <Text
                style={{
                  fontSize: 13,
                  color: '#6B7280',
                  fontWeight: '500',
                }}>
                {ordersCount} {t('completed orders')}
              </Text>
            </View>
          </View>

          {/* Контакты */}
          <View style={{gap: 10, marginBottom: 16}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: '#EFF6FF',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 10,
                }}>
                <Ionicons name="call" size={16} color="#3B82F6" />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: '#374151',
                  lineHeight: 20,
                }}
                numberOfLines={1}>
                {executor.phone}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: '#EFF6FF',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 10,
                }}>
                <Ionicons name="mail" size={16} color="#3B82F6" />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: '#374151',
                  lineHeight: 20,
                }}
                numberOfLines={1}>
                {executor.email}
              </Text>
            </View>
          </View>

          {/* Категории */}
          {executor.categories && executor.categories.length > 0 && (
            <>
              <View
                style={{
                  height: 1,
                  backgroundColor: '#F3F4F6',
                  marginBottom: 12,
                }}
              />
              <View style={{marginBottom: 16}}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: '#6B7280',
                    marginBottom: 8,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}>
                  {t('Categories')}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}>
                  {executor.categories.slice(0, 3).map((category, index) => (
                    <InfoBadge
                      key={index}
                      icon="pricetag"
                      text={category}
                      variant="secondary"
                    />
                  ))}
                  {executor.categories.length > 3 && (
                    <Text
                      style={{
                        fontSize: 12,
                        color: '#3B82F6',
                        fontWeight: '600',
                        alignSelf: 'center',
                      }}>
                      +{executor.categories.length - 3} {t('more')}
                    </Text>
                  )}
                </View>
              </View>
            </>
          )}

          {/* Кнопка "Add to Deal" */}
          <ActionButton
            title={t('Add to Deal')}
            icon="add-circle"
            variant="success"
            size="medium"
            fullWidth
            loading={addingExecutorId === executor.id}
            disabled={addingExecutorId !== null}
            onPress={() => handleAddToDeal(executor)}
          />
        </CardContent>
      </PremiumCard>
    );
  };

  // Анимация границы поиска
  const handleSearchFocus = () => {
    setSearchFocused(true);
    Animated.timing(searchBorderAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleSearchBlur = () => {
    setSearchFocused(false);
    Animated.timing(searchBorderAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const borderColor = searchBorderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#E5E7EB', '#3B82F6'],
  });

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <PremiumHeader
        title={t('Select Executor')}
        onBack={() => navigation.goBack()}
        insets={insets}
      />

      {/* Поиск и фильтры */}
      <View style={{backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 12}}>
        {/* Поиск */}
        <Animated.View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#F9FAFB',
            borderRadius: 12,
            paddingHorizontal: 12,
            marginBottom: 12,
            borderWidth: 2,
            borderColor: borderColor,
          }}>
          <Ionicons name="search" size={20} color="#9CA3AF" style={{marginRight: 8}} />
          <TextInput
            style={{
              flex: 1,
              fontSize: 15,
              color: '#111827',
              paddingVertical: 10,
            }}
            placeholder={t('Search executors...')}
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </Animated.View>

        {/* Фильтры и сортировка */}
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
          {/* Сортировка */}
          <View style={{flexDirection: 'row', gap: 8}}>
            <TouchableOpacity
              onPress={() => handleSort('name')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: sortBy === 'name' ? '#EFF6FF' : 'transparent',
              }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: sortBy === 'name' ? '#3B82F6' : '#6B7280',
                  marginRight: 4,
                }}>
                {t('Name')}
              </Text>
              {sortBy === 'name' && (
                <Ionicons
                  name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'}
                  size={14}
                  color="#3B82F6"
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSort('rating')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: sortBy === 'rating' ? '#EFF6FF' : 'transparent',
              }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: sortBy === 'rating' ? '#3B82F6' : '#6B7280',
                  marginRight: 4,
                }}>
                {t('Rating')}
              </Text>
              {sortBy === 'rating' && (
                <Ionicons
                  name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'}
                  size={14}
                  color="#3B82F6"
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSort('orders_count')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: sortBy === 'orders_count' ? '#EFF6FF' : 'transparent',
              }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: sortBy === 'orders_count' ? '#3B82F6' : '#6B7280',
                  marginRight: 4,
                }}>
                {t('Orders')}
              </Text>
              {sortBy === 'orders_count' && (
                <Ionicons
                  name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'}
                  size={14}
                  color="#3B82F6"
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Список исполнителей */}
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 16,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#3B82F6" />
        }>
        {loading ? (
          <View style={{paddingVertical: 40, alignItems: 'center'}}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text style={{marginTop: 12, fontSize: 14, color: '#6B7280'}}>
              {t('Loading executors...')}
            </Text>
          </View>
        ) : filteredAndSortedExecutors.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={t('No executors found')}
            message={t('Try adjusting your search or filters')}
          />
        ) : (
          filteredAndSortedExecutors.map(executor => renderExecutorCard(executor))
        )}
      </ScrollView>
    </View>
  );
};

export default MediatorExecutorSelection;

