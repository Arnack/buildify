import React from 'react';
import {View, StyleSheet} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';

/**
 * FinancialSummaryCard - крупное отображение финансовой информации
 * 
 * @param {number} commissionAmount - сумма комиссии
 * @param {number} commissionPercent - процент комиссии
 * @param {number} projectBudget - бюджет проекта
 * @param {string} currency - валюта (по умолчанию AED)
 * @param {boolean} highlighted - выделить карточку градиентом
 */
export default function FinancialSummaryCard({
  commissionAmount = 0,
  commissionPercent = 0,
  projectBudget = 0,
  currency = 'AED',
  highlighted = true,
}) {
  const formatAmount = amount => {
    if (!amount || amount === 0) return `0 ${currency}`;
    return `${amount.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })} ${currency}`;
  };

  const content = (
    <View style={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="cash" size={28} color={highlighted ? '#10B981' : '#3B82F6'} />
        <Text style={[styles.title, highlighted && styles.titleHighlighted]}>
          Your Margin
        </Text>
      </View>

      {/* Amount */}
      <Text style={[styles.amount, highlighted && styles.amountHighlighted]}>
        {formatAmount(commissionAmount)}
      </Text>

      {/* Formula */}
      <Text style={[styles.formula, highlighted && styles.formulaHighlighted]}>
        ({commissionPercent}% from {formatAmount(projectBudget)})
      </Text>
    </View>
  );

  if (highlighted) {
    return (
      <LinearGradient
        colors={['#F0FDF4', '#DCFCE7']}
        style={styles.gradientContainer}>
        {content}
      </LinearGradient>
    );
  }

  return (
    <PremiumCard>
      <CardContent>{content}</CardContent>
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  content: {
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  titleHighlighted: {
    color: '#059669',
  },
  amount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    letterSpacing: -0.5,
    lineHeight: 40,
    textAlign: 'center',
  },
  amountHighlighted: {
    color: '#10B981',
  },
  formula: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  formulaHighlighted: {
    color: '#059669',
  },
});

