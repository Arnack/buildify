/**
 * RTL (Right-to-Left) утилиты для поддержки арабского языка
 */

import {I18nManager} from 'react-native';
import i18n from '../lang/i18n';

/**
 * Проверяет, включен ли RTL режим
 */
export const isRTL = () => {
  return I18nManager.isRTL;
};

/**
 * Проверяет, является ли текущий язык арабским
 */
export const isArabic = () => {
  return i18n.language?.startsWith('ar');
};

/**
 * Адаптирует направление для flex
 * @param {string} direction - 'row' или 'row-reverse'
 */
export const flexDirection = (direction = 'row') => {
  if (!isRTL()) return direction;
  
  if (direction === 'row') return 'row-reverse';
  if (direction === 'row-reverse') return 'row';
  return direction;
};

/**
 * Адаптирует margin/padding для RTL
 * @param {number} left
 * @param {number} right
 * @returns {object} {marginLeft, marginRight} или {paddingLeft, paddingRight}
 */
export const rtlMargin = (left = 0, right = 0) => {
  if (!isRTL()) {
    return {
      marginLeft: left,
      marginRight: right,
    };
  }
  return {
    marginLeft: right,
    marginRight: left,
  };
};

export const rtlPadding = (left = 0, right = 0) => {
  if (!isRTL()) {
    return {
      paddingLeft: left,
      paddingRight: right,
    };
  }
  return {
    paddingLeft: right,
    paddingRight: left,
  };
};

/**
 * Адаптирует textAlign для RTL
 * @param {string} align - 'left', 'right', 'center'
 */
export const textAlign = (align = 'left') => {
  if (!isRTL() || align === 'center') return align;
  
  if (align === 'left') return 'right';
  if (align === 'right') return 'left';
  return align;
};

/**
 * Адаптирует позиционирование для RTL
 */
export const rtlPosition = (left, right) => {
  if (!isRTL()) {
    return {left, right};
  }
  return {
    left: right,
    right: left,
  };
};

/**
 * Возвращает направление для transform
 */
export const rtlTransform = (value) => {
  return isRTL() ? -value : value;
};

export default {
  isRTL,
  isArabic,
  flexDirection,
  rtlMargin,
  rtlPadding,
  textAlign,
  rtlPosition,
  rtlTransform,
};

