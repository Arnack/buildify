import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Linking,
  TouchableOpacity,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {SafeAreaView} from 'react-native-safe-area-context';
import subscriptionsService from '../services/subscriptionsService';
import walletService from '../services/walletService';
import Text from '../components/Text';
import styles from '../styles';
import HeaderBack from '../headers/HeaderBack';
import PaymentMethodModal from '../components/PaymentMethodModal';

// Components
import SubscriptionInfoBlock from './Subscription/components/SubscriptionInfoBlock';
import CurrentPlanCard from './Subscription/components/CurrentPlanCard';
import WarningBanner from './Subscription/components/WarningBanner';
import PricingCard from './Subscription/components/PricingCard';

/**
 * Subscription - Главный экран управления подписками
 * 
 * Features:
 * - Отображение текущего плана с новой логикой (Leads + Response Slots)
 * - Список доступных тарифов
 * - Warning banners для критических состояний
 * - Pull-to-refresh
 * - Error handling
 * - Payment integration
 */
const Subscription = ({navigation}) => {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  
  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedTariff, setSelectedTariff] = useState(null);

  // Redux state
  const subscription = useSelector(state => state.subscriptions);
  const {
    tariff,
    is_active,
    available_leads,
    available_response_slots,
    available: availableTariffs,
  } = subscription;

  // Загрузка данных при монтировании
  useEffect(() => {
    loadData();
  }, []);

  // Загрузка данных о подписке и тарифах
  const loadData = async () => {
    try {
      setError(null);
      await Promise.all([
        subscriptionsService.getCurrentSubscription(),
        subscriptionsService.getAvailableSubscriptions(),
      ]);
    } catch (err) {
      console.error('Error loading subscription data:', err);
      setError(err.message || 'Failed to load subscription data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Pull-to-refresh
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, []);

  // Обработка выбора тарифа - открывает модальное окно выбора способа оплаты
  const handleSelectTariff = async selectedTariffData => {
    try {
      // Бесплатный тариф
      if (selectedTariffData.price === 0) {
        Alert.alert(
          'Free Plan',
          'You are already on the free plan. Would you like to upgrade to a paid plan?',
          [
            {text: 'Cancel', style: 'cancel'},
            {text: 'OK'},
          ]
        );
        return;
      }

      // Сохраняем выбранный тариф и открываем модальное окно
      setSelectedTariff(selectedTariffData);
      setShowPaymentModal(true);
    } catch (err) {
      console.error('Error selecting tariff:', err);
      Alert.alert(
        'Error',
        'Failed to select tariff. Please try again.',
        [{text: 'OK'}]
      );
    }
  };

  // Обработка выбора способа оплаты
  const handlePaymentMethodSelected = async (paymentMethod) => {
    try {
      setProcessingPayment(true);

      if (paymentMethod === 'wallet') {
        // Оплата с баланса кошелька
        const result = await subscriptionsService.payWithWallet(selectedTariff.id);
        
        if (result.success) {
          Alert.alert('Success', 'Subscription activated successfully!');
          await loadData(); // Обновляем данные
        } else {
          throw new Error(result.message || 'Payment failed');
        }
      } else if (paymentMethod === 'card') {
        // Оплата через Stripe
        const checkoutUrl = await subscriptionsService.checkout(selectedTariff.id);
        
        if (checkoutUrl) {
          const canOpen = await Linking.canOpenURL(checkoutUrl);
          if (canOpen) {
            await Linking.openURL(checkoutUrl);
            
            // После возврата обновляем данные
            setTimeout(() => {
              loadData();
            }, 2000);
          } else {
            throw new Error('Cannot open payment URL');
          }
        }
      }
    } catch (err) {
      console.error('Error processing payment:', err);
      Alert.alert(
        'Payment Error',
        err.message || 'Failed to process payment. Please try again.',
        [{text: 'OK'}]
      );
    } finally {
      setProcessingPayment(false);
      setShowPaymentModal(false);
      setSelectedTariff(null);
    }
  };

  // Навигация к апгрейду
  const handleUpgrade = () => {
    // Скроллим к карточкам тарифов
    scrollViewRef.current?.scrollToEnd({animated: true});
  };

  // Навигация к откликам
  const handleViewResponses = () => {
    navigation.navigate('Orders', {screen: 'MyResponses'});
  };

  const scrollViewRef = React.useRef(null);

  // Определяем warning banner
  const renderWarningBanner = () => {
    if (!is_active || !tariff) {
      return null;
    }

    const maxLeads = tariff.max_leads || 0;
    const maxSlots = tariff.max_response_slots || 0;
    const leadsPercentage = maxLeads > 0 ? (available_leads / maxLeads) * 100 : 0;

    // Все слоты заняты
    if (available_response_slots === 0 && maxSlots > 0) {
      return (
        <WarningBanner
          type="slots-full"
          maxCount={maxSlots}
          onUpgrade={handleUpgrade}
          onViewResponses={handleViewResponses}
        />
      );
    }

    // Лиды закончились
    if (available_leads === 0 && maxLeads > 0) {
      return (
        <WarningBanner
          type="leads-empty"
          maxCount={maxLeads}
          onUpgrade={handleUpgrade}
        />
      );
    }

    // Мало лидов осталось (< 20%)
    if (leadsPercentage < 20 && leadsPercentage > 0) {
      return (
        <WarningBanner
          type="leads-low"
          availableCount={available_leads}
          maxCount={maxLeads}
          onUpgrade={handleUpgrade}
        />
      );
    }

    return null;
  };

  // Loading state
  if (loading) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <HeaderBack
          action={() => navigation.goBack()}
          title="Subscription"
        />
        <View style={localStyles.loadingContainer}>
          <ActivityIndicator size="large" color={styles.colors.primary} />
          <Text style={localStyles.loadingText}>Loading subscription data...</Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error && !refreshing) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <HeaderBack
          action={() => navigation.goBack()}
          title="Subscription"
        />
        <View style={localStyles.errorContainer}>
          <Text style={localStyles.errorIcon}>⚠️</Text>
          <Text style={localStyles.errorTitle}>Something went wrong</Text>
          <Text style={localStyles.errorMessage}>{error}</Text>
          <TouchableOpacity style={localStyles.retryButton} onPress={loadData}>
            <Text style={localStyles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <HeaderBack
        action={() => navigation.goBack()}
        title="Subscription"
      />

      <ScrollView
        ref={scrollViewRef}
        style={localStyles.scrollView}
        contentContainerStyle={localStyles.scrollContent}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            tintColor={styles.colors.primary} 
          />
        }
        showsVerticalScrollIndicator={false}>
        
        {/* Info Block */}
        <SubscriptionInfoBlock />

        {/* Warning Banner */}
        {renderWarningBanner()}

        {/* Current Plan Card */}
        <CurrentPlanCard onUpgrade={handleUpgrade} />

        {/* Available Plans Title */}
        <View style={localStyles.sectionHeader}>
          <Text style={localStyles.sectionTitle}>Available Plans</Text>
          <Text style={localStyles.sectionSubtitle}>
            Choose the plan that fits your needs
          </Text>
        </View>

        {/* Pricing Cards - вертикально */}
        <View style={localStyles.pricingSection}>
          {availableTariffs.map((availableTariff, index) => {
            const isCurrentPlan = tariff?.id === availableTariff.id;
            const isPopular = index === 1; // Второй тариф = MOST POPULAR
            const isBestValue = index === 2; // Третий тариф = BEST VALUE

            return (
              <PricingCard
                key={availableTariff.id}
                tariff={availableTariff}
                isPopular={isPopular}
                isBestValue={isBestValue}
                isCurrentPlan={isCurrentPlan}
                onSelect={handleSelectTariff}
                disabled={processingPayment}
                index={index}
              />
            );
          })}
        </View>

        {/* Footer Note */}
        <View style={localStyles.footer}>
          <Text style={localStyles.footerText}>
            💡 All plans include full access to order management and customer support
          </Text>
        </View>
      </ScrollView>

      {/* Processing Overlay */}
      {processingPayment && (
        <View style={localStyles.processingOverlay}>
          <View style={localStyles.processingCard}>
            <ActivityIndicator size="large" color={styles.colors.primary} />
            <Text style={localStyles.processingText}>Processing payment...</Text>
          </View>
        </View>
      )}

      {/* Payment Method Modal */}
      <PaymentMethodModal
        visible={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setSelectedTariff(null);
        }}
        tariff={selectedTariff}
        onPaymentMethodSelected={handlePaymentMethodSelected}
      />
    </View>
  );
};

const localStyles = {
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: styles.fonSize.smd,
    color: styles.colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: styles.fonSize.lg,
    fontWeight: '700',
    color: styles.colors.titles,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: styles.colors.primary,
    borderRadius: styles.borderR,
  },
  retryButtonText: {
    fontSize: styles.fonSize.smd,
    fontWeight: '600',
    color: styles.colors.primaryText,
  },
  sectionHeader: {
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: styles.fonSize.md,
    fontWeight: '700',
    color: styles.colors.titles,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.textSecondary,
  },
  pricingSection: {
    paddingHorizontal: 16,
  },
  footer: {
    marginTop: 24,
    marginHorizontal: 16,
    padding: 16,
    backgroundColor: styles.colors.primaryLight,
    borderRadius: styles.borderR,
  },
  footerText: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.textSecondary,
    textAlign: 'center',
    lineHeight: styles.lineHeight.sm,
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingCard: {
    backgroundColor: '#FFFFFF',
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  processingText: {
    marginTop: 16,
    fontSize: styles.fonSize.smd,
    fontWeight: '600',
    color: styles.colors.titles,
  },
};

export default Subscription;
