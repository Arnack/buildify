import React, {useMemo} from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumInput from '../premium/PremiumInput';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';

/**
 * InvoiceFinancialSummary - визуализация финансовых расчетов в инвойсе
 * 
 * @param {number} subtotal - подытог
 * @param {number} vatRate - ставка НДС (%)
 * @param {number} vatAmount - сумма НДС (вычисленная)
 * @param {number} totalAmount - итоговая сумма (вычисленная)
 * @param {string} currency - валюта
 * @param {Function} onSubtotalChange - обработчик изменения подытога
 * @param {Function} onVatRateChange - обработчик изменения ставки НДС
 */
export default function InvoiceFinancialSummary({
  subtotal = 0,
  vatRate = 5,
  vatAmount = 0,
  totalAmount = 0,
  currency = 'AED',
  onSubtotalChange,
  onVatRateChange,
  t = (key) => key,
}) {
  const formatAmount = (amount) => {
    if (!amount || amount === 0) return `0 ${currency}`;
    return `${parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`;
  };

  // Формула расчета
  const formula = useMemo(() => {
    if (subtotal > 0 && vatRate > 0) {
      return `${subtotal} × ${vatRate}% = ${formatAmount(vatAmount)}`;
    }
    return '';
  }, [subtotal, vatRate, vatAmount, currency]);

  return (
    <PremiumCard>
      <CardContent>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="calculator" size={24} color="#3B82F6" />
          <Text style={styles.title}>{t('Financial Summary')}</Text>
        </View>

        {/* Inputs */}
        <View style={styles.inputs}>
          <PremiumInput
            label={t('Subtotal')}
            icon="cash-outline"
            value={String(subtotal)}
            onChange={onSubtotalChange}
            keyboardType="numeric"
            suffix={currency}
            required
          />

          <PremiumInput
            label={t('VAT Rate (%)')}
            icon="calculator-outline"
            value={String(vatRate)}
            onChange={onVatRateChange}
            keyboardType="numeric"
            suffix="%"
          />
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* VAT Amount */}
        <View style={styles.calculatedRow}>
          <Text style={styles.calculatedLabel}>{t('VAT Amount')}</Text>
          <Text style={styles.calculatedValue}>{formatAmount(vatAmount)}</Text>
        </View>

        {/* Formula */}
        {formula && (
          <View style={styles.formulaContainer}>
            <Ionicons name="information-circle-outline" size={16} color="#3B82F6" />
            <Text style={styles.formula}>{formula}</Text>
          </View>
        )}

        {/* Double Divider */}
        <View style={styles.doubleDivider}>
          <View style={styles.dividerLine} />
          <View style={styles.dividerLine} />
        </View>

        {/* Total */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{t('TOTAL')}</Text>
          <Text style={styles.totalValue}>{formatAmount(totalAmount)}</Text>
        </View>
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
  inputs: {
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  calculatedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    marginBottom: 8,
  },
  calculatedLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  calculatedValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 22,
  },
  formulaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3B82F6',
    marginBottom: 16,
  },
  formula: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#3B82F6',
  },
  doubleDivider: {
    gap: 3,
    marginBottom: 12,
  },
  dividerLine: {
    height: 1,
    backgroundColor: '#111827',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 1,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#3B82F6',
    letterSpacing: -0.5,
    lineHeight: 32,
  },
});

