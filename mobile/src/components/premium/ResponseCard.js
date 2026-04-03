import React from 'react';
import {View, TouchableOpacity, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import PremiumCard from './PremiumCard';
import CardContent from './CardContent';
import CardFooter from './CardFooter';
import StatusBadge from './StatusBadge';

/**
 * Карточка отклика исполнителя (собрана из Premium компонентов)
 * 
 * @component
 * @example
 * <ResponseCard
 *   executor={executorData}
 *   response={responseData}
 *   onPress={() => navigateToProfile()}
 *   onSendContacts={() => sendContacts()}
 *   onReject={() => rejectResponse()}
 *   onSelectPerformer={() => selectPerformer()}
 *   getAvatarUrl={(avatar) => avatar.url}
 *   t={(key) => translate(key)}
 * />
 */
export default function ResponseCard({
  executor = {},
  response = {},
  onPress,
  onSendContacts,
  onReject,
  onSelectPerformer,
  getAvatarUrl,
  t = key => key,
  index = 0,
}) {
  const name = executor.name || t('Unknown performer');
  const ordersCount = executor.orders_count || 0;
  const rating = parseFloat(executor.average_rating || executor.rating || 0) || 0;
  const reviewsCount = executor.reviews_count || 0;
  
  const isRejected = response.status === 1;
  const contactsSent = response.status >= 2 && !isRejected; // ✅ Контакты отправлены заказчиком (status >= 2)
  const performerSelected = response.status >= 4;
  const awaitingContacts = response.status === 2;
  const pendingResponse = response.status === 0;

  return (
    <PremiumCard index={index} onPress={onPress}>
      {/* Верхняя часть - информация об исполнителе */}
      <CardContent>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          {/* Аватар */}
          {executor.avatar && getAvatarUrl ? (
            <Image
              source={{uri: getAvatarUrl(executor.avatar)}}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#E5E7EB',
              }}
            />
          ) : (
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#E5E7EB',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="person" size={24} color="#9CA3AF" />
            </View>
          )}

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

            {/* Рейтинг и отзывы */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                marginBottom: 2,
              }}>
              <Ionicons name="star" size={13} color="#FFEA49" />
              <Text style={{fontSize: 13, color: '#6B7280', fontWeight: '500'}}>
                {rating > 0 ? rating.toFixed(1) : '0.0'}
              </Text>
              <Text style={{fontSize: 13, color: '#9CA3AF'}}>
                • {reviewsCount} {t('reviews')}
              </Text>
            </View>

            {/* Количество заказов */}
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
              <Ionicons name="briefcase-outline" size={12} color="#9CA3AF" />
              <Text style={{fontSize: 12, color: '#9CA3AF'}}>
                {ordersCount} {t('Orders').toLowerCase()}
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </View>
      </CardContent>

      {/* Статус "Контакты отправлены" */}
      {contactsSent && !performerSelected && (
        <CardContent style={{paddingTop: 0}}>
          <View style={{gap: 12}}>
            {/* Статус бейдж */}
            <View
              style={{
                backgroundColor: '#F0FDF4',
                borderRadius: 8,
                padding: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                borderWidth: 1,
                borderColor: '#BBF7D0',
              }}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              <Text style={{fontSize: 13, color: '#166534', fontWeight: '600', flex: 1}}>
                {t('Contacts sent')}
              </Text>
            </View>
            
            {/* Кнопка "Выбрать исполнителя" */}
            <TouchableOpacity
              onPress={onSelectPerformer}
              activeOpacity={0.8}>
              <LinearGradient
                colors={['#10B981', '#059669']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 8,
                  shadowColor: '#10B981',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.25,
                  shadowRadius: 8,
                  elevation: 4,
                }}>
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={{color: '#FFFFFF', fontWeight: '600', fontSize: 14}}>
                  {t('Select performer')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </CardContent>
      )}

      {/* Статус "Ожидание контактов" */}
      {awaitingContacts && (
        <CardContent style={{paddingTop: 0}}>
          <View
            style={{
              backgroundColor: '#EFF6FF',
              borderRadius: 8,
              padding: 12,
              borderWidth: 1,
              borderColor: '#BFDBFE',
              flexDirection: 'row',
              gap: 10,
              alignItems: 'center',
            }}>
            <Ionicons name="time-outline" size={20} color="#3B82F6" />
            <Text
              style={{
                fontSize: 13,
                color: '#1E40AF',
                flex: 1,
                fontWeight: '500',
              }}>
              {t('Waiting for executor to send their contacts')}
            </Text>
          </View>
        </CardContent>
      )}

      {/* Статус "Исполнитель выбран" */}
      {performerSelected && (
        <CardContent style={{paddingTop: 0}}>
          <View
            style={{
              backgroundColor: '#F0FDF4',
              borderRadius: 8,
              padding: 12,
              borderWidth: 1,
              borderColor: '#BBF7D0',
              flexDirection: 'row',
              gap: 10,
              alignItems: 'center',
            }}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text
              style={{
                fontSize: 13,
                color: '#166534',
                flex: 1,
                fontWeight: '600',
              }}>
              {t('Performer selected')}
            </Text>
          </View>
        </CardContent>
      )}

      {/* Подвал с кнопками - Pending */}
      {pendingResponse && (
        <CardFooter
          leftContent={
            <TouchableOpacity
              style={{flex: 1}}
              onPress={onSendContacts}
              activeOpacity={0.8}>
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 8,
                  shadowColor: '#3B82F6',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.25,
                  shadowRadius: 8,
                  elevation: 4,
                }}>
                <Ionicons name="mail" size={18} color="#FFFFFF" />
                <Text style={{color: '#FFFFFF', fontWeight: '600', fontSize: 14}}>
                  {t('Send contacts')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          }
          rightContent={
            <TouchableOpacity
              style={{
                paddingVertical: 12,
                paddingHorizontal: 14,
                backgroundColor: '#FEF2F2',
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#FEE2E2',
              }}
              onPress={onReject}
              activeOpacity={0.8}>
              <Ionicons name="close" size={20} color="#EF4444" />
            </TouchableOpacity>
          }
        />
      )}

      {/* Подвал с кнопкой "Выбрать" - Contacts Sent */}
      {!performerSelected && !isRejected && contactsSent && (
        <CardFooter>
          <TouchableOpacity
            style={{flex: 1}}
            onPress={onSelectPerformer}
            activeOpacity={0.8}>
            <LinearGradient
              colors={['#10B981', '#059669']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 8,
                shadowColor: '#10B981',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.25,
                shadowRadius: 8,
                elevation: 4,
              }}>
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={{color: '#FFFFFF', fontWeight: '600', fontSize: 14}}>
                {t('Select performer')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </CardFooter>
      )}
    </PremiumCard>
  );
}
