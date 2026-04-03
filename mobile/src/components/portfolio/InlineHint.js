import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import PropTypes from 'prop-types';
import Text from '../Text';
import { useTranslation } from 'react-i18next';

/**
 * InlineHint - Короткая инлайн подсказка
 * 
 * Показывается прямо под полем ввода.
 * Краткий совет или напоминание.
 * Можно нажать для показа детальной подсказки (опционально).
 */
const InlineHint = ({
  icon = '💡',
  text,
  type = 'info',
  onPress,
}) => {
  const { t } = useTranslation();
  
  const containerStyle = [
    styles.container,
    type === 'info' && styles.infoContainer,
    type === 'success' && styles.successContainer,
    type === 'warning' && styles.warningContainer,
  ];

  const textStyle = [
    styles.text,
    type === 'info' && styles.infoText,
    type === 'success' && styles.successText,
    type === 'warning' && styles.warningText,
  ];

  const content = (
    <View style={containerStyle}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={textStyle}>{text}</Text>
      {onPress && (
        <Text style={styles.moreLink}>{t('More...')}</Text>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

InlineHint.propTypes = {
  icon: PropTypes.string,
  text: PropTypes.string.isRequired,
  type: PropTypes.oneOf(['info', 'success', 'warning']),
  onPress: PropTypes.func,
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 6,
    marginBottom: 12,
    borderWidth: 1,
  },
  infoContainer: {
    backgroundColor: '#F0F7FF',
    borderColor: '#3579F522',
  },
  successContainer: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B98122',
  },
  warningContainer: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D22',
  },
  icon: {
    fontSize: 15,
    marginRight: 8,
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  infoText: {
    color: '#1E40AF',
  },
  successText: {
    color: '#065F46',
  },
  warningText: {
    color: '#92400E',
  },
  moreLink: {
    fontSize: 13,
    color: '#3579F5',
    marginLeft: 4,
    textDecorationLine: 'underline',
  },
});

export default InlineHint;

