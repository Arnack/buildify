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
import LinearGradient from 'react-native-linear-gradient';
import Text from '../components/Text';
import {api} from '../services';
import {useSelector} from 'react-redux';
import {notifyError} from '../services/notify';
import {
  PremiumCard,
  CardContent,
  Avatar,
  RatingDisplay,
  EmptyState,
  InfoBadge,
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

const Executors = ({navigation}) => {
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
  const searchBorderAnim = useRef(new Animated.Value(0)).current;

  // Управление StatusBar при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content');
      StatusBar.setBackgroundColor('#FFFFFF');
    }, []),
  );

  // Анимация границы поиска при фокусе
  useEffect(() => {
    Animated.spring(searchBorderAnim, {
      toValue: searchFocused ? 1 : 0,
      useNativeDriver: false,
      speed: 20,
      bounciness: 8,
    }).start();
  }, [searchFocused]);

  const fetchExecutors = async (isRefresh = false) => {
    try {
      if (!isRefresh) {
        setLoading(true);
      }
      const response = await api.request({
        method: 'GET',
        url: '/executors',
        params: {
          search: searchQuery,
          sort_by: sortBy,
          sort_direction: sortDirection,
          min_rating: filterRating > 0 ? filterRating : null,
        },
      });

      if (response.success) {
        setExecutors(response.result || response.data || []);
      } else {
        notifyError(response.message || t('Failed to load executors'));
      }
    } catch (error) {
      console.error('Error fetching executors:', error);
      notifyError(t('Failed to load executors'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchExecutors(true);
  };

  useEffect(() => {
    fetchExecutors();
  }, [searchQuery, sortBy, sortDirection, filterRating]);

  const handleSort = field => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const renderExecutorCard = executor => {
    const rating = executor.average_rating || executor.executor_rating || 0;
    const reviewsCount = executor.reviews_count || 0;
    const ordersCount = executor.orders_count || 0;

    return (
      <PremiumCard
        key={executor.id}
        onPress={() => {
          navigation.navigate('WorkerProfile', {executorId: executor.id});
        }}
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
                  lineHeight: 18,
                }}>
                {ordersCount} {t('completed orders')}
              </Text>
            </View>

            {/* Значок "Топ исполнитель" для лучших */}
            {rating >= 4.5 && ordersCount >= 10 && (
              <View
                style={{
                  backgroundColor: '#FEF3C7',
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  marginLeft: 8,
                }}>
                <Ionicons name="star" size={14} color="#F59E0B" />
              </View>
            )}
          </View>

          {/* Divider */}
          <View
            style={{
              height: 1,
              backgroundColor: '#F3F4F6',
              marginBottom: 16,
            }}
          />

          {/* Контактная информация */}
          <View style={{marginBottom: 16}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 10,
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
              <View>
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

          {/* Индикатор просмотра профиля */}
          <View
            style={{
              marginTop: 16,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: '#F3F4F6',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                color: '#3B82F6',
                marginRight: 4,
              }}>
              {t('View Profile')}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#3B82F6" />
          </View>
        </CardContent>
      </PremiumCard>
    );
  };

  const renderSortButton = (field, label) => {
    const isActive = sortBy === field;
    return (
      <TouchableOpacity
        onPress={() => handleSort(field)}
        style={{
          position: 'relative',
          overflow: 'hidden',
          paddingVertical: 10,
          paddingHorizontal: 16,
          borderRadius: 24,
          borderWidth: 1.5,
          borderColor: isActive ? '#3B82F6' : '#E5E7EB',
          backgroundColor: isActive ? '#EFF6FF' : '#FFFFFF',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          shadowColor: isActive ? '#3B82F6' : '#000',
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: isActive ? 0.15 : 0.05,
          shadowRadius: 4,
          elevation: isActive ? 3 : 1,
        }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: isActive ? '600' : '500',
            color: isActive ? '#3B82F6' : '#6B7280',
          }}>
          {label}
        </Text>
        {isActive && (
          <Ionicons
            name={sortDirection === 'asc' ? 'chevron-up' : 'chevron-down'}
            size={16}
            color="#3B82F6"
          />
        )}
      </TouchableOpacity>
    );
  };

  const renderRatingFilter = () => {
    return (
      <View style={{marginBottom: 20}}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: '600',
            color: '#6B7280',
            marginBottom: 12,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}>
          {t('Min Rating')}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{gap: 10}}>
          {[0, 1, 2, 3, 4, 5].map(rating => {
            const isActive = filterRating === rating;
            return (
              <TouchableOpacity
                key={rating}
                onPress={() => setFilterRating(rating)}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 20,
                  borderWidth: 1.5,
                  borderColor: isActive ? '#3B82F6' : '#E5E7EB',
                  backgroundColor: isActive ? '#3B82F6' : '#FFFFFF',
                  shadowColor: isActive ? '#3B82F6' : '#000',
                  shadowOffset: {width: 0, height: 2},
                  shadowOpacity: isActive ? 0.2 : 0.05,
                  shadowRadius: 3,
                  elevation: isActive ? 2 : 1,
                }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: isActive ? '600' : '500',
                    color: isActive ? '#FFFFFF' : '#6B7280',
                  }}>
                  {rating === 0 ? t('All') : `${rating}+`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  // Loading State - Premium loader
  if (loading) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <PremiumHeader
          title={t('Executors')}
          onBack={() => navigation.goBack()}
          insets={insets}
        />
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{marginTop: 16, fontSize: 14, color: '#6B7280'}}>
            {t('Loading executors...')}
          </Text>
        </View>
      </View>
    );
  }

  const borderColor = searchBorderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#E5E7EB', '#3B82F6'],
  });

  const borderWidth = searchBorderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2],
  });

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <PremiumHeader
        title={t('Executors')}
        onBack={() => navigation.goBack()}
        insets={insets}
      />

      {/* Search Bar с анимацией */}
      <View style={{paddingHorizontal: 16, paddingTop: 16, backgroundColor: '#F9FAFB'}}>
        <Animated.View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 12,
            borderWidth,
            borderColor,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: searchFocused ? 0.1 : 0.05,
            shadowRadius: searchFocused ? 8 : 4,
            elevation: searchFocused ? 4 : 2,
          }}>
          <Ionicons name="search" size={20} color={searchFocused ? '#3B82F6' : '#9CA3AF'} />
          <TextInput
            style={{
              flex: 1,
              marginLeft: 12,
              fontSize: 15,
              color: '#111827',
              paddingVertical: 0,
            }}
            placeholder={t('Search executors...')}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholderTextColor="#9CA3AF"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#F3F4F6',
                justifyContent: 'center',
                alignItems: 'center',
                marginLeft: 8,
              }}>
              <Ionicons name="close" size={14} color="#6B7280" />
            </TouchableOpacity>
          )}
        </Animated.View>

        {/* Подсказка для поиска */}
        {searchFocused && searchQuery.length === 0 && (
          <View style={{marginTop: 8, paddingHorizontal: 4}}>
            <Text style={{fontSize: 12, color: '#6B7280', lineHeight: 16}}>
              💡 {t('Search by name, phone, or email')}
            </Text>
          </View>
        )}
      </View>

      {/* Filters and Sorting */}
      <View style={{paddingHorizontal: 16, paddingTop: 20}}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{gap: 10, paddingBottom: 4}}>
          {renderSortButton('name', t('Name'))}
          {renderSortButton('rating', t('Rating'))}
          {renderSortButton('orders_count', t('Orders'))}
        </ScrollView>
      </View>

      {/* Rating Filter */}
      <View style={{paddingHorizontal: 16, paddingTop: 20}}>
        {renderRatingFilter()}
      </View>

      {/* Results Count */}
      {!loading && executors.length > 0 && (
        <View style={{paddingHorizontal: 16, marginBottom: 12}}>
          <Text style={{fontSize: 13, color: '#6B7280', fontWeight: '500'}}>
            {executors.length} {executors.length === 1 ? t('executor found') : t('executors found')}
          </Text>
        </View>
      )}

      {/* Executors List */}
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 20,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3B82F6']}
            tintColor="#3B82F6"
          />
        }>
        {executors.length > 0 ? (
          executors.map(renderExecutorCard)
        ) : (
          <EmptyState
            icon="people-outline"
            title={t('No executors found')}
            message={t('Try adjusting your search or filters')}
            actionText={t('Reset Filters')}
            onActionPress={() => {
              setSearchQuery('');
              setSortBy('name');
              setSortDirection('asc');
              setFilterRating(0);
            }}
            style={{marginTop: 40}}
          />
        )}
      </ScrollView>
    </View>
  );
};

export default Executors;
