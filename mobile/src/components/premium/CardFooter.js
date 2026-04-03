import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import styles from '../../styles';

/**
 * Подвал Premium карточки
 * Часть дизайн-системы
 * 
 * @param {node} leftContent - контент слева
 * @param {node} rightContent - контент справа
 * @param {string} buttonText - текст кнопки (если rightContent не передан)
 * @param {function} onButtonPress - обработчик нажатия кнопки
 * @param {string} buttonIcon - иконка кнопки
 */
export default function CardFooter({
  leftContent,
  rightContent,
  buttonText,
  onButtonPress,
  buttonIcon = 'arrow-forward',
}) {
  return (
    <View style={localStyles.bottomSection}>
      {leftContent && <View style={localStyles.leftContent}>{leftContent}</View>}

      {rightContent ? (
        <View>{rightContent}</View>
      ) : buttonText ? (
        <TouchableOpacity
          style={localStyles.actionButton}
          activeOpacity={0.7}
          onPress={onButtonPress}>
          <Text style={localStyles.actionText}>{buttonText}</Text>
          {buttonIcon && (
            <Ionicons name={buttonIcon} size={14} color={styles.colors.primary} />
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const localStyles = StyleSheet.create({
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FAFBFC',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.04)',
  },
  leftContent: {
    flex: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: styles.colors.primary,
  },
});


