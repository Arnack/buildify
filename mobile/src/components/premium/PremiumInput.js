import React, {useState} from 'react';
import {View, TextInput, ActivityIndicator} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * PremiumInput - Улучшенное премиум текстовое поле
 * 
 * @param {string} label - подпись поля
 * @param {string} icon - имя иконки Ionicons
 * @param {string|number} value - значение
 * @param {function} onChange - обработчик изменения
 * @param {string} placeholder - placeholder
 * @param {string} keyboardType - тип клавиатуры
 * @param {boolean} required - обязательное поле (показывать *)
 * @param {string} suffix - суффикс (%, AED)
 * @param {boolean} autoSaving - показывать spinner сохранения
 * @param {boolean} saved - показывать галочку "сохранено"
 * @param {string} error - текст ошибки
 * @param {string} hint - подсказка снизу
 * @param {boolean} disabled - отключено
 * @param {boolean} multiline - многострочное
 * @param {number} numberOfLines - количество строк для multiline
 * @param {object} style - дополнительные стили контейнера
 * @param {object} inputStyle - стили инпута
 * @param {object} inputContainerStyle - стили контейнера инпута
 */
export default function PremiumInput({
  label,
  icon,
  value,
  onChange,
  placeholder,
  keyboardType,
  required = false,
  suffix,
  autoSaving = false,
  saved = false,
  error,
  hint,
  disabled = false,
  multiline = false,
  numberOfLines = 1,
  style,
  inputStyle,
  inputContainerStyle,
  ...rest
}) {
  const [isFocused, setIsFocused] = useState(false);

  // Определяем цвет границы
  const getBorderColor = () => {
    if (error) return '#EF4444';
    if (isFocused) return '#3B82F6';
    if (value) return '#3B82F6';
    return '#E5E7EB';
  };

  // Определяем цвет иконки
  const getIconColor = () => {
    if (error) return '#EF4444';
    if (isFocused || value) return '#3B82F6';
    return '#9CA3AF';
  };

  return (
    <View style={[styles.container, style]}>
      {/* Label */}
      {label && (
        <Text style={styles.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}

      {/* Input Container */}
      <View
        style={[
          styles.inputContainer,
          {
            borderColor: getBorderColor(),
            backgroundColor: disabled ? '#F3F4F6' : '#F9FAFB',
            opacity: disabled ? 0.6 : 1,
            minHeight: multiline ? 80 : 48,
          },
          isFocused && styles.inputContainerFocused,
          inputContainerStyle,
        ]}>
        {/* Left Icon */}
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={getIconColor()}
            style={styles.leftIcon}
          />
        )}

        {/* Text Input */}
        <TextInput
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            inputStyle,
          ]}
          value={value?.toString() || ''}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          keyboardType={keyboardType}
          editable={!disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          textAlignVertical={multiline ? 'top' : 'center'}
          {...rest}
        />

        {/* Suffix */}
        {suffix && !autoSaving && !saved && !error && (
          <Text style={styles.suffix}>{suffix}</Text>
        )}

        {/* Auto-saving Indicator */}
        {autoSaving && (
          <ActivityIndicator
            size="small"
            color="#10B981"
            style={styles.indicator}
          />
        )}

        {/* Saved Checkmark */}
        {saved && !autoSaving && (
          <Ionicons
            name="checkmark-circle"
            size={18}
            color="#10B981"
            style={styles.indicator}
          />
        )}

        {/* Error Icon */}
        {error && (
          <Ionicons
            name="alert-circle"
            size={18}
            color="#EF4444"
            style={styles.indicator}
          />
        )}
      </View>

      {/* Error Message */}
      {error && (
        <Text style={styles.errorText}>
          {error}
        </Text>
      )}

      {/* Hint */}
      {hint && !error && (
        <Text style={styles.hintText}>
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = {
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  inputContainerFocused: {
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    paddingVertical: 10,
    paddingHorizontal: 0,
  },
  inputMultiline: {
    paddingTop: 10,
    paddingBottom: 10,
  },
  suffix: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 4,
  },
  indicator: {
    marginLeft: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 6,
    marginLeft: 4,
  },
  hintText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 6,
    marginLeft: 4,
  },
};

