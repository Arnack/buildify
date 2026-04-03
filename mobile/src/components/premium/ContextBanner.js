import React, {useState} from 'react';
import {View, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * ContextBanner - Баннер с контекстными подсказками
 * 
 * @param {string} type - тип: 'info' | 'success' | 'warning' | 'tip' (default: 'info')
 * @param {string} icon - имя иконки Ionicons (опционально, есть дефолтные)
 * @param {string} iconColor - цвет иконки
 * @param {string} backgroundColor - цвет фона
 * @param {string} borderColor - цвет границы
 * @param {string} textColor - цвет текста
 * @param {string} message - текст сообщения
 * @param {boolean} dismissible - можно ли закрыть (default: false)
 * @param {function} onDismiss - обработчик закрытия
 * @param {string} actionText - текст кнопки действия (опционально)
 * @param {function} onActionPress - обработчик клика на кнопку действия
 * @param {object} style - дополнительные стили
 */
export default function ContextBanner({
  type = 'info',
  icon,
  iconColor,
  backgroundColor,
  borderColor,
  textColor,
  message,
  dismissible = false,
  onDismiss,
  actionText,
  onActionPress,
  style,
}) {
  const [visible, setVisible] = useState(true);

  // Предустановленные цветовые схемы
  const presets = {
    info: {
      backgroundColor: '#EFF6FF',
      borderColor: '#3B82F6',
      textColor: '#1E40AF',
      iconColor: '#3B82F6',
      icon: 'information-circle',
    },
    success: {
      backgroundColor: '#F0FDF4',
      borderColor: '#10B981',
      textColor: '#065F46',
      iconColor: '#10B981',
      icon: 'checkmark-circle',
    },
    warning: {
      backgroundColor: '#FEF3C7',
      borderColor: '#F59E0B',
      textColor: '#92400E',
      iconColor: '#F59E0B',
      icon: 'alert-circle',
    },
    tip: {
      backgroundColor: '#F5F3FF',
      borderColor: '#8B5CF6',
      textColor: '#5B21B6',
      iconColor: '#8B5CF6',
      icon: 'bulb',
    },
  };

  const preset = presets[type] || presets.info;

  const handleDismiss = () => {
    setVisible(false);
    if (onDismiss) onDismiss();
  };

  if (!visible) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: backgroundColor || preset.backgroundColor,
          borderLeftColor: borderColor || preset.borderColor,
        },
        style,
      ]}>
      <View style={styles.contentRow}>
        {/* Icon */}
        <Ionicons
          name={icon || preset.icon}
          size={20}
          color={iconColor || preset.iconColor}
          style={styles.icon}
        />

        {/* Message */}
        <Text
          style={[
            styles.message,
            {color: textColor || preset.textColor},
          ]}>
          {message}
        </Text>

        {/* Action Button */}
        {actionText && onActionPress && (
          <TouchableOpacity
            onPress={onActionPress}
            style={styles.actionButton}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Text
              style={[
                styles.actionText,
                {color: iconColor || preset.iconColor},
              ]}>
              {actionText}
            </Text>
          </TouchableOpacity>
        )}

        {/* Dismiss Button */}
        {dismissible && (
          <TouchableOpacity
            onPress={handleDismiss}
            style={styles.dismissButton}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Ionicons
              name="close"
              size={16}
              color="#9CA3AF"
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = {
  container: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 10,
    marginTop: 1,
  },
  message: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  actionButton: {
    marginLeft: 8,
    padding: 2,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  dismissButton: {
    marginLeft: 8,
    padding: 2,
  },
};

