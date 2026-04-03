import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';

const ManagerLevelBadge = ({levelData}) => {
  const {t} = useTranslation();
  const [showInfoModal, setShowInfoModal] = useState(false);
  
  if (!levelData) return null;
  
  const {
    level,
    current_rate,
    activity_bonus,
    effective_rate,
    progress,
    activity,
    total_revenue,
  } = levelData;
  
  // Иконки для уровней
  const levelIcons = {
    1: 'star',
    2: 'star-half',
    3: 'trophy',
  };
  
  // Цвета градиента для уровней
  const levelGradients = {
    1: ['#3B82F6', '#2563EB'],
    2: ['#8B5CF6', '#7C3AED'],
    3: ['#F59E0B', '#D97706'],
  };
  
  const gradient = levelGradients[level] || levelGradients[1];
  
  return (
    <>
      <View style={styles.containerWrapper}>
        <LinearGradient
          colors={gradient}
          style={styles.containerBorder}>
          <View style={styles.container}>
        {/* Header with Info Button */}
        <View style={styles.header}>
          <View style={styles.levelBadge}>
            <LinearGradient
              colors={gradient}
              style={styles.levelIconContainer}>
              <Ionicons name={levelIcons[level]} size={20} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.levelText}>
              {t('Manager Level')} {level}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.infoButton}
            onPress={() => setShowInfoModal(true)}
            activeOpacity={0.7}>
            <Ionicons name="information-circle" size={24} color="#94A3B8" />
          </TouchableOpacity>
        </View>
        
        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressBarContainer}>
            <LinearGradient
              colors={gradient}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={[styles.progressBarFill, {width: `${progress.progress}%`}]}
            />
          </View>
          <Text style={styles.progressPercent}>{Math.round(progress.progress)}%</Text>
        </View>
        
        {/* Progress Numbers */}
        <View style={styles.progressNumbers}>
          <Text style={styles.progressCurrent}>
            {progress.current.toLocaleString()} AED
          </Text>
          {progress.target && (
            <>
              <Text style={styles.progressSeparator}>/</Text>
              <Text style={styles.progressTarget}>
                {progress.target.toLocaleString()} AED
              </Text>
            </>
          )}
          {level === 3 && (
            <View style={styles.maxLevelBadge}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              <Text style={styles.maxLevelText}>{t('Max Level')}</Text>
            </View>
          )}
        </View>
        
        {/* Revenue Disclaimer */}
        <Text style={styles.revenueDisclaimer}>
          {t('Total earnings of your partners')}
        </Text>
        
        {/* Rates */}
        <View style={styles.ratesSection}>
          <View style={styles.rateItem}>
            <Text style={styles.rateLabel}>{t('Current Rate')}:</Text>
            <Text style={styles.rateValue}>{effective_rate}%</Text>
          </View>
          {progress.next_level_rate && (
            <View style={styles.rateItem}>
              <Ionicons name="arrow-forward" size={16} color="#94A3B8" />
              <Text style={styles.nextRateLabel}>{t('Next')}:</Text>
              <Text style={styles.nextRateValue}>
                {progress.next_level_rate + (activity.bonus_active ? 5 : 0)}%
              </Text>
            </View>
          )}
        </View>
        
        {/* Activity Bonus */}
        <View style={[
          styles.activitySection,
          activity.bonus_active && styles.activitySectionActive
        ]}>
          <View style={styles.activityLeft}>
            <Ionicons 
              name={activity.bonus_active ? "checkmark-circle" : "alert-circle"} 
              size={18} 
              color={activity.bonus_active ? "#10B981" : "#94A3B8"} 
            />
            <Text style={[
              styles.activityText,
              activity.bonus_active && styles.activityTextActive
            ]}>
              {t('Active Partners')}: {activity.active}/{activity.total} ({activity.rate}%)
            </Text>
          </View>
          {activity.bonus_active && (
            <View style={styles.bonusBadge}>
              <Text style={styles.bonusText}>+{activity_bonus}%</Text>
            </View>
          )}
        </View>
          </View>
        </LinearGradient>
      </View>

      {/* Info Modal */}
      <Modal
        visible={showInfoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowInfoModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Header */}
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED']}
                style={styles.modalHeader}>
                <Ionicons name="trophy" size={32} color="#FFFFFF" />
                <Text style={styles.modalTitle}>{t('Manager Levels')}</Text>
                <Text style={styles.modalSubtitle}>{t('Progressive reward system')}</Text>
              </LinearGradient>

              {/* Level Cards */}
              <View style={styles.modalContent}>
                {/* Level 1 */}
                <View style={styles.levelCard}>
                  <View style={styles.levelCardHeader}>
                    <LinearGradient
                      colors={['#3B82F6', '#2563EB']}
                      style={styles.levelCardIcon}>
                      <Ionicons name="star" size={24} color="#FFFFFF" />
                    </LinearGradient>
                    <View style={styles.levelCardHeaderText}>
                      <Text style={styles.levelCardTitle}>{t('Level 1')}</Text>
                      <Text style={styles.levelCardSubtitle}>{t('Starter')}</Text>
                    </View>
                  </View>
                  <View style={styles.levelCardBody}>
                    <View style={styles.infoRow}>
                      <Ionicons name="trending-up" size={16} color="#3B82F6" />
                      <Text style={styles.infoRowText}>
                        {t('Revenue')}: 0 - 39,999 AED
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="cash" size={16} color="#10B981" />
                      <Text style={styles.infoRowText}>
                        {t('Base Rate')}: 10%
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="gift" size={16} color="#F59E0B" />
                      <Text style={styles.infoRowText}>
                        {t('With Bonus')}: 15%
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Level 2 */}
                <View style={styles.levelCard}>
                  <View style={styles.levelCardHeader}>
                    <LinearGradient
                      colors={['#8B5CF6', '#7C3AED']}
                      style={styles.levelCardIcon}>
                      <Ionicons name="star-half" size={24} color="#FFFFFF" />
                    </LinearGradient>
                    <View style={styles.levelCardHeaderText}>
                      <Text style={styles.levelCardTitle}>{t('Level 2')}</Text>
                      <Text style={styles.levelCardSubtitle}>{t('Professional')}</Text>
                    </View>
                  </View>
                  <View style={styles.levelCardBody}>
                    <View style={styles.infoRow}>
                      <Ionicons name="trending-up" size={16} color="#8B5CF6" />
                      <Text style={styles.infoRowText}>
                        {t('Revenue')}: 40,000 - 119,999 AED
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="cash" size={16} color="#10B981" />
                      <Text style={styles.infoRowText}>
                        {t('Base Rate')}: 15%
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="gift" size={16} color="#F59E0B" />
                      <Text style={styles.infoRowText}>
                        {t('With Bonus')}: 20%
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Level 3 */}
                <View style={styles.levelCard}>
                  <View style={styles.levelCardHeader}>
                    <LinearGradient
                      colors={['#F59E0B', '#D97706']}
                      style={styles.levelCardIcon}>
                      <Ionicons name="trophy" size={24} color="#FFFFFF" />
                    </LinearGradient>
                    <View style={styles.levelCardHeaderText}>
                      <Text style={styles.levelCardTitle}>{t('Level 3')}</Text>
                      <Text style={styles.levelCardSubtitle}>{t('Elite')}</Text>
                    </View>
                  </View>
                  <View style={styles.levelCardBody}>
                    <View style={styles.infoRow}>
                      <Ionicons name="trending-up" size={16} color="#F59E0B" />
                      <Text style={styles.infoRowText}>
                        {t('Revenue')}: 120,000+ AED
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="cash" size={16} color="#10B981" />
                      <Text style={styles.infoRowText}>
                        {t('Base Rate')}: 20%
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="gift" size={16} color="#F59E0B" />
                      <Text style={styles.infoRowText}>
                        {t('With Bonus')}: 25%
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Activity Bonus Info */}
                <View style={styles.bonusInfoCard}>
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.bonusInfoHeader}>
                    <Ionicons name="flash" size={20} color="#FFFFFF" />
                    <Text style={styles.bonusInfoTitle}>{t('Activity Bonus')}</Text>
                  </LinearGradient>
                  <View style={styles.bonusInfoBody}>
                    <Text style={styles.bonusInfoText}>
                      {t('Get +5% bonus when ≥70% of your partners are active this month')}
                    </Text>
                    <View style={styles.bonusInfoExample}>
                      <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                      <Text style={styles.bonusInfoExampleText}>
                        {t('Example')}: 8/10 {t('active')} (80%) = +5%
                      </Text>
                    </View>
                  </View>
                </View>

                {/* How Revenue is Calculated */}
                <View style={styles.calculationCard}>
                  <View style={styles.calculationHeader}>
                    <Ionicons name="calculator" size={20} color="#3B82F6" />
                    <Text style={styles.calculationTitle}>{t('How Revenue is Calculated')}</Text>
                  </View>
                  <View style={styles.calculationBody}>
                    <View style={styles.calculationStep}>
                      <View style={styles.calculationStepNumber}>
                        <Text style={styles.calculationStepNumberText}>1</Text>
                      </View>
                      <Text style={styles.calculationStepText}>
                        {t('Your partners earn from their referrals')}
                      </Text>
                    </View>
                    <View style={styles.calculationStep}>
                      <View style={styles.calculationStepNumber}>
                        <Text style={styles.calculationStepNumberText}>2</Text>
                      </View>
                      <Text style={styles.calculationStepText}>
                        {t('Their total earnings = your revenue')}
                      </Text>
                    </View>
                    <View style={styles.calculationStep}>
                      <View style={styles.calculationStepNumber}>
                        <Text style={styles.calculationStepNumberText}>3</Text>
                      </View>
                      <Text style={styles.calculationStepText}>
                        {t('You earn % from their earnings')}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Close Button */}
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowInfoModal(false)}
                activeOpacity={0.7}>
                <LinearGradient
                  colors={['#3B82F6', '#2563EB']}
                  style={styles.modalCloseButtonGradient}>
                  <Text style={styles.modalCloseButtonText}>{t('Got it!')}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  containerWrapper: {
    marginHorizontal: 0,
    marginTop: 0,
    marginBottom: 24,
  },
  containerBorder: {
    borderRadius: 24,
    padding: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  levelIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  levelText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1E293B',
    lineHeight: 26,
    letterSpacing: 0.3,
  },
  infoButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressBarContainer: {
    flex: 1,
    height: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressPercent: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 22,
  },
  progressNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  revenueDisclaimer: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginBottom: 16,
    lineHeight: 16,
  },
  progressCurrent: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
    lineHeight: 24,
  },
  progressSeparator: {
    fontSize: 16,
    fontWeight: '400',
    color: '#64748B',
    marginHorizontal: 4,
    lineHeight: 22,
  },
  progressTarget: {
    fontSize: 17,
    fontWeight: '700',
    color: '#94A3B8',
    lineHeight: 24,
  },
  maxLevelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  maxLevelText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 4,
    lineHeight: 16,
  },
  ratesSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  rateItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rateLabel: {
    fontSize: 14,
    fontWeight: '400',
    color: '#94A3B8',
    marginRight: 8,
    lineHeight: 20,
  },
  rateValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
    lineHeight: 28,
  },
  nextRateLabel: {
    fontSize: 14,
    fontWeight: '400',
    color: '#94A3B8',
    marginLeft: 8,
    marginRight: 4,
    lineHeight: 20,
  },
  nextRateValue: {
    fontSize: 17,
    fontWeight: '800',
    color: '#10B981',
    lineHeight: 24,
  },
  activitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  activitySectionActive: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  activityText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginLeft: 8,
    lineHeight: 18,
  },
  activityTextActive: {
    color: '#166534',
    fontWeight: '600',
  },
  bonusBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  bonusText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  modalHeader: {
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 12,
    lineHeight: 32,
  },
  modalSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
    lineHeight: 20,
  },
  modalContent: {
    padding: 20,
  },
  levelCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  levelCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  levelCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  levelCardHeaderText: {
    flex: 1,
  },
  levelCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 24,
  },
  levelCardSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 18,
  },
  levelCardBody: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoRowText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
    marginLeft: 8,
    lineHeight: 20,
  },
  bonusInfoCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  bonusInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  bonusInfoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 8,
    lineHeight: 22,
  },
  bonusInfoBody: {
    backgroundColor: '#F0FDF4',
    padding: 16,
  },
  bonusInfoText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#166534',
    lineHeight: 20,
    marginBottom: 12,
  },
  bonusInfoExample: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    padding: 10,
    borderRadius: 8,
  },
  bonusInfoExampleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
    marginLeft: 6,
    lineHeight: 18,
  },
  calculationCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  calculationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  calculationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E40AF',
    marginLeft: 8,
    lineHeight: 22,
  },
  calculationBody: {
    gap: 12,
  },
  calculationStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calculationStepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  calculationStepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  calculationStepText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#1E40AF',
    lineHeight: 20,
  },
  modalCloseButton: {
    margin: 20,
    marginTop: 0,
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalCloseButtonGradient: {
    padding: 16,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 22,
  },
});

export default ManagerLevelBadge;

