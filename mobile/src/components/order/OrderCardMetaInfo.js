import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import styles from '../../styles';
import {getWorkDirectionName} from '../../utils/workTranslations';

/**
 * Компонент мета-информации карточки заказа
 * (категория, отклики, адрес, дата)
 * Извлечен из MyOrderCard_Premium.js
 * 
 * @param {number} workDirection - ID направления работ
 * @param {string} categoryName - название категории
 * @param {string} categoryIcon - иконка категории
 * @param {number} responsesCount - количество откликов
 * @param {boolean} hasNewResponses - есть ли новые отклики
 * @param {string} address - адрес
 * @param {string} city - город
 * @param {string} workDate - дата работ
 */
export default function OrderCardMetaInfo({
  workDirection,
  categoryName,
  categoryIcon,
  responsesCount = 0,
  hasNewResponses = false,
  address,
  city,
  workDate,
}) {
  const {t} = useTranslation();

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

  return (
    <View style={localStyles.compactInfo}>
      {/* Category and Responses */}
      <View style={localStyles.categoryResponsesRow}>
        {/* Category */}
        {categoryName && (
          <View style={localStyles.categoryBadge}>
            {categoryIcon && (
              <Ionicons
                name={categoryIcon}
                size={14}
                color={styles.colors.primary}
              />
            )}
            <Text style={localStyles.categoryText} numberOfLines={1}>
              {categoryName}
            </Text>
          </View>
        )}

        {/* Responses count */}
        <View
          style={[
            localStyles.responsesBox,
            hasNewResponses && localStyles.responsesBoxActive,
          ]}>
          <Ionicons
            name="people"
            size={12}
            color={hasNewResponses ? '#EF4444' : '#6B7280'}
          />
          <Text
            style={[
              localStyles.responsesBoxText,
              hasNewResponses && localStyles.responsesBoxTextActive,
            ]}>
            {responsesCount}
          </Text>
        </View>
      </View>

      {/* Address and Date */}
      <View style={localStyles.metaRow}>
        <View style={localStyles.metaItem}>
          <Ionicons name="location" size={12} color="#6B7280" />
          <Text style={localStyles.metaText} numberOfLines={1}>
            {address || city || t('Address')}
          </Text>
        </View>
        <View style={localStyles.metaItem}>
          <Ionicons name="calendar" size={12} color="#6B7280" />
          <Text style={localStyles.metaText} numberOfLines={1}>
            {workDate ? formatDate(workDate) : t('Date not specified')}
          </Text>
        </View>
      </View>
    </View>
  );
}

const localStyles = StyleSheet.create({
  compactInfo: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  categoryResponsesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
  },
  categoryText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: styles.colors.primary,
  },
  responsesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    minWidth: 60,
    justifyContent: 'center',
  },
  responsesBoxActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
  },
  responsesBoxText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  responsesBoxTextActive: {
    color: '#EF4444',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  metaItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: '#9CA3AF',
  },
});


