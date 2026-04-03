import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';

/**
 * DealSummaryCard - компактная сводка по сделке
 * 
 * @param {string} orderTitle - название заказа
 * @param {string} executorName - имя исполнителя
 * @param {string} executorPhone - телефон исполнителя
 * @param {number} projectBudget - бюджет проекта
 * @param {number} commissionPercent - процент комиссии
 * @param {number} commissionAmount - сумма комиссии
 * @param {Function} onViewDetails - просмотр деталей заказа
 * @param {string} currency - валюта
 */
export default function DealSummaryCard({
  orderTitle = '',
  executorName = '',
  executorPhone = '',
  projectBudget = 0,
  commissionPercent = 0,
  commissionAmount = 0,
  onViewDetails,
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

  return (
    <PremiumCard>
      <CardContent>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="document-text" size={24} color="#3B82F6" />
          <Text style={styles.title}>{t('Deal Summary')}</Text>
        </View>

        {/* Order Name */}
        <View style={styles.infoBlock}>
          <View style={styles.iconLabelRow}>
            <Ionicons name="briefcase-outline" size={16} color="#6B7280" />
            <Text style={styles.infoLabel}>{t('Order Name')}</Text>
          </View>
          <Text style={styles.infoValue}>{orderTitle || t('Not specified')}</Text>
        </View>

        {/* Selected Executor */}
        <View style={styles.infoBlock}>
          <View style={styles.iconLabelRow}>
            <Ionicons name="person-outline" size={16} color="#6B7280" />
            <Text style={styles.infoLabel}>{t('Selected Executor')}</Text>
          </View>
          <Text style={styles.infoValue}>{executorName || t('Not assigned yet')}</Text>
          {executorPhone && (
            <View style={styles.phoneRow}>
              <Ionicons name="call-outline" size={14} color="#6B7280" />
              <Text style={styles.phoneText}>{executorPhone}</Text>
            </View>
          )}
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Financial Info */}
        <View style={styles.financialSection}>
          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>{t('Project Budget')}:</Text>
            <Text style={styles.financialValue}>{formatAmount(projectBudget)}</Text>
          </View>
          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>{t('Commission')}:</Text>
            <Text style={styles.financialValue}>
              {commissionPercent}% ({formatAmount(commissionAmount)})
            </Text>
          </View>
        </View>

        {/* View Details Button */}
        {onViewDetails && (
          <>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.viewButton} onPress={onViewDetails}>
              <Ionicons name="eye-outline" size={18} color="#3B82F6" />
              <Text style={styles.viewButtonText}>{t('View Full Order Details')}</Text>
              <Ionicons name="chevron-forward" size={18} color="#3B82F6" />
            </TouchableOpacity>
          </>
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
  infoBlock: {
    marginBottom: 12,
  },
  iconLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    lineHeight: 20,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  phoneText: {
    fontSize: 14,
    color: '#6B7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  financialSection: {
    gap: 8,
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  financialLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  financialValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    flex: 1,
    textAlign: 'center',
  },
});








