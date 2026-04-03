import React from 'react';
import PremiumDialog from './PremiumDialog';

/**
 * Premium Alert Dialog - Диалог уведомления
 * 
 * Используется для информационных сообщений с одной кнопкой OK
 */
const PremiumAlertDialog = ({
  visible = false,
  title,
  message,
  icon = 'information-circle',
  iconColor = '#3B82F6',
  iconBgColor = '#EFF6FF',
  buttonText = 'OK',
  onPress,
  onDismiss,
  buttonStyle = 'primary', // 'primary' | 'danger' | 'success'
  dismissable = true,
}) => {
  // Используем onDismiss если передан, иначе onPress
  const handleAction = onDismiss || onPress;
  
  const buttons = [
    {
      text: buttonText,
      onPress: handleAction,
      style: buttonStyle,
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
      onDismiss={handleAction}
      dismissable={dismissable}
    />
  );
};

export default PremiumAlertDialog;


