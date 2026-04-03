import React, {useRef, useEffect} from 'react';
import {View, Animated, ActivityIndicator, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';
import CommissionPercentInput from './CommissionPercentInput';
import Text from '../Text';

// Local formatPrice function
const formatPrice = (amount) => {
  if (!amount || amount === 0) return '0 AED';
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return '0 AED';
  return `${new Intl.NumberFormat('en-US').format(numericAmount)} AED`;
};

/**
 * MarginCalculatorCard - Калькулятор маржи
 * 
 * @param {number} projectBudget - бюджет проекта (от выбранного исполнителя)
 * @param {string} commissionPercent - процент комиссии
 * @param {function} onCommissionChange - изменение процента
 * @param {number} calculatedMargin - рассчитанная маржа
 * @param {boolean} autoSaving - идет автосохранение
 * @param {boolean} saved - сохранено
 * @param {function} t - функция переводов
 */
export default function MarginCalculatorCard({
  projectBudget = 0,
  commissionPercent = '',
  onCommissionChange,
  calculatedMargin = 0,
  autoSaving = false,
  saved = false,
  t,
}) {
  const marginScale = useRef(new Animated.Value(1)).current;
  const formulaOpacity = useRef(new Animated.Value(0)).current;

  // Анимация при изменении маржи
  useEffect(() => {
    Animated.sequence([
      Animated.spring(marginScale, {
        toValue: 1.1,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.spring(marginScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
  }, [calculatedMargin]);

  // Анимация формулы при вводе процента
  useEffect(() => {
    if (commissionPercent) {
      Animated.sequence([
        Animated.timing(formulaOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(formulaOpacity, {
          toValue: 0.7,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [commissionPercent]);

  const isNegativeMargin = calculatedMargin < 0;

  return (
    <PremiumCard style={styles.card}>
      <CardContent style={styles.content}>
        {/* Title */}
        <View style={styles.titleRow}>
          <Ionicons name="calculator" size={18} color="#3B82F6" />
          <Text style={styles.title}>
            {t('Margin Calculator')}
          </Text>
        </View>

        {/* Project Budget */}
        <View style={styles.budgetRow}>
          <Text style={styles.budgetLabel}>
            {t('Project Budget')}:
          </Text>
          <Text style={styles.budgetValue}>
            {formatPrice(projectBudget)}
          </Text>
        </View>

        {/* Commission Input */}
        <CommissionPercentInput
          label={t('Commission Percent')}
          value={commissionPercent}
          onChange={onCommissionChange}
          required
          autoSaving={autoSaving}
          saved={saved}
          t={t}
        />

        {/* Visual Formula */}
        {commissionPercent && projectBudget > 0 && (
          <Animated.View
            style={[
              styles.formulaContainer,
              {opacity: formulaOpacity},
            ]}>
            <Ionicons name="bulb-outline" size={16} color="#3B82F6" />
            <Text style={styles.formulaText}>
              {formatPrice(projectBudget)} × {commissionPercent}% ÷ 100 = {formatPrice(calculatedMargin)}
            </Text>
          </Animated.View>
        )}

        {/* Your Margin */}
        <View
          style={[
            styles.marginContainer,
            isNegativeMargin ? styles.marginContainerNegative : styles.marginContainerPositive,
          ]}>
          <View style={styles.marginRow}>
            <View style={styles.marginLabelRow}>
              <Ionicons
                name={isNegativeMargin ? 'alert-circle' : 'cash'}
                size={16}
                color={isNegativeMargin ? '#EF4444' : '#10B981'}
              />
              <Text
                style={[
                  styles.marginLabel,
                  {color: isNegativeMargin ? '#991B1B' : '#065F46'},
                ]}>
                {t('Your Margin')}:
              </Text>
            </View>
            <Animated.Text
              style={[
                styles.marginValue,
                {
                  color: isNegativeMargin ? '#DC2626' : '#059669',
                  transform: [{scale: marginScale}],
                },
              ]}>
              {formatPrice(calculatedMargin)}
            </Animated.Text>
          </View>
        </View>
      </CardContent>
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
  },
  content: {
    padding: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  budgetLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  budgetValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  formulaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  formulaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#3B82F6',
    lineHeight: 16,
  },
  marginContainer: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    minHeight: 36,
    marginBottom: 16,
  },
  marginContainerPositive: {
    backgroundColor: '#D1FAE5',
    borderColor: '#6EE7B7',
  },
  marginContainerNegative: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  marginRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  marginLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  marginLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  marginValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

