import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from './Text';
import {PremiumCard, Avatar, SectionDivider} from './premium';
import {getAvatarUrl} from '../config';

const UnifiedInfoCard = ({
  userProfile,
  wallet,
  tariff,
  currentSubscription,
  days_until_expiration,
  remaining_orders,
  remaining_contacts,
  onProfilePress = () => {},
  onWalletPress = () => {},
  onSubscriptionPress = () => {},
  style = {},
  userType = 0, // 0 - исполнитель, 1 - заказчик
}) => {
  const {t} = useTranslation();

  // Отладка для Free тарифа
  console.log('🔍 UnifiedInfoCard props:', {
    tariff,
    currentSubscription,
    days_until_expiration,
    userType,
  });

  const getVerificationStatus = () => {
    switch (userProfile?.verification_status) {
      case 1: // Approved
        return {
          text: t('Verified'),
          color: '#10B981',
          icon: 'checkmark-circle',
        };
      case 0: // Pending
        return {
          text: t('Pending verification'),
          color: '#F59E0B',
          icon: 'time',
        };
      case 2: // Rejected
        return {
          text: t('Not verified'),
          color: '#EF4444',
          icon: 'close-circle',
        };
      case 3: // NotRequired
        return {
          text: t('Not verified'),
          color: '#9CA3AF',
          icon: 'help-circle',
        };
      default:
        return {
          text: t('Not verified'),
          color: '#9CA3AF',
          icon: 'help-circle',
        };
    }
  };

  const formatBalance = cents => {
    const value = (cents || 0) / 100;
    return value.toFixed(2);
  };

  const verificationStatus = getVerificationStatus();

  return (
    <PremiumCard style={style}>
      <View style={{padding: 16}}>
        {/* Profile Section */}
        <TouchableOpacity onPress={onProfilePress} activeOpacity={0.8}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingBottom: 4,
            }}>
          <Avatar
            source={
              userProfile?.avatar
                ? {uri: getAvatarUrl(userProfile.avatar)}
                : null
            }
            size={48}
            name={userProfile?.name}
            style={{marginRight: 12}}
          />

          <View style={{flex: 1}}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#111827',
                marginBottom: 4,
                lineHeight: 20,
              }}>
              {userProfile?.name || t('User')}
            </Text>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons
                name={verificationStatus.icon}
                size={14}
                color={verificationStatus.color}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '400',
                  marginLeft: 4,
                  color: verificationStatus.color,
                  lineHeight: 16,
                }}>
                {verificationStatus.text}
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </View>
      </TouchableOpacity>

      <SectionDivider marginVertical={12} />

      {/* Balance Section */}
      <TouchableOpacity onPress={onWalletPress} activeOpacity={0.8}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 4,
          }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#EFF6FF',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
            <Ionicons name="wallet" size={18} color="#3B82F6" />
          </View>

          <View style={{flex: 1}}>
            <Text
              style={{
                fontSize: 13,
                color: '#6B7280',
                marginBottom: 2,
                lineHeight: 16,
              }}>
              {t('Balance')}
            </Text>
            <Text
              style={{
                fontSize: 15,
                fontWeight: '600',
                color: '#111827',
                lineHeight: 20,
              }}>
              {formatBalance(wallet?.balance)}{' '}
              {wallet?.currency?.toUpperCase?.() || 'AED'}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </View>
      </TouchableOpacity>

      {/* Subscription Section - только для исполнителей */}
      {userType === 0 && (
        <>
          <SectionDivider marginVertical={12} />

          <TouchableOpacity onPress={onSubscriptionPress} activeOpacity={0.8}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 4,
              }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#EFF6FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                <Ionicons name="card" size={18} color="#3B82F6" />
              </View>

              <View style={{flex: 1}}>
                <Text
                  style={{
                    fontSize: 13,
                    color: '#6B7280',
                    marginBottom: 2,
                    lineHeight: 16,
                  }}>
                  {String(tariff?.name || t('No active tariff'))}
                </Text>
                {tariff ? (
                  <View>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '600',
                        color: '#111827',
                        lineHeight: 20,
                      }}>
                      {String(tariff.price || 0)} AED /{' '}
                      {String(tariff.duration_days || 30)} {String(t('days'))}
                    </Text>
                    {days_until_expiration !== null &&
                      days_until_expiration !== undefined && (
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '500',
                            marginTop: 2,
                            lineHeight: 16,
                            color:
                              days_until_expiration <= 0
                                ? '#EF4444'
                                : days_until_expiration <= 3
                                ? '#F59E0B'
                                : '#10B981',
                          }}>
                          {String(
                            days_until_expiration > 0
                              ? `${days_until_expiration} ${t('days left')}`
                              : days_until_expiration === 0
                              ? t('Expires today')
                              : t('Expired'),
                          )}
                        </Text>
                      )}
                    {tariff &&
                      tariff.max_orders !== undefined &&
                      tariff.max_orders !== null && (
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '400',
                            marginTop: 2,
                            color: '#6B7280',
                            lineHeight: 16,
                          }}>
                          {String(t('Orders limit'))}:{' '}
                          {remaining_orders !== undefined
                            ? `${remaining_orders}/${tariff.max_orders}`
                            : String(tariff.max_orders)}
                        </Text>
                      )}
                    {days_until_expiration === null &&
                      tariff?.name === 'Free' && (
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '500',
                            marginTop: 2,
                            color: '#3B82F6',
                            lineHeight: 16,
                          }}>
                          {String(t('Unlimited'))}
                        </Text>
                      )}
                  </View>
                ) : (
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '400',
                      color: '#111827',
                      lineHeight: 20,
                    }}>
                    {String(t('Subscribe to get more features'))}
                  </Text>
                )}
              </View>

              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </View>
          </TouchableOpacity>
        </>
      )}
      </View>
    </PremiumCard>
  );
};

export default UnifiedInfoCard;
