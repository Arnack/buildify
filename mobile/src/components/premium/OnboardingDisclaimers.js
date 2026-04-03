import React from 'react';
import {View} from 'react-native';
import ContextBanner from './ContextBanner';
import {useTranslation} from 'react-i18next';

/**
 * Компонент дисклеймеров онбординга для исполнителей
 * Показывает предупреждения о незавершенных шагах с кнопками перехода
 * 
 * @param {object} completedSteps - объект с флагами завершения шагов {license, licenseStatus, portfolio, subscription}
 * @param {function} onNavigate - callback для навигации (step) => void
 * @param {object} style - дополнительные стили контейнера
 */
export default function OnboardingDisclaimers({
  completedSteps = {},
  onNavigate,
  style,
}) {
  const {t} = useTranslation();

  // Массив дисклеймеров с конфигурацией
  const disclaimers = [
    {
      key: 'license',
      isCompleted: completedSteps.license,
      licenseStatus: completedSteps.licenseStatus,
      getMessage: () => {
        const status = completedSteps.licenseStatus;
        if (status === 0) {
          // Загружено, ожидает проверки
          return t('License uploaded and pending verification (up to 24 hours)');
        } else if (status === 2) {
          // Отклонено
          return t('License verification failed. Please re-upload your license');
        } else {
          // Не загружено
          return t('Complete your license verification to start receiving orders');
        }
      },
      getActionText: () => {
        const status = completedSteps.licenseStatus;
        if (status === 0) {
          return t('Pending'); // Ожидает
        } else if (status === 2) {
          return t('Re-upload'); // Перезагрузить
        } else {
          return t('Upload License'); // Загрузить
        }
      },
      navigationTarget: 'PersonalData',
      icon: 'shield-checkmark',
    },
    {
      key: 'portfolio',
      isCompleted: completedSteps.portfolio,
      message: t('Add at least one project to your portfolio to showcase your work'),
      actionText: t('Add Portfolio'),
      navigationTarget: 'Portfolio',
      icon: 'briefcase',
    },
    {
      key: 'subscription',
      isCompleted: completedSteps.subscription,
      message: t('Subscribe to a plan to unlock full access to orders'),
      actionText: t('View Plans'),
      navigationTarget: 'Subscription',
      icon: 'star',
    },
  ];

  // Фильтруем только незавершенные шаги
  const incompleteSteps = disclaimers.filter(d => !d.isCompleted);

  // Если все шаги завершены, ничего не показываем
  if (incompleteSteps.length === 0) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      {incompleteSteps.map((disclaimer, index) => (
        <ContextBanner
          key={disclaimer.key}
          type={disclaimer.licenseStatus === 0 ? 'info' : 'warning'}
          icon={disclaimer.icon}
          message={disclaimer.getMessage ? disclaimer.getMessage() : disclaimer.message}
          actionText={disclaimer.getActionText ? disclaimer.getActionText() : disclaimer.actionText}
          onActionPress={() => onNavigate && onNavigate(disclaimer.navigationTarget)}
          style={index < incompleteSteps.length - 1 ? styles.bannerSpacing : null}
        />
      ))}
    </View>
  );
}

const styles = {
  container: {
    gap: 8,
  },
  bannerSpacing: {
    marginBottom: 8,
  },
};

