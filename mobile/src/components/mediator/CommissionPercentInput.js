import React from 'react';
import {View, TextInput, StyleSheet, ActivityIndicator} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * CommissionPercentInput - Компактное поле ввода процента комиссии
 * Высота соответствует секции "Your Margin"
 * 
 * @param {string} label - подпись поля
 * @param {string} value - значение
 * @param {function} onChange - обработчик изменения
 * @param {boolean} required - обязательное поле
 * @param {boolean} autoSaving - идет автосохранение
 * @param {boolean} saved - сохранено
 * @param {function} t - функция переводов
 */
export default function CommissionPercentInput({
  label,
  value,
  onChange,
  required = false,
  autoSaving = false,
  saved = false,
  t,
}) {
  const [isFocused, setIsFocused] = React.useState(false);

  const getBorderColor = () => {
    if (isFocused || value) return '#3B82F6';
    return '#E5E7EB';
  };

  const getIconColor = () => {
    if (isFocused || value) return '#3B82F6';
    return '#9CA3AF';
  };

  return (
    <View style={styles.container}>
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
            backgroundColor: '#F9FAFB',
          },
          isFocused && styles.inputContainerFocused,
        ]}>
        {/* Left Icon */}
        <Ionicons
          name="calculator-outline"
          size={16}
          color={getIconColor()}
          style={styles.leftIcon}
        />

        {/* Text Input */}
        <TextInput
          style={styles.input}
          value={value?.toString() || ''}
          onChangeText={onChange}
          placeholder="0-100"
          placeholderTextColor="#9CA3AF"
          keyboardType="numeric"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />

        {/* Suffix */}
        {!autoSaving && !saved && (
          <Text style={styles.suffix}>%</Text>
        )}

        {/* Auto-saving Indicator */}
        {autoSaving && (
          <View style={styles.indicator}>
            <ActivityIndicator size="small" color="#10B981" />
          </View>
        )}

        {/* Saved Checkmark */}
        {saved && !autoSaving && (
          <View style={styles.indicator}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  required: {
    color: '#EF4444',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 36,
    backgroundColor: '#F9FAFB',
  },
  inputContainerFocused: {
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  leftIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  suffix: {
    fontSize: 16,
    fontWeight: '800',
    color: '#6B7280',
    marginLeft: 4,
  },
  indicator: {
    marginLeft: 8,
  },
});

