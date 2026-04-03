import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import PropTypes from 'prop-types';
import LinearGradient from 'react-native-linear-gradient';
import {useSelector} from 'react-redux';
import ProgressBar from './ProgressBar';
import InfoTooltip from './InfoTooltip';

/**
 * CurrentPlanCard - Карточка текущего тарифного плана
 * 
 * Features:
 * - Отображение информации о текущем тарифе
 * - 2 прогресс-бара (Leads + Response Slots)
 * - Tooltips для объяснения концепций
 * - Warning states
 * - Кнопка Upgrade
 */
const CurrentPlanCard = ({onUpgrade}) => {
  // Получаем данные из Redux
  const subscription = useSelector(state => state.subscriptions);
  const {
    tariff,
    is_active,
    subscription_ends_at,
    days_until_expiration,
    used_leads_count,
    available_leads,
    active_response_slots,
    available_response_slots,
  } = subscription;

  // Если нет активного тарифа - показываем Free card
  if (!is_active || !tariff || tariff.name === 'Free') {
    return <FreeCard onUpgrade={onUpgrade} />;
  }

  const maxLeads = tariff.max_leads || 0;
  const maxSlots = tariff.max_response_slots || 0;
  const totalLeads = used_leads_count + available_leads;

  // Форматирование даты
  const formatDate = dateString => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(99, 102, 241, 0.05)', 'rgba(168, 85, 247, 0.05)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradient}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerIcon}>💳</Text>
              <Text style={styles.headerTitle}>Your Current Plan</Text>
            </View>
          </View>

          {/* Plan Name & Validity */}
          <View style={styles.planInfo}>
            <View style={styles.planNameContainer}>
              <Text style={styles.planBadge}>🌟</Text>
              <Text style={styles.planName}>{tariff.name} Plan</Text>
            </View>
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={onUpgrade}
              activeOpacity={0.8}>
              <Text style={styles.upgradeButtonText}>Upgrade</Text>
            </TouchableOpacity>
          </View>

          {subscription_ends_at && (
            <Text style={styles.validity}>
              Valid until: {formatDate(subscription_ends_at)}
              {days_until_expiration !== null && (
                <Text style={styles.daysLeft}> ({days_until_expiration} days left)</Text>
              )}
            </Text>
          )}

          <View style={styles.divider} />

          {/* Leads Metric */}
          <View style={styles.metricSection}>
            <View style={styles.metricHeader}>
              <View style={styles.metricTitleRow}>
                <Text style={styles.metricIcon}>💼</Text>
                <Text style={styles.metricLabel}>Leads (Client Contacts)</Text>
                <InfoTooltip
                  title="💼 What are Leads?"
                  content={
                    <View>
                      <Text style={styles.tooltipText}>
                        Leads are client contacts you receive when a customer chooses you for
                        their order.
                      </Text>
                      <Text style={[styles.tooltipText, styles.tooltipImportant]}>
                        {'\n'}⚠️ Important:
                      </Text>
                      <Text style={styles.tooltipText}>
                        • 1 Lead = 1 contact received{'\n'}
                        • Used when customer sends info{'\n'}
                        • NOT refunded if deal fails{'\n'}
                        • Resets with new subscription
                      </Text>
                    </View>
                  }
                />
              </View>
              <Text style={styles.metricCount}>
                {available_leads} / {maxLeads}
              </Text>
            </View>
            <ProgressBar
              value={used_leads_count}
              max={maxLeads}
              colorScheme="leads"
              animated
              showShimmer={available_leads < maxLeads * 0.2}
            />
            <Text style={styles.metricSubtext}>
              You can receive {available_leads} more client contact{available_leads !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* Response Slots Metric */}
          <View style={styles.metricSection}>
            <View style={styles.metricHeader}>
              <View style={styles.metricTitleRow}>
                <Text style={styles.metricIcon}>📨</Text>
                <Text style={styles.metricLabel}>Response Slots</Text>
                <InfoTooltip
                  title="📨 What are Response Slots?"
                  content={
                    <View>
                      <Text style={styles.tooltipText}>
                        Response Slots limit how many unanswered responses you can have at the same
                        time.
                      </Text>
                      <Text style={[styles.tooltipText, styles.tooltipImportant]}>
                        {'\n'}How it works:
                      </Text>
                      <Text style={styles.tooltipText}>
                        • Send response = 1 slot used{'\n'}
                        • Customer replies = slot freed{'\n'}
                        • Prevents spam, ensures quality
                      </Text>
                    </View>
                  }
                />
              </View>
              <Text style={styles.metricCount}>
                {available_response_slots} / {maxSlots}
              </Text>
            </View>
            <ProgressBar
              value={active_response_slots}
              max={maxSlots}
              colorScheme="slots"
              animated
              showShimmer={available_response_slots === 0}
            />
            <Text style={styles.metricSubtext}>
              You can send {available_response_slots} more response{available_response_slots !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* Warning Note */}
          <View style={styles.warningNote}>
            <Text style={styles.warningIcon}>⚠️</Text>
            <Text style={styles.warningText}>
              Remember: Leads are charged when you receive contacts and are not refunded if deal
              fails
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

/**
 * FreeCard - Карточка для пользователей без активной подписки
 */
const FreeCard = ({onUpgrade}) => {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#F59E0B', '#EF4444']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.freeGradient}>
        <View style={styles.freeCard}>
          <Text style={styles.freeIcon}>⚠️</Text>
          <Text style={styles.freeTitle}>No Active Subscription</Text>
          <Text style={styles.freeDescription}>
            Subscribe to start receiving client contacts and grow your business
          </Text>

          <View style={styles.freeBenefits}>
            <BenefitItem text="Access to client contacts (Leads)" />
            <BenefitItem text="Multiple response slots" />
            <BenefitItem text="Full order management" />
            <BenefitItem text="Premium support" />
          </View>

          <TouchableOpacity
            style={styles.freeCTAButton}
            onPress={onUpgrade}
            activeOpacity={0.8}>
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.freeCTAGradient}>
              <Text style={styles.freeCTAText}>Choose Your Plan</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
};

const BenefitItem = ({text}) => (
  <View style={styles.benefitItem}>
    <Text style={styles.benefitCheck}>✓</Text>
    <Text style={styles.benefitText}>{text}</Text>
  </View>
);

CurrentPlanCard.propTypes = {
  onUpgrade: PropTypes.func,
};

FreeCard.propTypes = {
  onUpgrade: PropTypes.func,
};

BenefitItem.propTypes = {
  text: PropTypes.string.isRequired,
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  gradient: {
    padding: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 22,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  planInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  planBadge: {
    fontSize: 18,
    marginRight: 8,
  },
  planName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  upgradeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(53, 121, 245, 0.1)',
  },
  upgradeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3579F5',
  },
  validity: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 14,
  },
  daysLeft: {
    fontWeight: '600',
    color: '#4B5563',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginBottom: 14,
  },
  metricSection: {
    marginBottom: 16,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  metricTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metricIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  metricLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginRight: 8,
  },
  metricCount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3579F5',
  },
  metricSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 6,
  },
  warningNote: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginTop: 4,
  },
  warningIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  warningText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
    lineHeight: 16,
  },
  tooltipText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#4B5563',
  },
  tooltipImportant: {
    fontWeight: '600',
    color: '#111827',
  },
  // Free Card Styles
  freeGradient: {
    padding: 1,
  },
  freeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 20,
    alignItems: 'center',
  },
  freeIcon: {
    fontSize: 42,
    marginBottom: 12,
  },
  freeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  freeDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
  },
  freeBenefits: {
    width: '100%',
    marginBottom: 20,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  benefitCheck: {
    fontSize: 16,
    color: '#10B981',
    marginRight: 12,
    fontWeight: '700',
  },
  benefitText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  freeCTAButton: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#3579F5',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  freeCTAGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  freeCTAText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default CurrentPlanCard;

