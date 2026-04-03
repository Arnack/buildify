import React, {useEffect, useRef} from 'react';
import {View, Text, TouchableOpacity, Animated, StyleSheet} from 'react-native';
import PropTypes from 'prop-types';
import LinearGradient from 'react-native-linear-gradient';

/**
 * WarningBanner - Компонент для отображения предупреждений
 * 
 * Types:
 * - leads-low: Мало лидов осталось (< 20%)
 * - leads-empty: Лиды закончились
 * - slots-full: Все слоты откликов заняты
 * 
 * Features:
 * - Pulse анимация для критических предупреждений
 * - Разные цветовые схемы
 * - Action buttons
 */
const WarningBanner = ({
  type = 'leads-low',
  availableCount = 0,
  maxCount = 0,
  onUpgrade,
  onViewResponses,
  style,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse анимация для критических предупреждений
  useEffect(() => {
    if (type === 'leads-empty' || type === 'slots-full') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [type]);

  // Определяем контент и стили в зависимости от типа
  const getConfig = () => {
    switch (type) {
      case 'leads-low':
        return {
          icon: '⚠️',
          title: 'Running Low on Leads',
          message: `Only ${availableCount} leads remaining! Upgrade your plan to continue receiving contacts.`,
          gradientColors: ['#F59E0B', '#EF4444'],
          buttonText: 'Upgrade Now',
          showSecondButton: false,
        };
      case 'leads-empty':
        return {
          icon: '🚫',
          title: 'No Leads Remaining',
          message: `You've used all ${maxCount} leads for this period. Upgrade to get more contacts or wait for renewal.`,
          gradientColors: ['#EF4444', '#DC2626'],
          buttonText: 'Upgrade Plan',
          showSecondButton: false,
        };
      case 'slots-full':
        return {
          icon: '⏸️',
          title: 'All Response Slots In Use',
          message: `All ${maxCount} response slots are in use. Wait for customer replies or upgrade your plan.`,
          gradientColors: ['#F59E0B', '#EF4444'],
          buttonText: 'Upgrade',
          showSecondButton: true,
          secondButtonText: 'View Responses',
        };
      default:
        return {
          icon: 'ℹ️',
          title: 'Notice',
          message: '',
          gradientColors: ['#6366F1', '#8B5CF6'],
          buttonText: 'OK',
          showSecondButton: false,
        };
    }
  };

  const config = getConfig();

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        {transform: [{scale: pulseAnim}]},
      ]}>
      <LinearGradient
        colors={config.gradientColors}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradient}>
        <View style={styles.content}>
          {/* Icon & Title */}
          <View style={styles.header}>
            <Text style={styles.icon}>{config.icon}</Text>
            <Text style={styles.title}>{config.title}</Text>
          </View>

          {/* Message */}
          <Text style={styles.message}>{config.message}</Text>

          {/* Buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[
                styles.button,
                styles.primaryButton,
                config.showSecondButton && styles.buttonHalf,
              ]}
              onPress={onUpgrade}
              activeOpacity={0.8}>
              <LinearGradient
                colors={['#FFFFFF', '#F3F4F6']}
                start={{x: 0, y: 0}}
                end={{x: 0, y: 1}}
                style={styles.buttonGradient}>
                <Text style={styles.primaryButtonText}>{config.buttonText}</Text>
              </LinearGradient>
            </TouchableOpacity>

            {config.showSecondButton && (
              <TouchableOpacity
                style={[styles.button, styles.secondaryButton, styles.buttonHalf]}
                onPress={onViewResponses}
                activeOpacity={0.8}>
                <Text style={styles.secondaryButtonText}>
                  {config.secondButtonText}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

WarningBanner.propTypes = {
  type: PropTypes.oneOf(['leads-low', 'leads-empty', 'slots-full']).isRequired,
  availableCount: PropTypes.number,
  maxCount: PropTypes.number,
  onUpgrade: PropTypes.func,
  onViewResponses: PropTypes.func,
  style: PropTypes.object,
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  gradient: {
    padding: 1,
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    fontSize: 22,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
    color: '#6B7280',
    marginBottom: 14,
  },
  buttons: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  buttonHalf: {
    flex: 1,
  },
  primaryButton: {
    shadowColor: '#3579F5',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonGradient: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3579F5',
  },
  secondaryButton: {
    backgroundColor: 'rgba(53, 121, 245, 0.1)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3579F5',
  },
});

export default WarningBanner;

