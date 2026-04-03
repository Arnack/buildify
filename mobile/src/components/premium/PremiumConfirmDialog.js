import React from 'react';
import PremiumDialog from './PremiumDialog';

/**
 * Premium Confirm Dialog - Диалог подтверждения
 * 
 * Используется для Yes/No, OK/Cancel вопросов
 */
const PremiumConfirmDialog = ({
  visible = false,
  title,
  message,
  icon = 'help-circle',
  iconColor = '#3B82F6',
  iconBgColor = '#EFF6FF',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  confirmStyle = 'primary', // 'primary' | 'danger' | 'success'
  dismissable = true,
}) => {
  const buttons = [
    {
      text: cancelText,
      onPress: onCancel,
      style: 'secondary',
    },
    {
      text: confirmText,
      onPress: onConfirm,
      style: confirmStyle,
    },
  ];

  return (
    <PremiumDialog
      visible={visible}
      title={title}
      message={message}
      icon={icon}
      iconColor={iconColor}
      iconBgColor={iconBgColor}
      buttons={buttons}
      onDismiss={onCancel}
      dismissable={dismissable}
    />
  );
};

export default PremiumConfirmDialog;


