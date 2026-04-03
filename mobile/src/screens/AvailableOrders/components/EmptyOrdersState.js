import React from 'react';
import {useTranslation} from 'react-i18next';
import {useNavigation} from '@react-navigation/native';
import EmptyState from '../../../components/premium/EmptyState';

/**
 * Пустое состояние когда нет доступных заказов
 * Использует премиум компонент EmptyState из дизайн-системы
 * 
 * @param {string} mode - Режим: 'available' | 'responses' | 'inWork'
 * @param {function} onAction - Callback при нажатии на кнопку действия
 */
const EmptyOrdersState = ({mode = 'available', onAction, style}) => {
  const {t} = useTranslation();
  const navigation = useNavigation();

  const handleEditSettings = () => {
    // Переходим на главную страницу и открываем шторку выбора направления
    navigation.navigate('Home', {openLicenseSheet: true});
  };

  // Конфигурация для разных режимов
  const config = {
    available: {
      icon: 'file-tray-outline',
      title: t('availableOrders.empty.title'),
      message: t('availableOrders.empty.description'),
      actionText: t('availableOrders.empty.actionButton'),
      actionIcon: 'settings-outline',
      onActionPress: handleEditSettings,
    },
    responses: {
      icon: 'search',
      title: t('myOrders.responses.empty.title'),
      message: t('myOrders.responses.empty.desc'),
      actionText: t('myOrders.responses.empty.action'),
      actionIcon: 'add-circle-outline',
      onActionPress: onAction || (() => navigation.navigate('AvailableOrders')),
    },
    inWork: {
      icon: 'clipboard-outline',
      title: t('myOrders.inWork.empty.title'),
      message: t('myOrders.inWork.empty.desc'),
      actionText: t('myOrders.inWork.empty.action'),
      actionIcon: 'list-outline',
      onActionPress: onAction || (() => {}),
    },
  };

  const currentConfig = config[mode] || config.available;

  return (
    <EmptyState
      icon={currentConfig.icon}
      iconColor="#D1D5DB"
      iconSize={64}
      title={currentConfig.title}
      message={currentConfig.message}
      actionText={currentConfig.actionText}
      actionIcon={currentConfig.actionIcon}
      onActionPress={currentConfig.onActionPress}
      style={style}
    />
  );
};

export default EmptyOrdersState;
