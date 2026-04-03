import React, {memo, useRef, useEffect} from 'react';
import {View, TouchableOpacity, StyleSheet, Animated, Dimensions} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../../../components/Text';

const {width: screenWidth} = Dimensions.get('window');

/**
 * Таб-навигация для "Мои заказы"
 * Две вкладки: "Отклики" и "В работе"
 * С анимированным переключением и бейджами
 * 
 * @param {string} activeTab - Активная вкладка: 'responses' | 'inWork'
 * @param {function} onTabChange - Callback при смене вкладки
 * @param {number} responsesCount - Количество откликов
 * @param {number} inWorkCount - Количество заказов в работе
 */
const OrdersTabNavigation = memo(({
  activeTab = 'responses',
  onTabChange,
  responsesCount = 0,
  inWorkCount = 0,
}) => {
  const {t} = useTranslation();
  
  // Анимация для подчеркивающей линии
  const linePosition = useRef(new Animated.Value(0)).current;
  
  // Анимация для текста вкладок (цвет и масштаб)
  const responsesScale = useRef(new Animated.Value(1)).current;
  const inWorkScale = useRef(new Animated.Value(1)).current;
  
  // Анимация при изменении активной вкладки
  useEffect(() => {
    // Анимация индикаторной линии
    Animated.spring(linePosition, {
      toValue: activeTab === 'responses' ? 0 : 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
    
    // Анимация масштаба для активной вкладки
    if (activeTab === 'responses') {
      Animated.parallel([
        Animated.spring(responsesScale, {
          toValue: 1.05,
          useNativeDriver: true,
          speed: 20,
          bounciness: 10,
        }),
        Animated.spring(inWorkScale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 20,
          bounciness: 10,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(responsesScale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 20,
          bounciness: 10,
        }),
        Animated.spring(inWorkScale, {
          toValue: 1.05,
          useNativeDriver: true,
          speed: 20,
          bounciness: 10,
        }),
      ]).start();
    }
  }, [activeTab]);
  
  // Обработчики нажатий
  const handlePressResponses = () => {
    if (activeTab !== 'responses') {
      onTabChange('responses');
    }
  };
  
  const handlePressInWork = () => {
    if (activeTab !== 'inWork') {
      onTabChange('inWork');
    }
  };
  
  // Интерполяция позиции линии
  // Ширина каждого таба = (ширина экрана - отступы) / 2
  const horizontalPadding = 16 * 2; // paddingHorizontal: 16 с двух сторон
  const availableWidth = screenWidth - horizontalPadding;
  const tabWidth = availableWidth / 2;
  
  const lineTranslateX = linePosition.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });
  
  return (
    <View style={styles.container}>
      <View style={styles.tabsRow}>
        {/* Вкладка "Отклики" */}
        <TouchableOpacity
          style={styles.tab}
          onPress={handlePressResponses}
          activeOpacity={0.7}>
          <Animated.View style={{transform: [{scale: responsesScale}]}}>
            <Text style={[
              styles.tabText,
              activeTab === 'responses' && styles.tabTextActive,
            ]}>
              {t('myOrders.tabs.responses')}
            </Text>
          </Animated.View>
          {responsesCount > 0 && (
            <Animated.View style={[
              styles.badge,
              activeTab === 'responses' && styles.badgeActive,
              {transform: [{scale: responsesScale}]},
            ]}>
              <Text style={[
                styles.badgeText,
                activeTab === 'responses' && styles.badgeTextActive,
              ]}>
                {responsesCount}
              </Text>
            </Animated.View>
          )}
        </TouchableOpacity>
        
        {/* Вкладка "В работе" */}
        <TouchableOpacity
          style={styles.tab}
          onPress={handlePressInWork}
          activeOpacity={0.7}>
          <Animated.View style={{transform: [{scale: inWorkScale}]}}>
            <Text style={[
              styles.tabText,
              activeTab === 'inWork' && styles.tabTextActive,
            ]}>
              {t('myOrders.tabs.inWork')}
            </Text>
          </Animated.View>
          {inWorkCount > 0 && (
            <Animated.View style={[
              styles.badge,
              activeTab === 'inWork' && styles.badgeActive,
              {transform: [{scale: inWorkScale}]},
            ]}>
              <Text style={[
                styles.badgeText,
                activeTab === 'inWork' && styles.badgeTextActive,
              ]}>
                {inWorkCount}
              </Text>
            </Animated.View>
          )}
        </TouchableOpacity>
      </View>
      
      {/* Анимированная подчеркивающая линия */}
      <View style={styles.lineContainer}>
        <Animated.View
          style={[
            styles.activeLine,
            {
              transform: [{translateX: lineTranslateX}],
            },
          ]}
        />
      </View>
    </View>
  );
});

OrdersTabNavigation.displayName = 'OrdersTabNavigation';

export default OrdersTabNavigation;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.06)',
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 0.2,
  },
  tabTextActive: {
    color: '#3B82F6',
    fontWeight: '700',
  },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    backgroundColor: '#3B82F6',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  badgeTextActive: {
    color: '#FFFFFF',
  },
  lineContainer: {
    height: 3,
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  activeLine: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '50%',
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 1.5,
  },
});

