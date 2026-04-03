import React, {useState, useEffect} from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Text from '../components/Text';
import HeaderBack from '../headers/HeaderBack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {useSelector} from 'react-redux';
import {useReferrals} from '../hooks/useReferrals';
import styles from '../styles';
import {LoadingComponent} from './Loading';
import {
  PremiumCard,
  CardTitle,
  CardContent,
  ActionButton,
  EmptyState,
  InfoBadge,
} from '../components/premium';

const UseBonusModal = ({
  visible,
  onClose,
  bonusBalance,
  formatCurrency,
  onUse,
}) => {
  const {t} = useTranslation();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUse = async () => {
    const numAmount = parseFloat(amount);

    if (!numAmount || numAmount <= 0) {
      Alert.alert(t('Error'), t('Please enter a valid amount'));
      return;
    }

    if (numAmount > bonusBalance) {
      Alert.alert(t('Error'), t('Amount exceeds available balance'));
      return;
    }

    setLoading(true);
    try {
      const result = await onUse(numAmount);
      if (result) {
        setAmount('');
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 16,
            padding: 24,
            margin: 20,
            minWidth: 300,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 4},
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: '#111827',
              textAlign: 'center',
              marginBottom: 8,
            }}>
            {t('Use Bonus Balance')}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: '#6B7280',
              textAlign: 'center',
              marginBottom: 20,
            }}>
            {t('Available')}: {formatCurrency(bonusBalance)}
          </Text>

          <TextInput
            style={{
              borderWidth: 1,
              borderColor: '#D1D5DB',
              borderRadius: 12,
              padding: 14,
              fontSize: 16,
              marginBottom: 20,
              textAlign: 'center',
              color: '#111827',
              backgroundColor: '#F9FAFB',
            }}
            placeholder={t('Amount to use')}
            placeholderTextColor="#9CA3AF"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            editable={!loading}
          />

          <View style={{flexDirection: 'row', gap: 12}}>
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: '#F3F4F6',
                borderRadius: 12,
                padding: 14,
                alignItems: 'center',
              }}
              onPress={onClose}
              disabled={loading}
              activeOpacity={0.7}>
              <Text
                style={{
                  color: '#4B5563',
                  fontWeight: '600',
                  fontSize: 15,
                }}>
                {t('Cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: loading ? '#93C5FD' : '#3B82F6',
                borderRadius: 12,
                padding: 14,
                alignItems: 'center',
              }}
              onPress={handleUse}
              disabled={loading}
              activeOpacity={0.8}>
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text
                  style={{
                    color: 'white',
                    fontWeight: '600',
                    fontSize: 15,
                  }}>
                  {t('Use')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function Referrals({navigation}) {
  console.log('🎯 Referrals screen rendered');
  const {t} = useTranslation();
  const userData = useSelector(state => state.auth.userData);

  const {
    stats,
    referrals,
    loading,
    refreshing,
    fetchReferralStats,
    fetchReferrals,
    copyReferralCode,
    shareReferralCode,
    useBonusBalance,
    formatCurrency,
    refresh,
  } = useReferrals();

  const [showUseBonusModal, setShowUseBonusModal] = useState(false);

  // Загружаем данные при фокусе экрана
  useFocusEffect(
    React.useCallback(() => {
      fetchReferralStats();
      fetchReferrals();
    }, [fetchReferralStats, fetchReferrals]),
  );

  const handleShareCode = async () => {
    if (stats?.referral_code) {
      const shareText = `Join Buildlify and use my referral code ${stats.referral_code} during registration! Get access to the best executors 🎯`;
      await shareReferralCode(stats.referral_code, shareText);
    }
  };

  const handleUseBonusBalance = async amount => {
    const result = await useBonusBalance(amount, 'manual_use');
    return result !== null;
  };

  if (loading && !stats) {
    return (
      <View
        style={[
          styles.container,
          {justifyContent: 'center', alignItems: 'center'},
        ]}>
        <HeaderBack navigation={navigation} title={t('Referral Program')} />
        <LoadingComponent text={t('Loading...')} />
        <Text style={{marginTop: 16}}>{t('Loading referral data')}...</Text>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <HeaderBack
        navigation={navigation}
        title={t('Referral Program')}
        action={() => navigation.goBack()}
      />

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{padding: 16, paddingBottom: 50, gap: 12}}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
        showsVerticalScrollIndicator={false}>
        {/* Промокод - Premium */}
        <PremiumCard>
          <CardTitle title={t('My Referral Code')} />
          <CardContent>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#EFF6FF',
                borderRadius: 12,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#BFDBFE',
              }}>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: '700',
                  color: '#1E40AF',
                  letterSpacing: 2,
                  lineHeight: 32,
                }}>
                {stats?.referral_code || 'LOADING...'}
              </Text>
              <TouchableOpacity
                onPress={() => copyReferralCode(stats?.referral_code || '')}
                style={{
                  padding: 8,
                  backgroundColor: '#DBEAFE',
                  borderRadius: 8,
                }}>
                <Ionicons name="copy" size={20} color="#1E40AF" />
              </TouchableOpacity>
            </View>

            <ActionButton
              label={t('Share')}
              onPress={handleShareCode}
              icon="share-social"
              variant="primary"
            />
          </CardContent>
        </PremiumCard>

        {/* Статистика - Premium */}
        <PremiumCard>
          <CardTitle title={t('Statistics')} />
          <CardContent>
            {/* Статистика в виде карточек */}
            <View style={{gap: 12}}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F3F4F6',
                }}>
                <Text style={{fontSize: 14, color: '#6B7280'}}>
                  {t('Total Invited')}:
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: '#111827',
                    lineHeight: 20,
                  }}>
                  {stats?.total_referrals || 0} {t('people')}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F3F4F6',
                }}>
                <Text style={{fontSize: 14, color: '#6B7280'}}>
                  {t('Active Referrals')}:
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: '#111827',
                    lineHeight: 20,
                  }}>
                  {stats?.active_referrals || 0} {t('people')}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                }}>
                <Text style={{fontSize: 14, color: '#6B7280'}}>
                  {t('Total Earnings')}:
                </Text>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: '#10B981',
                    lineHeight: 22,
                  }}>
                  {formatCurrency(stats?.total_earnings_aed || 0)}
                </Text>
              </View>
            </View>

            {/* Инфо о кешбэке */}
            <View
              style={{
                marginTop: 16,
                padding: 12,
                backgroundColor: '#EFF6FF',
                borderRadius: 8,
                borderWidth: 1,
                borderColor: '#BFDBFE',
              }}>
              <Text
                style={{
                  fontSize: 14,
                  color: '#1E40AF',
                  textAlign: 'center',
                  fontWeight: '500',
                }}>
                {t('You earn')} {stats?.cashback_percentage || 10}%{' '}
                {t('from referral top-ups')}
              </Text>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Бонусный баланс - Premium */}
        <PremiumCard>
          <CardContent style={{alignItems: 'center', paddingVertical: 24}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 12,
              }}>
              <Ionicons name="gift" size={28} color="#F59E0B" />
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '600',
                  color: '#111827',
                  marginLeft: 8,
                }}>
                {t('Bonus Balance')}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 40,
                fontWeight: '700',
                color: '#10B981',
                marginVertical: 8,
                lineHeight: 48,
              }}>
              {formatCurrency(stats?.referral_balance_aed || 0)}
            </Text>

            {(stats?.referral_balance_aed || 0) > 0 && (
              <ActionButton
                label={t('Use for Payment')}
                onPress={() => setShowUseBonusModal(true)}
                icon="wallet"
                variant="primary"
                style={{marginTop: 16, minWidth: 200}}
              />
            )}
          </CardContent>
        </PremiumCard>

        {/* Список рефералов или заглушка - Premium */}
        {!referrals || referrals.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={t('No referrals yet')}
            message={t('Share your referral code to invite executors')}
          />
        ) : (
          <PremiumCard>
            <CardTitle title={t('My Referrals')} />
            <CardContent style={{padding: 0}}>
              {referrals.map((referral, index) => (
                <View
                  key={referral.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 16,
                    paddingHorizontal: 16,
                    borderBottomWidth:
                      index < referrals.length - 1 ? 1 : 0,
                    borderBottomColor: '#F3F4F6',
                  }}>
                  <View style={{marginRight: 12}}>
                    <Ionicons
                      name={
                        referral.status === 'active'
                          ? 'checkmark-circle'
                          : 'time'
                      }
                      size={24}
                      color={
                        referral.status === 'active' ? '#10B981' : '#F59E0B'
                      }
                    />
                  </View>

                  <View style={{flex: 1}}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: 4,
                      }}>
                      {referral.referred_user.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: '#10B981',
                        fontWeight: '500',
                        marginBottom: 2,
                        lineHeight: 20,
                      }}>
                      {t('Earned')}: {formatCurrency(referral.total_earned_aed)}
                    </Text>
                    <Text style={{fontSize: 12, color: '#9CA3AF'}}>
                      {t('Registered')}:{' '}
                      {new Date(referral.registered_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))}
            </CardContent>
          </PremiumCard>
        )}
      </ScrollView>

      <UseBonusModal
        visible={showUseBonusModal}
        onClose={() => setShowUseBonusModal(false)}
        bonusBalance={stats?.referral_balance_aed || 0}
        formatCurrency={formatCurrency}
        onUse={handleUseBonusBalance}
      />
    </View>
  );
}

