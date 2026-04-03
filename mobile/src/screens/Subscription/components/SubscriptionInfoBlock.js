import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import {useSelector} from 'react-redux';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const STORAGE_KEY = '@subscription_info_collapsed';

/**
 * SubscriptionInfoBlock - Информационный блок с объяснением системы подписок
 * 
 * Features:
 * - Expand/Collapse с сохранением состояния
 * - Автоматическое открытие для free users
 * - Подробное объяснение лидов и слотов
 * - Примеры использования
 * - Премиум дизайн
 */
const SubscriptionInfoBlock = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;
  
  // Redux state
  const subscription = useSelector(state => state.subscriptions);
  const {is_active, tariff} = subscription;
  const isFreeUser = !is_active || !tariff || tariff.name === 'Free';

  // Загрузка сохраненного состояния
  useEffect(() => {
    loadCollapseState();
  }, []);

  // Автоматическое открытие для free users
  useEffect(() => {
    if (isFreeUser && isCollapsed) {
      setIsCollapsed(false);
      saveCollapseState(false);
    }
  }, [isFreeUser]);

  const loadCollapseState = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved !== null && !isFreeUser) {
        setIsCollapsed(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading collapse state:', error);
    }
  };

  const saveCollapseState = async state => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error('Error saving collapse state:', error);
    }
  };

  const toggleCollapse = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    saveCollapseState(newState);

    Animated.timing(rotateAnim, {
      toValue: newState ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(99, 102, 241, 0.1)', 'rgba(168, 85, 247, 0.1)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradient}>
        <View style={styles.card}>
          {/* Header */}
          <TouchableOpacity
            style={styles.header}
            onPress={toggleCollapse}
            activeOpacity={0.8}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerIcon}>ℹ️</Text>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>How Our Subscription Works</Text>
                <Text style={styles.headerSubtitle}>
                  {isCollapsed ? 'Tap to learn more' : 'Tap to collapse'}
                </Text>
              </View>
            </View>
            <Animated.View style={{transform: [{rotate}]}}>
              <Text style={styles.chevron}>▼</Text>
            </Animated.View>
          </TouchableOpacity>

          {/* Content */}
          {!isCollapsed && (
            <View style={styles.content}>
              {/* Introduction */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>💡 Understanding the System</Text>
                <Text style={styles.text}>
                  Our subscription system is designed to ensure quality interactions between
                  executors and customers. Here's how it works:
                </Text>
              </View>

              {/* Leads Section */}
              <View style={styles.section}>
                <View style={styles.conceptHeader}>
                  <Text style={styles.conceptIcon}>💼</Text>
                  <Text style={styles.conceptTitle}>Leads (Client Contacts)</Text>
                </View>
                <Text style={styles.text}>
                  <Text style={styles.bold}>What are Leads?</Text>
                  {'\n'}Leads are actual client contacts you receive when a customer selects you for
                  their order.
                </Text>
                <View style={styles.list}>
                  <ListItem text="1 Lead = 1 customer contact received" />
                  <ListItem text="Consumed when customer sends their info" />
                  <ListItem text="NOT refunded if deal doesn't work out" />
                  <ListItem text="Counter resets with new subscription period" />
                </View>
                <View style={styles.exampleBox}>
                  <Text style={styles.exampleTitle}>📌 Example:</Text>
                  <Text style={styles.exampleText}>
                    Your plan includes 50 leads. You send responses to 10 orders. Customer A selects
                    you and sends contact info → 1 lead consumed (49 left). Even if deal fails, lead
                    is not refunded.
                  </Text>
                </View>
              </View>

              {/* Response Slots Section */}
              <View style={styles.section}>
                <View style={styles.conceptHeader}>
                  <Text style={styles.conceptIcon}>📨</Text>
                  <Text style={styles.conceptTitle}>Response Slots</Text>
                </View>
                <Text style={styles.text}>
                  <Text style={styles.bold}>What are Response Slots?</Text>
                  {'\n'}Response Slots limit how many unanswered responses you can have simultaneously.
                </Text>
                <View style={styles.list}>
                  <ListItem text="Send response → 1 slot occupied" />
                  <ListItem text="Customer replies (accept/reject) → slot freed" />
                  <ListItem text="Prevents spam, ensures quality" />
                  <ListItem text="Can reuse slots multiple times" />
                </View>
                <View style={styles.exampleBox}>
                  <Text style={styles.exampleTitle}>📌 Example:</Text>
                  <Text style={styles.exampleText}>
                    Your plan has 5 response slots. You send 5 responses → all slots used. Customer B
                    rejects you → 1 slot freed, can send another response. This doesn't consume leads
                    yet.
                  </Text>
                </View>
              </View>

              {/* Important Notes */}
              <View style={[styles.section, styles.warningSection]}>
                <Text style={styles.warningTitle}>⚠️ Important to Remember</Text>
                <View style={styles.warningList}>
                  <WarningItem text="Leads are charged only when customer sends contact info" />
                  <WarningItem text="Leads are NOT refunded if deal is unsuccessful" />
                  <WarningItem text="Response slots are reusable after customer replies" />
                  <WarningItem text="Both counters reset with new subscription period" />
                </View>
              </View>

              {/* Benefits */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>✨ Why This System?</Text>
                <View style={styles.benefitsList}>
                  <BenefitItem
                    icon="🎯"
                    title="Quality over Quantity"
                    text="Encourages thoughtful responses"
                  />
                  <BenefitItem
                    icon="🚫"
                    title="Anti-Spam Protection"
                    text="Prevents mass spamming of orders"
                  />
                  <BenefitItem icon="💰" title="Pay for Results" text="Only pay for actual contacts" />
                  <BenefitItem
                    icon="⚖️"
                    title="Fair for Everyone"
                    text="Balanced system for all users"
                  />
                </View>
              </View>

              {/* Hide Button - внизу блока */}
              <TouchableOpacity
                style={styles.collapseButton}
                onPress={toggleCollapse}
                activeOpacity={0.8}>
                <Text style={styles.collapseButtonText}>Hide Information</Text>
                <Text style={styles.collapseButtonIcon}>▲</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </LinearGradient>
    </View>
  );
};

const ListItem = ({text}) => (
  <View style={styles.listItem}>
    <Text style={styles.bullet}>•</Text>
    <Text style={styles.listText}>{text}</Text>
  </View>
);

const WarningItem = ({text}) => (
  <View style={styles.warningItem}>
    <Text style={styles.warningBullet}>⚡</Text>
    <Text style={styles.warningText}>{text}</Text>
  </View>
);

const BenefitItem = ({icon, title, text}) => (
  <View style={styles.benefitItem}>
    <Text style={styles.benefitIcon}>{icon}</Text>
    <View style={styles.benefitContent}>
      <Text style={styles.benefitTitle}>{title}</Text>
      <Text style={styles.benefitText}>{text}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  gradient: {
    padding: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(53, 121, 245, 0.05)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  chevron: {
    fontSize: 14,
    color: '#3579F5',
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingTop: 14,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  conceptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  conceptIcon: {
    fontSize: 22,
    marginRight: 8,
  },
  conceptTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: '#4B5563',
    marginBottom: 12,
  },
  bold: {
    fontWeight: '600',
    color: '#111827',
  },
  list: {
    marginLeft: 8,
    marginBottom: 12,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  bullet: {
    fontSize: 16,
    color: '#3579F5',
    marginRight: 8,
    lineHeight: 20,
  },
  listText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: '#4B5563',
  },
  exampleBox: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3579F5',
  },
  exampleTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 6,
  },
  exampleText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#1E3A8A',
  },
  warningSection: {
    backgroundColor: '#FEF3C7',
    padding: 14,
    borderRadius: 8,
    marginBottom: 20,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 12,
  },
  warningList: {
    marginLeft: 4,
  },
  warningItem: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  warningBullet: {
    fontSize: 13,
    marginRight: 8,
    lineHeight: 18,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#78350F',
    fontWeight: '500',
  },
  benefitsList: {
    gap: 10,
  },
  benefitItem: {
    flexDirection: 'row',
    backgroundColor: 'rgba(53, 121, 245, 0.05)',
    padding: 12,
    borderRadius: 8,
  },
  benefitIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  benefitContent: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  benefitText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  collapseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(53, 121, 245, 0.1)',
    borderRadius: 8,
    marginTop: 8,
  },
  collapseButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3579F5',
    marginRight: 8,
  },
  collapseButtonIcon: {
    fontSize: 12,
    color: '#3579F5',
  },
});

export default SubscriptionInfoBlock;

