import React from 'react';
import {View} from 'react-native';
import Text from '../Text';
import {useTranslation} from 'react-i18next';
import {PremiumCard, CardContent} from '../premium';

/**
 * StatisticsCard - Карточка статистики медиатора
 * 
 * @param {number} activeDealsCount - Количество активных проектов
 * @param {number} availableOrdersCount - Количество доступных заказов
 */
const StatisticsCard = ({activeDealsCount = 0, availableOrdersCount = 0}) => {
  const {t} = useTranslation();

  return (
    <PremiumCard>
      <View style={{paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12}}>
        <Text style={{fontSize: 18, fontWeight: '700', color: '#111827'}}>
          {t('Statistics')}
        </Text>
      </View>
      <CardContent>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-around',
            paddingVertical: 8,
          }}>
          {/* Active Projects */}
          <View style={{alignItems: 'center', flex: 1}}>
            <Text
              style={{
                fontSize: 36,
                fontWeight: '700',
                color: '#10B981', // Зеленый
                lineHeight: 40,
                marginBottom: 8,
              }}>
              {activeDealsCount}
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: '#6B7280',
                textAlign: 'center',
                lineHeight: 20,
              }}>
              {t('Active Projects')}
            </Text>
          </View>

          {/* Разделитель */}
          <View
            style={{
              width: 1,
              backgroundColor: '#E5E7EB',
              marginHorizontal: 16,
            }}
          />

          {/* Available Orders */}
          <View style={{alignItems: 'center', flex: 1}}>
            <Text
              style={{
                fontSize: 36,
                fontWeight: '700',
                color: '#3B82F6', // Синий
                lineHeight: 40,
                marginBottom: 8,
              }}>
              {availableOrdersCount}
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: '#6B7280',
                textAlign: 'center',
                lineHeight: 20,
              }}>
              {t('Available Orders')}
            </Text>
          </View>
        </View>
      </CardContent>
    </PremiumCard>
  );
};

export default StatisticsCard;


