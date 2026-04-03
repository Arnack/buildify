import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import PropTypes from 'prop-types';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Text from '../Text';
import {useTranslation} from 'react-i18next';

const STORAGE_KEY = 'portfolio_verification_prompt_dismissed';
const DISMISS_DURATION_DAYS = 7;

/**
 * VerificationPromptBanner - Промпт верификации
 * 
 * Ненавязчивый баннер для не верифицированных исполнителей.
 * Показывает преимущества верификации и мотивирует пройти её.
 * Можно закрыть - не будет показываться 7 дней.
 */
const VerificationPromptBanner = ({ 
  visible = true, 
  onVerifyPress, 
  onDismiss,
}) => {
  const {t} = useTranslation();
  const [shouldShow, setShouldShow] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-200));

  // Функция проверки даты с улучшенной логикой
  const checkShouldShow = useCallback(async () => {
    try {
      const dismissedDate = await AsyncStorage.getItem(STORAGE_KEY);
      
      if (!dismissedDate) {
        setShouldShow(true);
        return;
      }

      const dismissed = new Date(dismissedDate);
      const now = new Date();
      
      // Сбрасываем время для корректного сравнения дней
      const dismissedDay = new Date(dismissed.getFullYear(), dismissed.getMonth(), dismissed.getDate());
      const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const daysPassed = Math.floor((nowDay - dismissedDay) / (1000 * 60 * 60 * 24));

      if (daysPassed >= DISMISS_DURATION_DAYS) {
        // Прошло 7 дней, можно показать снова
        await AsyncStorage.removeItem(STORAGE_KEY);
        setShouldShow(true);
      } else {
        setShouldShow(false);
      }
    } catch (error) {
      console.error('Error checking prompt status:', error);
      setShouldShow(true);
    }
  }, []);

  // Проверяем при монтировании
  useEffect(() => {
    checkShouldShow();
  }, [checkShouldShow]);

  // Проверяем при изменении visible
  useEffect(() => {
    if (visible) {
      checkShouldShow();
    }
  }, [visible, checkShouldShow]);

  // Проверяем при фокусе экрана (когда пользователь возвращается на экран)
  useFocusEffect(
    useCallback(() => {
      if (visible) {
        checkShouldShow();
      }
    }, [visible, checkShouldShow])
  );

  useEffect(() => {
    if (visible && shouldShow) {
      animateIn();
    }
  }, [visible, shouldShow]);

  const animateIn = () => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  };

  const animateOut = (callback) => {
    Animated.timing(slideAnim, {
      toValue: -200,
      duration: 300,
      useNativeDriver: true,
    }).start(callback);
  };

  const handleDismiss = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, new Date().toISOString());
      animateOut(() => {
        setShouldShow(false);
        if (onDismiss) onDismiss();
      });
    } catch (error) {
      console.error('Error dismissing prompt:', error);
    }
  };

  if (!visible || !shouldShow) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Заголовок */}
      <View style={styles.header}>
        <Text style={styles.icon}>🎯</Text>
        <Text style={styles.title}>{t('Boost portfolio effect')}</Text>
      </View>

      {/* Описание */}
      <Text style={styles.subtitle}>
        {t('Verified executors get')}
      </Text>

      {/* Преимущества */}
      <View style={styles.benefits}>
        <View style={styles.benefitItem}>
          <Text style={styles.checkmark}>✓</Text>
          <Text style={styles.benefitText}>{t('+70% more responses')}</Text>
        </View>

        <View style={styles.benefitItem}>
          <Text style={styles.checkmark}>✓</Text>
          <Text style={styles.benefitText}>{t('Trust badge in profile')}</Text>
        </View>

        <View style={styles.benefitItem}>
          <Text style={styles.checkmark}>✓</Text>
          <Text style={styles.benefitText}>{t('Priority in search results')}</Text>
        </View>
      </View>

      {/* Кнопки */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.verifyButton}
          onPress={onVerifyPress}
          activeOpacity={0.8}
        >
          <Text style={styles.verifyButtonText}>{t('Get verification')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dismissButton}
          onPress={handleDismiss}
          activeOpacity={0.8}
        >
          <Text style={styles.dismissButtonText}>{t('Later')}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

VerificationPromptBanner.propTypes = {
  visible: PropTypes.bool,
  onVerifyPress: PropTypes.func.isRequired,
  onDismiss: PropTypes.func,
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderLeftWidth: 3,
    borderLeftColor: '#FCD34D',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  icon: {
    fontSize: 22,
    marginRight: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 10,
  },
  benefits: {
    marginBottom: 14,
    gap: 6,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkmark: {
    fontSize: 15,
    color: '#10B981',
    marginRight: 8,
    fontWeight: 'bold',
  },
  benefitText: {
    fontSize: 13,
    color: '#111827',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  verifyButton: {
    flex: 1,
    backgroundColor: '#3579F5',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  verifyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dismissButton: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissButtonText: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default VerificationPromptBanner;

