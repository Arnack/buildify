import React from 'react';
import {View, ScrollView} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumDialog from './PremiumDialog';
import ActionButton from './ActionButton';
import {useTranslation} from 'react-i18next';

/**
 * Диалог с объяснением необходимости завершения онбординга
 * 
 * @param {boolean} visible - видимость диалога
 * @param {function} onDismiss - callback при закрытии
 * @param {object} completedSteps - объект с флагами завершения шагов {license, portfolio, subscription}
 * @param {function} onNavigate - callback для навигации (step) => void
 */
export default function OnboardingRequiredDialog({
  visible,
  onDismiss,
  completedSteps = {},
  onNavigate,
}) {
  const {t} = useTranslation();

  // Определяем незавершенные шаги
  const incompleteSteps = [];

  if (!completedSteps.license) {
    incompleteSteps.push({
      key: 'license',
      title: t('License Verification'),
      description: t('Upload and verify your professional license'),
      icon: 'shield-checkmark',
      iconColor: '#F59E0B',
      navigationTarget: 'PersonalData',
    });
  }

  if (!completedSteps.portfolio) {
    incompleteSteps.push({
      key: 'portfolio',
      title: t('Portfolio'),
      description: t('Add at least one completed project'),
      icon: 'briefcase',
      iconColor: '#3B82F6',
      navigationTarget: 'Portfolio',
    });
  }

  if (!completedSteps.subscription) {
    incompleteSteps.push({
      key: 'subscription',
      title: t('Subscription'),
      description: t('Choose a plan to unlock orders'),
      icon: 'star',
      iconColor: '#8B5CF6',
      navigationTarget: 'Subscription',
    });
  }

  const handleStepPress = (navigationTarget) => {
    onDismiss && onDismiss();
    onNavigate && onNavigate(navigationTarget);
  };

  return (
    <PremiumDialog
      visible={visible}
      onDismiss={onDismiss}
      title={t('Complete Your Profile')}
      icon="information-circle"
      iconColor="#3B82F6">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Основное сообщение */}
        <Text style={styles.message}>
          {t('To start responding to orders, please complete all required steps')}:
        </Text>

        {/* Список незавершенных шагов */}
        <View style={styles.stepsContainer}>
          {incompleteSteps.map((step, index) => (
            <View
              key={step.key}
              style={[
                styles.stepItem,
                index < incompleteSteps.length - 1 && styles.stepItemBorder,
              ]}>
              {/* Иконка шага */}
              <View
                style={[
                  styles.stepIconContainer,
                  {backgroundColor: `${step.iconColor}15`},
                ]}>
                <Ionicons
                  name={step.icon}
                  size={24}
                  color={step.iconColor}
                />
              </View>

              {/* Описание шага */}
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDescription}>{step.description}</Text>
              </View>

              {/* Иконка перехода */}
              <View style={styles.arrowContainer}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color="#9CA3AF"
                  onPress={() => handleStepPress(step.navigationTarget)}
                />
              </View>
            </View>
          ))}
        </View>

        {/* Прогресс */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${
                    ((3 - incompleteSteps.length) / 3) * 100
                  }%`,
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {3 - incompleteSteps.length} / 3 {t('completed')}
          </Text>
        </View>

        {/* Кнопка закрытия */}
        <ActionButton
          title={t('Got it')}
          icon="checkmark"
          variant="primary"
          onPress={onDismiss}
          fullWidth
          style={styles.closeButton}
        />
      </ScrollView>
    </PremiumDialog>
  );
}

const styles = {
  message: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  stepsContainer: {
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    padding: 12,
    marginBottom: 20,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  stepItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  stepIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  arrowContainer: {
    padding: 4,
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  closeButton: {
    marginTop: 4,
  },
};

