import React from 'react';
import {View} from 'react-native';
import Text from '../Text';
import {
  PremiumCard,
  CardTitle,
  CardContent,
  InfoBadge,
  MetaItem,
  PriceDisplay,
  SectionDivider,
} from '../premium';
import {getWorkDirectionName, getWorkTypeName} from '../../utils/workTranslations';

/**
 * Карточка с деталями заказа для экрана исполнителя
 * 
 * @param {Object} props
 * @param {Object} props.orderData - Данные заказа
 * @param {Function} props.t - Функция перевода
 */
const OrderWorkerDetailsCard = ({orderData, t}) => {
  if (!orderData) return null;

  // Получаем переведенные названия для направления и типа работы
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

  const workDirectionId = orderData.work_direction;
  const directionKey = directionMapping[workDirectionId] || workDirectionId;
  const workDirectionName = directionKey
    ? getWorkDirectionName(directionKey) || orderData.work_direction_label
    : orderData.work_direction_label;

  const workTypeName = orderData.work_type_label || null;

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (error) {
      return dateString;
    }
  };

  return (
    <PremiumCard>
      <CardTitle>{t('Order information')}</CardTitle>
      <CardContent>
        {/* Стоимость */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '500',
              color: '#6B7280',
              lineHeight: 20,
            }}>
            {t('Cost of work')}
          </Text>
          <PriceDisplay amount={orderData.max_amount || 0} currency="AED" />
        </View>

        <SectionDivider marginVertical={8} />

        {/* Направление работы */}
        {workDirectionName && (
          <View style={{marginBottom: 8}}>
            <InfoBadge
              icon="construct"
              text={workDirectionName}
              iconColor="#3B82F6"
              textColor="#3B82F6"
              backgroundColor="#EFF6FF"
              borderColor="#BFDBFE"
            />
          </View>
        )}

        {/* Тип работы */}
        {workTypeName && workTypeName !== workDirectionName && (
          <View style={{marginBottom: 8}}>
            <InfoBadge
              icon="build"
              text={workTypeName}
              iconColor="#6B7280"
              backgroundColor="#F3F4F6"
              textColor="#111827"
              borderColor="#E5E7EB"
            />
          </View>
        )}

        {/* Дата */}
        {(orderData.work_date || orderData.start_date) && (
          <>
            <SectionDivider marginVertical={8} />
            <MetaItem
              icon="calendar"
              label={t('Date and time')}
              value={
                orderData.work_date
                  ? `${formatDate(orderData.work_date)}${
                      orderData.work_time ? `, ${t(orderData.work_time)}` : ''
                    }`
                  : orderData.start_date
                  ? `${formatDate(orderData.start_date)}${
                      orderData.start_time
                        ? `, ${t(orderData.start_time)}`
                        : ''
                    } - ${formatDate(orderData.end_date)}${
                      orderData.end_time ? `, ${t(orderData.end_time)}` : ''
                    }`
                  : ''
              }
            />
          </>
        )}

        {/* Адрес */}
        {orderData.address && (
          <>
            <SectionDivider marginVertical={8} />
            <MetaItem
              icon="location"
              label={t('Address')}
              value={orderData.address}
            />
          </>
        )}

        {/* Комментарий */}
        {orderData.description && (
          <>
            <SectionDivider marginVertical={8} />
            <View>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '500',
                  color: '#6B7280',
                  marginBottom: 6,
                  lineHeight: 16,
                }}>
                {t('Comment for executor')}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '400',
                  color: '#111827',
                  lineHeight: 22,
                }}>
                {orderData.description}
              </Text>
            </View>
          </>
        )}
      </CardContent>
    </PremiumCard>
  );
};

export default OrderWorkerDetailsCard;


