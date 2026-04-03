import React, { useEffect, useState } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import PropTypes from 'prop-types';
import Text from '../Text';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * OnboardingOverlay - Пошаговый онбординг
 * 
 * Показывается только при первом создании портфолио.
 * 4 шага объясняют как правильно заполнить проект.
 */
const OnboardingOverlay = ({
  visible = false,
  step = 1,
  totalSteps = 4,
  onNext,
  onSkip,
}) => {
  const { t } = useTranslation();
  const [fadeAnim] = useState(new Animated.Value(0));
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const getStepContent = () => {
    switch (step) {
      case 1:
        return {
          icon: '📸',
          title: t('Step 1 of 4: Upload photos'),
          description: [
            `• ${t('5-10 quality photos')}`,
            `• ${t('First photo - most impressive')}`,
            `• ${t('Show before/after if available')}`,
            `• ${t('Take photos in good lighting')}`,
          ],
        };
      case 2:
        return {
          icon: '✍️',
          title: t('Step 2 of 4: Name the project'),
          description: [
            t('Good title helps client:'),
            `• ${t('Understand what you do')}`,
            `• ${t('Estimate scope of work')}`,
            '',
            t('Formula: Type + Object + Details'),
            t('Example: "Bathroom renovation 8m² with tile"'),
          ],
        };
      case 3:
        return {
          icon: '📝',
          title: t('Step 3 of 4: Describe the work'),
          description: [
            t('Tell about the project:'),
            `1️⃣ ${t('What was the task?')}`,
            `2️⃣ ${t('What did you do?')}`,
            `3️⃣ ${t('What is the result?')}`,
            '',
            t('Specify timing and budget if appropriate'),
            t('Minimum 50 characters'),
          ],
        };
      case 4:
        return {
          icon: '🎉',
          title: t('Great! You are almost ready'),
          description: [
            t('Now click "Publish" and your'),
            t('first project will appear in portfolio.'),
            '',
            t('We recommend adding 2-4 more projects'),
            t('for complete presentation.'),
            '',
            `💡 ${t('Clients choose executors with diverse portfolios more often!')}`,
          ],
        };
      default:
        return {
          icon: '💡',
          title: t('Hint'),
          description: [''],
        };
    }
  };

  const content = getStepContent();
  const isLastStep = step === totalSteps;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onSkip}
    >
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: fadeAnim,
            paddingTop: 20 + insets.top,
            paddingBottom: 20 + insets.bottom,
          },
        ]}
      >
        <View style={styles.modal}>
          {/* Индикатор шагов */}
          <View style={styles.stepsIndicator}>
            {[...Array(totalSteps)].map((_, index) => (
              <View
                key={index}
                style={[
                  styles.stepDot,
                  index + 1 === step && styles.stepDotActive,
                  index + 1 < step && styles.stepDotCompleted,
                ]}
              />
            ))}
          </View>

          {/* Иконка */}
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>{content.icon}</Text>
          </View>

          {/* Заголовок */}
          <Text style={styles.title}>{content.title}</Text>

          {/* Описание */}
          <View style={styles.descriptionContainer}>
            {content.description.map((line, index) => (
              <Text key={index} style={styles.descriptionLine}>
                {line}
              </Text>
            ))}
          </View>

          {/* Кнопки */}
          <View style={styles.actions}>
            {!isLastStep ? (
              <>
                <TouchableOpacity
                  style={styles.skipButton}
                  onPress={onSkip}
                  activeOpacity={0.7}
                >
                  <Text style={styles.skipButtonText}>{t('Skip')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nextButton}
                  onPress={onNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.nextButtonText}>{t('Next')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.nextButton, styles.fullWidthButton]}
                onPress={onNext}
                activeOpacity={0.8}
              >
                <Text style={styles.nextButtonText}>{t('Start filling')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
};

OnboardingOverlay.propTypes = {
  visible: PropTypes.bool,
  step: PropTypes.number,
  totalSteps: PropTypes.number,
  onNext: PropTypes.func.isRequired,
  onSkip: PropTypes.func.isRequired,
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingTop: 32,           // ← Меньше отступ сверху
    paddingHorizontal: 24,    // ← Боковые отступы
    paddingBottom: 24,        // ← Нижний отступ
    width: SCREEN_WIDTH - 40,
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  stepsIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
    gap: 8,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E0E0E0',
  },
  stepDotActive: {
    backgroundColor: '#007AFF',
    width: 24,
  },
  stepDotCompleted: {
    backgroundColor: '#28A745',
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 16,
    overflow: 'visible',
  },
  icon: {
    fontSize: 56,
    lineHeight: 64,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 16,
  },
  descriptionContainer: {
    marginBottom: 24,
  },
  descriptionLine: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 22,
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  skipButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#F8F9FA',
  },
  skipButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666666',
  },
  nextButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#007AFF',
  },
  fullWidthButton: {
    flex: 1,
  },
  nextButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default OnboardingOverlay;
