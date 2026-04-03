import React from 'react';
import {StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import HelpTooltip from '../HelpTooltip';

/**
 * Заголовок Premium карточки с градиентным фоном
 * Часть дизайн-системы
 * 
 * @param {string} title - заголовок
 * @param {string} subtitle - подзаголовок (опционально)
 * @param {number} numberOfLines - максимальное количество строк
 * @param {array} gradient - массив цветов для градиента
 * @param {object} helpTooltip - объект с данными для подсказки {title, content, examples}
 */
export default function CardTitle({
  title,
  subtitle,
  numberOfLines = 1,
  gradient = ['#F3F4F6', '#FFFFFF'],
  helpTooltip,
}) {
  if (!title) return null;

  return (
    <LinearGradient
      colors={gradient}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 0}}
      style={localStyles.titleBar}>
      <View style={localStyles.titleContainer}>
        <View style={{flex: 1}}>
          <Text style={localStyles.title} numberOfLines={numberOfLines}>
            {title}
          </Text>
          {subtitle && (
            <Text style={localStyles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {helpTooltip && (
          <HelpTooltip
            title={helpTooltip.title}
            content={helpTooltip.content}
            examples={helpTooltip.examples}
          />
        )}
      </View>
    </LinearGradient>
  );
}

const localStyles = StyleSheet.create({
  titleBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    color: '#9CA3AF',
    marginTop: 2,
  },
});


