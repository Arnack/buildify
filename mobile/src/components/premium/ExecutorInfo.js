import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import Avatar from './Avatar';
import RatingDisplay from './RatingDisplay';

/**
 * Компонент с информацией об исполнителе (аватар + имя + рейтинг + заказы)
 * 
 * @component
 * @example
 * <ExecutorInfo
 *   executor={executorData}
 *   onPress={() => navigate()}
 *   showChevron
 *   getAvatarUrl={(avatar) => avatar.url}
 * />
 */
export default function ExecutorInfo({
  executor = {},
  onPress,
  showChevron = true,
  showOrders = true,
  avatarSize = 56,
  getAvatarUrl,
  t = key => key,
  style,
}) {
  const name = executor.name || t('Unknown performer');
  const ordersCount = executor.orders_count || 0;
  const rating = executor.average_rating || executor.rating || 0;
  const reviewsCount = executor.reviews_count || 0;

  const content = (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        },
        style,
      ]}>
      {/* Аватар */}
      <Avatar
        source={
          executor.avatar ? {uri: getAvatarUrl(executor.avatar)} : null
        }
        size={avatarSize}
        iconName="person"
        iconColor="#9CA3AF"
      />

      {/* Информация */}
      <View style={{flex: 1}}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: '700',
            color: '#111827',
            marginBottom: 4,
          }}>
          {name}
        </Text>

        {/* Рейтинг */}
        <RatingDisplay
          rating={rating}
          reviewsCount={reviewsCount}
          size="small"
          t={t}
          style={{marginBottom: 2}}
        />

        {/* Количество заказов */}
        {showOrders && (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
            <Ionicons name="briefcase-outline" size={12} color="#9CA3AF" />
            <Text style={{fontSize: 12, color: '#9CA3AF'}}>
              {ordersCount} {t('Orders').toLowerCase()}
            </Text>
          </View>
        )}
      </View>

      {/* Шеврон */}
      {showChevron && (
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}


