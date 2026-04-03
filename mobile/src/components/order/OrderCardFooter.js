import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import styles from '../../styles';
import {formatPrice} from '../../utils/orderUtils';

/**
 * Компонент подвала карточки заказа (бюджет + кнопка)
 * Извлечен из MyOrderCard_Premium.js
 * 
 * @param {number} maxAmount - максимальная сумма
 * @param {function} onPress - обработчик нажатия кнопки
 */
export default function OrderCardFooter({maxAmount, onPress}) {
  const {t} = useTranslation();

  return (
    <View style={localStyles.bottomSection}>
      <View style={localStyles.priceContainer}>
        <Text style={localStyles.priceLabel}>{t('Budget')}</Text>
        <Text style={localStyles.priceValue}>{formatPrice(maxAmount)}</Text>
      </View>

      <TouchableOpacity
        style={localStyles.actionButton}
        activeOpacity={0.7}
        onPress={onPress}>
        <Text style={localStyles.actionText}>{t('View details')}</Text>
        <Ionicons name="arrow-forward" size={14} color={styles.colors.primary} />
      </TouchableOpacity>
    </View>
  );
}

const localStyles = StyleSheet.create({
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FAFBFC',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.04)',
  },
  priceContainer: {
    gap: 2,
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: styles.colors.primary,
  },
});


