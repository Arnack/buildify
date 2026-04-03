import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import {
  PremiumCard,
  CardTitle,
  CardContent,
  Avatar,
  RatingDisplay,
} from '../premium';
import {getAvatarUrl} from '../../config';

/**
 * Карточка заказчика для экрана исполнителя
 * 
 * @param {Object} props
 * @param {Object} props.author - Данные заказчика
 * @param {Function} props.onPress - Обработчик нажатия на карточку
 * @param {Function} props.t - Функция перевода
 */
const OrderWorkerCustomerCard = ({author, onPress, t}) => {
  if (!author) return null;

  const customerName = author.name || t('Customer');

  const CardWrapper = onPress ? TouchableOpacity : View;
  const wrapperProps = onPress ? {onPress, activeOpacity: 0.7} : {};

  return (
    <PremiumCard>
      <CardTitle>{t('Customer')}</CardTitle>
      <CardContent>
        <CardWrapper
          style={{flexDirection: 'row', alignItems: 'center'}}
          {...wrapperProps}>
          <Avatar
            source={
              author.avatar ? {uri: getAvatarUrl(author.avatar)} : null
            }
            size={56}
            name={customerName}
            style={{marginRight: 12}}
          />
          <View style={{flex: 1}}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#111827',
                marginBottom: 4,
                lineHeight: 20,
              }}>
              {customerName}
            </Text>
            <RatingDisplay
              rating={author.average_rating || author.customer_rating || 0}
              reviewsCount={
                author.reviews_count || author.customer_reviews_count || 0
              }
            />
          </View>
          {onPress && (
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          )}
        </CardWrapper>
      </CardContent>
    </PremiumCard>
  );
};

export default OrderWorkerCustomerCard;


