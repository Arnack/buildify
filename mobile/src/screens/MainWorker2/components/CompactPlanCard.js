import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import PropTypes from 'prop-types';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ProgressBar from '../../Subscription/components/ProgressBar';

/**
 * CompactPlanCard - Компактная версия карточки тарифа для Main Screen 2.0
 * 
 * Features:
 * - Минималистичный дизайн
 * - 2 компактных прогресс-бара
 * - Уменьшенные шрифты
 * - Без tooltips и длинных описаний
 */
const CompactPlanCard = ({onUpgrade}) => {
  const {t} = useTranslation();
  const subscription = useSelector(state => state.subscriptions);
  
  const {
    tariff,
    is_active,
    used_leads_count,
    available_leads,
    active_response_slots,
    available_response_slots,
  } = subscription;

  // Если нет активного тарифа
  if (!is_active || !tariff || tariff.name === 'Free') {
    return (
      <View style={styles.freeContainer}>
        <View style={styles.freeContent}>
          <Ionicons name="alert-circle" size={20} color="#F59E0B" />
          <Text style={styles.freeText}>{t('No Active Subscription')}</Text>
        </View>
        <TouchableOpacity
          style={styles.upgradeButtonSmall}
          onPress={onUpgrade}
          activeOpacity={0.8}>
          <Text style={styles.upgradeButtonText}>{t('Upgrade')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const maxLeads = tariff.max_leads || 0;
  const maxSlots = tariff.max_response_slots || 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.planNameContainer}>
          <Text style={styles.planBadge}>💎</Text>
          <Text style={styles.planName}>{tariff.name}</Text>
        </View>
        <TouchableOpacity
          style={styles.upgradeButton}
          onPress={onUpgrade}
          activeOpacity={0.8}>
          <Text style={styles.upgradeButtonText}>{t('Upgrade')}</Text>
          <Ionicons name="arrow-forward" size={12} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      {/* Progress Bars - Compact */}
      <View style={styles.metricsContainer}>
        {/* Leads */}
        <View style={styles.metricRow}>
          <View style={styles.metricHeader}>
            <Ionicons name="briefcase" size={14} color="#3B82F6" />
            <Text style={styles.metricLabel}>{t('main_worker_2.quick_access.response_slots')}</Text>
          </View>
          <Text style={styles.metricCount}>
            {available_response_slots} / {maxSlots}
          </Text>
        </View>
        <ProgressBar
          value={active_response_slots}
          max={maxSlots}
          colorScheme="slots"
          height={6}
          animated
          showShimmer={available_response_slots === 0}
        />

        {/* Slots */}
        <View style={[styles.metricRow, {marginTop: 10}]}>
          <View style={styles.metricHeader}>
            <Ionicons name="people" size={14} color="#10B981" />
            <Text style={styles.metricLabel}>{t('Leads')}</Text>
          </View>
          <Text style={styles.metricCount}>
            {available_leads} / {maxLeads}
          </Text>
        </View>
        <ProgressBar
          value={used_leads_count}
          max={maxLeads}
          colorScheme="leads"
          height={6}
          animated
          showShimmer={available_leads < maxLeads * 0.2}
        />
      </View>
    </View>
  );
};

CompactPlanCard.propTypes = {
  onUpgrade: PropTypes.func,
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  planNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  planBadge: {
    fontSize: 16,
    marginRight: 6,
  },
  planName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 0.2,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
  },
  upgradeButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B82F6',
    marginRight: 4,
    letterSpacing: 0.3,
  },
  metricsContainer: {
    // Контейнер для метрик
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    marginLeft: 7,
    letterSpacing: 0.2,
  },
  metricCount: {
    fontSize: 13,
    fontWeight: '800',
    color: '#3B82F6',
    letterSpacing: 0.3,
  },
  // Free card styles
  freeContainer: {
    backgroundColor: 'rgba(254, 243, 199, 0.95)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#F59E0B',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  freeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  freeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
    marginLeft: 8,
    letterSpacing: 0.2,
  },
  upgradeButtonSmall: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F59E0B',
    shadowColor: '#F59E0B',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
});

export default CompactPlanCard;

