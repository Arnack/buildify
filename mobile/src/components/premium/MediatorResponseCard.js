import React from 'react';
import {View, TouchableOpacity, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import PremiumCard from './PremiumCard';

/**
 * Карточка отклика медиатора (VIP сопровождение от Buildlify)
 * Выделяется золотым цветом и специальным бейджем
 * 
 * @component
 * @example
 * <MediatorResponseCard
 *   executor={mediatorData}
 *   response={responseData}
 *   onPress={() => navigateToProfile()}
 *   onSendContacts={() => sendContacts()}
 *   onReject={() => rejectResponse()}
 *   onSelectPerformer={() => selectPerformer()}
 *   getAvatarUrl={(avatar) => avatar.url}
 *   t={(key) => translate(key)}
 * />
 */
export default function MediatorResponseCard({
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
  const rating = executor.average_rating || executor.rating || 0;
  const reviewsCount = executor.reviews_count || 0;
  
  const isRejected = response.status === 1;
  const contactsSent = response.status >= 3 && !isRejected;
  const performerSelected = response.status >= 4;
  const awaitingContacts = response.status === 2;
  const pendingResponse = response.status === 0;

  return (
    <PremiumCard
      index={index}
      style={{
        borderWidth: 2,
        borderColor: '#F59E0B',
        backgroundColor: '#FFFBEB',
      }}>
      {/* VIP Badge - Сопровождение от Buildlify */}
      <View style={{padding: 14, paddingBottom: 0}}>
        <LinearGradient
          colors={['#FBBF24', '#F59E0B', '#D97706']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 8,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            shadowColor: '#F59E0B',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.3,
            shadowRadius: 4,
            elevation: 3,
          }}>
          <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
          <Text
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: '#FFFFFF',
              letterSpacing: 0.5,
            }}>
            VIP {t('Support from Buildlify')}
          </Text>
          <View style={{flex: 1}} />
          <Ionicons name="star" size={16} color="#FFFFFF" />
        </LinearGradient>
      </View>

      {/* Информация об исполнителе */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 14,
        }}>
        {/* Аватар с золотой рамкой */}
        <View
          style={{
            padding: 3,
            borderRadius: 32,
            borderWidth: 2,
            borderColor: '#F59E0B',
            shadowColor: '#F59E0B',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.3,
            shadowRadius: 4,
            elevation: 3,
          }}>
          {executor.avatar && getAvatarUrl ? (
            <Image
              source={{uri: getAvatarUrl(executor.avatar)}}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#FEF3C7',
              }}
            />
          ) : (
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#FEF3C7',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="business" size={24} color="#D97706" />
            </View>
          )}
        </View>

        {/* Информация */}
        <View style={{flex: 1}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4}}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: '#92400E',
              }}>
              {name}
            </Text>
            <Ionicons name="checkmark-circle" size={16} color="#F59E0B" />
          </View>

          {/* Рейтинг */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              marginBottom: 2,
            }}>
            <Ionicons name="star" size={13} color="#FBBF24" />
            <Text style={{fontSize: 13, color: '#78350F', fontWeight: '600'}}>
              {rating > 0 ? rating.toFixed(1) : '0.0'}
            </Text>
            <Text style={{fontSize: 13, color: '#92400E'}}>
              • {reviewsCount} {t('reviews')}
            </Text>
          </View>

          {/* Количество заказов */}
          <Text style={{fontSize: 12, color: '#A16207'}}>
            {t('Orders')}: {ordersCount}
          </Text>
        </View>
      </View>

      {/* Статус контактов */}
      {contactsSent && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 14,
            paddingBottom: 14,
          }}>
          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          <Text style={{fontSize: 13, color: '#10B981', fontWeight: '600'}}>
            {t('Contacts sent')}
          </Text>
        </View>
      )}

      {/* Ожидание контактов от медиатора */}
      {awaitingContacts && (
        <View
          style={{
            backgroundColor: '#FEF3C7',
            borderRadius: 8,
            padding: 12,
            marginHorizontal: 14,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#FDE68A',
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
          }}>
          <Ionicons name="time-outline" size={20} color="#D97706" />
          <Text
            style={{
              fontSize: 13,
              color: '#78350F',
              flex: 1,
              fontWeight: '500',
            }}>
            {t('Waiting for mediator to send their contacts')}
          </Text>
        </View>
      )}

      {/* Кнопки действий */}
      {pendingResponse && (
        <View style={{flexDirection: 'row', gap: 10, padding: 14, paddingTop: 0}}>
          {/* Кнопка "Отправить контакты" */}
          <TouchableOpacity
            style={{flex: 1}}
            onPress={onSendContacts}
            activeOpacity={0.8}>
            <LinearGradient
              colors={['#FBBF24', '#F59E0B', '#D97706']}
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
                shadowColor: '#F59E0B',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 4,
              }}>
              <Ionicons name="mail" size={18} color="#FFFFFF" />
              <Text style={{color: '#FFFFFF', fontWeight: '700', fontSize: 14}}>
                {t('Send contacts')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Кнопка "Отклонить" */}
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
        </View>
      )}

      {/* Кнопка "Выбрать медиатора" */}
      {!performerSelected && !isRejected && contactsSent && (
        <View style={{padding: 14, paddingTop: 0}}>
          <TouchableOpacity onPress={onSelectPerformer} activeOpacity={0.8}>
            <LinearGradient
              colors={['#FBBF24', '#F59E0B', '#D97706']}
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
                shadowColor: '#F59E0B',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 4,
              }}>
              <Ionicons name="star" size={18} color="#FFFFFF" />
              <Text style={{color: '#FFFFFF', fontWeight: '700', fontSize: 14}}>
                {t('Select VIP mediator')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* Медиатор выбран */}
      {performerSelected && (
        <View
          style={{
            backgroundColor: '#FEF3C7',
            borderRadius: 8,
            padding: 12,
            marginHorizontal: 14,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#FDE68A',
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
          }}>
          <Ionicons name="star" size={20} color="#D97706" />
          <Text
            style={{
              fontSize: 13,
              color: '#78350F',
              flex: 1,
              fontWeight: '700',
            }}>
            {t('VIP mediator selected')}
          </Text>
        </View>
      )}
    </PremiumCard>
  );
}

