import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';
import ActionButton from '../premium/ActionButton';
import DatePickerInput from '../DatePickerInput';

/**
 * CommissionStatusCard - управление статусом комиссии
 * 
 * @param {number} commissionAmount - сумма комиссии
 * @param {string} receivedDate - дата получения комиссии
 * @param {Function} onDateChange - обработчик изменения даты
 * @param {Function} onMarkReceived - отметить как полученную
 * @param {boolean} isReceived - получена ли комиссия
 * @param {boolean} loading - загрузка
 * @param {string} currency - валюта
 */
export default function CommissionStatusCard({
  commissionAmount = 0,
  receivedDate = null,
  onDateChange,
  onMarkReceived,
  isReceived = false,
  loading = false,
  currency = 'AED',
  t = (key) => key,
}) {
  const formatAmount = amount => {
    if (!amount || amount === 0) return `0 ${currency}`;
    return `${amount.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })} ${currency}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    // Handle different date formats
    const date = typeof dateString === 'string' && dateString.includes('.')
      ? (() => {
          const [day, month, year] = dateString.split('.');
          return new Date(year, month - 1, day);
        })()
      : new Date(dateString);
    return date.toLocaleDateString('en-GB').replace(/\//g, '.');
  };

  return (
    <PremiumCard>
      <CardContent>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="cash" size={24} color="#10B981" />
          <Text style={styles.title}>{t('Commission Status')}</Text>
        </View>

        {isReceived ? (
          // Commission Received State
          <View style={styles.receivedContainer}>
            <View style={styles.receivedBadge}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={styles.receivedText}>
                {t('Commission Received')}
              </Text>
            </View>

            <View style={styles.receivedDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('Amount')}:</Text>
                <Text style={styles.detailValue}>{formatAmount(commissionAmount)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('Date')}:</Text>
                <Text style={styles.detailValue}>{formatDate(receivedDate)}</Text>
              </View>
            </View>
          </View>
        ) : (
          // Commission Not Received State
          <View style={styles.pendingContainer}>
            {/* Expected Amount */}
            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>{t('Expected Amount')}:</Text>
              <Text style={styles.amountValue}>{formatAmount(commissionAmount)}</Text>
            </View>

            {/* Date Picker */}
            <View style={styles.dateSection}>
              <DatePickerInput
                label={t('Commission Received Date')}
                placeholder={t('Select date when commission was received')}
                value={receivedDate}
                onChange={onDateChange}
                disabled={false}
              />
            </View>

            {/* Mark as Received Button */}
            {receivedDate && (
              <ActionButton
                title={t('Mark as Received')}
                icon="checkmark-circle"
                variant="success"
                size="large"
                onPress={onMarkReceived}
                loading={loading}
                fullWidth
              />
            )}

            {!receivedDate && (
              <View style={styles.hintContainer}>
                <Ionicons name="information-circle-outline" size={16} color="#6B7280" />
                <Text style={styles.hintText}>
                  {t('Select the date when you received the commission payment')}
                </Text>
              </View>
            )}
          </View>
        )}
      </CardContent>
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  receivedContainer: {
    gap: 16,
  },
  receivedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#F0FDF4',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  receivedText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#10B981',
  },
  receivedDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  pendingContainer: {
    gap: 16,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  amountLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  amountValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  dateSection: {
    // DatePickerInput styles
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
});








