import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import PremiumCard from './PremiumCard';
import CardHeader from './CardHeader';
import CardTitle from './CardTitle';
import CardContent from './CardContent';
import CardFooter from './CardFooter';
import StatusBadge from './StatusBadge';
import InfoBadge from './InfoBadge';
import CounterBadge from './CounterBadge';
import MetaItem from './MetaItem';
import PriceDisplay from './PriceDisplay';
import styles from '../../styles';
import {formatPrice} from '../../utils/orderUtils';
import {getWorkDirectionName} from '../../utils/workTranslations';
import {getOrderStatus} from '../../config/orderStatuses';

/**
 * Карточка заказа в Premium дизайне
 * Собрана из базовых компонентов дизайн-системы
 * 
 * @param {object} order - объект заказа
 * @param {function} onPress - обработчик нажатия
 * @param {number} index - индекс для анимации
 * @param {boolean} hideResponsesCount - скрыть счетчик откликов (для исполнителей)
 */
export default function OrderCard({order, onPress, index = 0, hideResponsesCount = false}) {
  const {t} = useTranslation();

  if (!order) return null;

  // Форматируем дату
  const formatDate = dateString => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Получаем статус из единой системы
  const statusConfig = getOrderStatus(order.status);
  const currentStatus = {
    text: t(statusConfig.translationKey),
    gradient: statusConfig.gradient,
    icon: statusConfig.icon,
  };

  // Маппинг направлений работ
  const directionMapping = {
    5: {key: 'repair_and_construction', icon: 'hammer-outline'},
    6: {key: 'handyman_services', icon: 'construct-outline'},
    7: {key: 'air_conditioning', icon: 'snow-outline'},
    8: {key: 'painting_and_finishing', icon: 'color-palette-outline'},
    9: {key: 'electrical', icon: 'flash-outline'},
    10: {key: 'plumbing', icon: 'water-outline'},
    11: {key: 'cleaning', icon: 'sparkles-outline'},
    12: {key: 'custom_furniture', icon: 'cube-outline'},
    13: {key: 'interior_design', icon: 'color-palette-outline'},
    14: {key: 'landscape_design', icon: 'leaf-outline'},
    15: {key: 'roofing_and_facade', icon: 'umbrella-outline'},
    16: {key: 'building_construction', icon: 'construct-outline'},
  };

  const workDirectionId = order.work_direction;
  const directionInfo = directionMapping[workDirectionId];
  const categoryKey = directionInfo?.key || workDirectionId;
  const categoryName = categoryKey ? getWorkDirectionName(categoryKey) : null;
  const categoryIcon = directionInfo?.icon || null;

  const responsesCount = order.responses_count || order.order_responses_count || 0;
  const hasNewResponses = responsesCount > 0 && [0, 2].includes(order.status);

  return (
    <PremiumCard onPress={onPress} index={index}>
      {/* Шапка */}
      <CardHeader
        leftContent={
          <StatusBadge
            text={currentStatus.text}
            gradient={currentStatus.gradient}
            icon={currentStatus.icon}
          />
        }
        dateText={formatDate(order.created_at)}
      />

      {/* Заголовок */}
      <CardTitle title={order.name || order.title} />

      {/* Контент */}
      <CardContent>
        {/* Категория и отклики */}
        <View style={localStyles.row}>
          {categoryName && (
            <InfoBadge
              text={categoryName}
              icon={categoryIcon}
              iconColor={styles.colors.primary}
              textColor={styles.colors.primary}
            />
          )}
          {!hideResponsesCount && (
            <CounterBadge
              count={responsesCount}
              icon="people"
              active={hasNewResponses}
            />
          )}
        </View>

        {/* Адрес и дата */}
        <View style={localStyles.metaRow}>
          <MetaItem
            icon="location"
            text={order.address || order.city || t('Address')}
          />
          <MetaItem
            icon="calendar"
            text={
              order.work_date
                ? formatDate(order.work_date)
                : t('Date not specified')
            }
          />
        </View>
      </CardContent>

      {/* Подвал */}
      <CardFooter
        leftContent={
          <PriceDisplay label={t('Budget')} value={formatPrice(order.max_amount)} />
        }
        buttonText={t('View details')}
        onButtonPress={onPress}
      />
    </PremiumCard>
  );
}

const localStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
});

