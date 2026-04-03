import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Easing,
  Image,
  Dimensions,
} from 'react-native';
import {useSelector} from 'react-redux';
import {useFocusEffect} from '@react-navigation/native';
import styles from '../styles';
import Text from '../components/Text';
import {useTranslation} from 'react-i18next';
import MyOrderCardPremium from '../components/MyOrderCard_Premium';
import VerificationWarning from '../components/VerificationWarning';
import StandardButton from '../components/StandardButton';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import useMyOrders from '../hooks/useMyOrders';
import useVerification from '../hooks/useVerification';
import {LoadingComponent} from './Loading';
import LinearGradient from 'react-native-linear-gradient';

// Импорт нового логотипа Buildify
const logo = require('../images/buildifylogo.png');

// Premium Header Component with Logo
const PremiumHeader = ({
  userProfile,
  notificationsCount,
  onNotificationsPress,
  onArchivePress,
  t,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (notificationsCount > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [notificationsCount]);

  return (
    <View style={localStyles.headerContainer}>
      <View style={localStyles.headerContent}>
        {/* Logo */}
        <View style={localStyles.logoContainer}>
          <Image source={logo} style={localStyles.logo} resizeMode="contain" />
        </View>

        {/* Action Buttons */}
        <View style={localStyles.headerButtons}>
          <TouchableOpacity
            style={localStyles.iconButton}
            onPress={onArchivePress}>
            <Ionicons
              name="archive-outline"
              size={20}
              color={styles.colors.actionGray}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              localStyles.iconButton,
              notificationsCount > 0 && localStyles.iconButtonActive,
            ]}
            onPress={onNotificationsPress}>
            <Ionicons
              name="notifications-outline"
              size={20}
              color={
                notificationsCount > 0
                  ? styles.colors.primary
                  : styles.colors.actionGray
              }
            />
            {notificationsCount > 0 && (
              <Animated.View
                style={[
                  localStyles.notificationBadge,
                  {transform: [{scale: pulseAnim}]},
                ]}>
                <Text style={localStyles.notificationBadgeText}>
                  {notificationsCount}
                </Text>
              </Animated.View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

// Centered Section Title Component with Active Orders Badge
const SectionTitle = ({t, activeOrdersCount = 0}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[localStyles.sectionTitleContainer, {opacity: fadeAnim}]}>
      <View style={localStyles.titleRow}>
        <Text 
          style={localStyles.sectionTitle}
          numberOfLines={1}
          adjustsFontSizeToFit={true}
          minimumFontScale={0.8}>
          {t('My Orders')}
        </Text>
        {activeOrdersCount > 0 && (
          <View style={localStyles.activeOrdersBadge}>
            <Text style={localStyles.activeOrdersBadgeText}>
              {activeOrdersCount}
            </Text>
          </View>
        )}
      </View>
      <Text 
        style={localStyles.sectionSubtitle}
        numberOfLines={1}
        adjustsFontSizeToFit={true}
        minimumFontScale={0.85}>
        {t('Manage your projects')}
      </Text>
    </Animated.View>
  );
};

// Compact UTP Section
const ValuePropositionSection = ({t}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[localStyles.utpSection, {transform: [{scale: scaleAnim}]}]}>
      <LinearGradient
        colors={['#EFF6FF', '#FFFFFF']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={localStyles.utpContainer}>
        <View style={localStyles.utpContent}>
          {/* Инфографика */}
          <View style={localStyles.utpIconContainer}>
            <LinearGradient
              colors={[styles.colors.primary, '#2563EB']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={localStyles.utpIconCircle}>
              <Ionicons name="search" size={20} color="#FFFFFF" />
              <View style={localStyles.checkmarkBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#10B981" />
              </View>
            </LinearGradient>
          </View>

          {/* Текст */}
          <Text style={localStyles.utpText}>
            {t('Fast search for verified performers')}
          </Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

// Premium Empty State
const PremiumEmptyState = ({t, onCreateOrder, userType}) => {
  const bounceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -10,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  return (
    <View style={localStyles.emptyContainer}>
      <Animated.View
        style={[
          localStyles.emptyIconContainer,
          {transform: [{translateY: bounceAnim}]},
        ]}>
        <LinearGradient
          colors={['#EFF6FF', '#DBEAFE']}
          style={localStyles.emptyIconCircle}>
          <Ionicons
            name="folder-open-outline"
            size={64}
            color={styles.colors.primary}
          />
        </LinearGradient>
      </Animated.View>

      <Text style={localStyles.emptyTitle}>
        {userType === '1'
          ? t('No orders yet')
          : t('No active orders')}
      </Text>
      <Text style={localStyles.emptySubtitle}>
        {userType === '1'
          ? t('Start by creating your first order')
          : t('Accepted orders will appear here')}
      </Text>

      {userType === '1' && (
        <View style={localStyles.emptyActions}>
          <TouchableOpacity
            style={localStyles.createOrderButton}
            onPress={onCreateOrder}
            activeOpacity={0.9}>
            <LinearGradient
              colors={[styles.colors.primary, '#2563EB']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={localStyles.createOrderGradient}>
              <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
              <Text style={localStyles.createOrderText}>
                {t('Create Order')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={localStyles.emptyHints}>
            <View style={localStyles.hintRow}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={styles.colors.primary}
              />
              <Text style={localStyles.hintText}>
                {t('Describe your project in detail')}
              </Text>
            </View>
            <View style={localStyles.hintRow}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={styles.colors.primary}
              />
              <Text style={localStyles.hintText}>
                {t('Get multiple offers from professionals')}
              </Text>
            </View>
            <View style={localStyles.hintRow}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={styles.colors.primary}
              />
              <Text style={localStyles.hintText}>
                {t('Choose the best performer')}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

// Compact Quick Action Hint
const QuickActionHint = ({t}) => {
  return (
    <View style={localStyles.quickActionContainer}>
      <View style={localStyles.quickActionContent}>
        <Ionicons name="bulb-outline" size={16} color="#F59E0B" />
        <Text style={localStyles.quickActionText}>
          {t('Add photos to get better offers')}
        </Text>
      </View>
    </View>
  );
};

const OrdersList = ({navigation}) => {
  const {t} = useTranslation();
  const auth = useSelector(state => state.auth);
  const notifications = useSelector(state => state.notifications);
  const user_type = auth?.userData?.type || 0;
  const userProfile = auth?.userData;
  const notificationsCount = notifications?.unread_count || 0;
  const [showUTP, setShowUTP] = useState(true);

  const {
    orders,
    loading,
    error,
    fetchData,
    retryFetch,
    navigateToOrder,
  } = useMyOrders();

  const handleNotificationsPress = () => {
    navigation.navigate('Notifications');
  };

  const handleArchivePress = () => {
    navigation.navigate('ArchivedOrders');
  };

  const handleCreateOrder = () => {
    navigation.navigate('CreateOrder');
  };

  const {needsVerification, canRespondToOrders, getVerificationMessage} =
    useVerification();

  useFocusEffect(
    useCallback(() => {
      if (!auth.logged) {
        return;
      }
      fetchData();
    }, [auth.logged, fetchData]),
  );

  const handleRefresh = useCallback(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return <LoadingComponent text={t('Loading...')} />;
  }

  return (
    <View style={localStyles.container}>
      <PremiumHeader
        userProfile={userProfile}
        notificationsCount={notificationsCount}
        onNotificationsPress={handleNotificationsPress}
        onArchivePress={handleArchivePress}
        t={t}
      />

      <ScrollView
        style={localStyles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={handleRefresh} />
        }>
        {/* Verification warning */}
        {user_type === '0' && needsVerification && (
          <VerificationWarning
            title={getVerificationMessage()?.title}
            message={getVerificationMessage()?.message}
            type={getVerificationMessage()?.type}
            actionText={t('Go to profile')}
            onActionPress={() => navigation.navigate('PersonalData')}
            style={localStyles.verificationWarning}
          />
        )}

        {/* UTP Section - показываем только если есть заказы */}
        {showUTP && orders.length > 0 && (
          <ValuePropositionSection t={t} />
        )}

        {/* Section Title - под УТП */}
        {orders.length > 0 && <SectionTitle t={t} activeOrdersCount={orders.length} />}

        {/* Error state */}
        {error ? (
          <View style={localStyles.errorContainer}>
            <Ionicons name="alert-circle" size={48} color="#EF4444" />
            <Text style={localStyles.errorText}>{error}</Text>
            <TouchableOpacity
              style={localStyles.retryButton}
              onPress={retryFetch}>
              <Text style={localStyles.retryText}>{t('Retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : orders.length === 0 ? (
          <PremiumEmptyState
            t={t}
            onCreateOrder={handleCreateOrder}
            userType={user_type}
          />
        ) : (
          <View style={localStyles.ordersContainer}>
            {/* Create order button for customers */}
            {user_type === '1' && (
              <TouchableOpacity
                style={localStyles.floatingCreateButton}
                onPress={handleCreateOrder}
                activeOpacity={0.9}>
                <LinearGradient
                  colors={[styles.colors.primary, '#2563EB']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={localStyles.floatingButtonGradient}>
                  <Ionicons name="add" size={24} color="#FFFFFF" />
                  <Text style={localStyles.floatingButtonText}>
                    {t('New Order')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            {/* Quick action hint */}
            {user_type === '1' && <QuickActionHint t={t} />}

            {/* Orders list */}
            <View style={localStyles.ordersList}>
              {orders.map((order, index) => (
                <MyOrderCardPremium
                  key={order.id}
                  order={order}
                  index={index}
                  onPress={() => navigateToOrder(order.id)}
                />
              ))}
            </View>
          </View>
        )}

        {/* Bottom padding */}
        <View style={{height: 100}} />
      </ScrollView>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFBFC',
  },
  // Header styles
  headerContainer: {
    backgroundColor: '#FFFFFF',
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoContainer: {
    flex: 1,
    paddingRight: 16,
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 60,
    alignSelf: 'flex-start',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  iconButtonActive: {
    backgroundColor: '#EFF6FF',
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  // Section Title (centered under UTP)
  sectionTitleContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 20,
    paddingHorizontal: 40,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 0,
    textAlign: 'center',
  },
  activeOrdersBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: styles.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  activeOrdersBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
    maxWidth: '100%',
  },
  // Compact UTP Section
  utpSection: {
    marginBottom: 0,
  },
  utpContainer: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.1)',
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  utpContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  utpIconContainer: {
    position: 'relative',
  },
  utpIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  checkmarkBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  utpText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 20,
  },
  // Empty state
  emptyContainer: {
    minHeight: Dimensions.get('window').height - 200, // Минимальная высота для центрирования
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 20,
  },
  emptyIconContainer: {
    marginBottom: 40, // ✅ Увеличено расстояние между иконкой и заголовком
  },
  emptyIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    paddingTop: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  emptyActions: {
    width: '100%',
    gap: 24,
  },
  createOrderButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  createOrderGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 32,
  },
  createOrderText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  emptyHints: {
    gap: 12,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
  },
  hintText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 20,
  },
  // Compact quick action hint
  quickActionContainer: {
    marginBottom: 12,
  },
  quickActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  quickActionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#92400E',
    lineHeight: 18,
  },
  // Orders container
  ordersContainer: {
    paddingBottom: 20,
  },
  floatingCreateButton: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  floatingButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  floatingButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  ordersList: {
    gap: 0,
  },
  // Error state
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#EF4444',
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: styles.colors.primary,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  verificationWarning: {
    marginBottom: 16,
  },
});

export default OrdersList;

