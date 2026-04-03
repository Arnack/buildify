import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Text,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import subscriptionsService from '../../services/subscriptionsService';

// Components
import SubscriptionInfoBlock from './components/SubscriptionInfoBlock';
import CurrentPlanCard from './components/CurrentPlanCard';
import WarningBanner from './components/WarningBanner';
import PricingCard from './components/PricingCard';

/**
 * SubscriptionScreen - Главный экран управления подписками
 * 
 * Features:
 * - Отображение текущего плана
 * - Список доступных тарифов
 * - Warning banners
 * - Pull-to-refresh
 * - Error handling
 * - Payment integration
 */
const SubscriptionScreen = ({navigation}) => {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);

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

  // Обработка выбора тарифа
  const handleSelectTariff = async selectedTariff => {
    try {
      setProcessingPayment(true);

      // Бесплатный тариф
      if (selectedTariff.price === 0) {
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

      // Получаем URL для оплаты
      const checkoutUrl = await subscriptionsService.checkout(selectedTariff.id);

      if (checkoutUrl) {
        // Открываем браузер для оплаты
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
      } else {
        // Бесплатный тариф активирован
        Alert.alert('Success', 'Your subscription has been activated!');
        await loadData();
      }
    } catch (err) {
      console.error('Error selecting tariff:', err);
      Alert.alert(
        'Payment Error',
        err.message || 'Failed to process payment. Please try again.',
        [{text: 'OK'}]
      );
    } finally {
      setProcessingPayment(false);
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
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading subscription data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error && !refreshing) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <LinearGradient
        colors={['#6366F1', '#8B5CF6']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={styles.header}>
        <Text style={styles.headerTitle}>Subscription</Text>
        <Text style={styles.headerSubtitle}>
          Manage your plan and track your usage
        </Text>
      </LinearGradient>

      {/* Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366F1" />
        }
        showsVerticalScrollIndicator={false}>
        {/* Info Block */}
        <SubscriptionInfoBlock />

        {/* Warning Banner */}
        {renderWarningBanner()}

        {/* Current Plan Card */}
        <CurrentPlanCard onUpgrade={handleUpgrade} />

        {/* Divider */}
        <View style={styles.sectionDivider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Available Plans</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Pricing Cards */}
        <View style={styles.pricingSection}>
          <Text style={styles.pricingSectionTitle}>Choose the plan that fits your needs</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pricingCardsContainer}
            snapToInterval={296} // card width + margins
            decelerationRate="fast">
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
                />
              );
            })}
          </ScrollView>
        </View>

        {/* Footer Note */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            💡 All plans include full access to order management and customer support
          </Text>
        </View>
      </ScrollView>

      {/* Processing Overlay */}
      {processingPayment && (
        <View style={styles.processingOverlay}>
          <View style={styles.processingCard}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.processingText}>Processing payment...</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    paddingBottom: 28,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
  },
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
    fontSize: 16,
    color: '#6B7280',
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
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#6366F1',
    borderRadius: 10,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sectionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginHorizontal: 12,
  },
  pricingSection: {
    marginTop: 8,
  },
  pricingSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginHorizontal: 20,
    marginBottom: 16,
  },
  pricingCardsContainer: {
    paddingHorizontal: 12,
  },
  footer: {
    marginTop: 24,
    marginHorizontal: 20,
    padding: 16,
    backgroundColor: 'rgba(99, 102, 241, 0.05)',
    borderRadius: 12,
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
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
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
});

export default SubscriptionScreen;

