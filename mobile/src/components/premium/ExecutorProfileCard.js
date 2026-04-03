import React from 'react';
import {View, TouchableOpacity, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import PremiumCard from './PremiumCard';
import CardTitle from './CardTitle';
import CardContent from './CardContent';

/**
 * Карточка профиля исполнителя (шапка профиля)
 * 
 * @component
 * @example
 * <ExecutorProfileCard
 *   executor={executorData}
 *   rating={4.8}
 *   reviewsCount={24}
 *   onPressRating={() => navigate('Reviews')}
 *   getAvatarUrl={(avatar) => avatar.url}
 *   t={(key) => translate(key)}
 * />
 */
export default function ExecutorProfileCard({
  executor = {},
  rating = 0,
  reviewsCount = 0,
  onPressRating,
  getAvatarUrl,
  t = key => key,
}) {
  const name = executor.name || t('User');

  return (
    <PremiumCard>
      <CardContent>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
          }}>
          {/* Аватар */}
          {executor.avatar ? (
            <Image
              source={{uri: getAvatarUrl(executor.avatar)}}
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: '#E5E7EB',
              }}
            />
          ) : (
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: '#E5E7EB',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="person" size={28} color="#9CA3AF" />
            </View>
          )}

          {/* Информация */}
          <View style={{flex: 1}}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: '#111827',
                marginBottom: 8,
              }}>
              {name}
            </Text>

            {/* Рейтинг - кликабельный */}
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
              onPress={onPressRating}
              activeOpacity={0.7}>
              {/* Звезды */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}>
                <Ionicons name="star" size={16} color="#FFEA49" />
                <Text
                  style={{
                    fontSize: 14,
                    color: '#6B7280',
                    fontWeight: '600',
                  }}>
                  {rating > 0 ? rating.toFixed(1) : '0.0'}
                </Text>
              </View>

              {/* Отзывы */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}>
                <Ionicons name="people" size={16} color="#9CA3AF" />
                <Text style={{fontSize: 14, color: '#9CA3AF'}}>
                  {reviewsCount} {t('reviews')}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
        </View>
      </CardContent>
    </PremiumCard>
  );
}


