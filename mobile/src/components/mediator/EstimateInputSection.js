import React from 'react';
import {View, TouchableOpacity, ActivityIndicator, TextInput} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Text from '../Text';

/**
 * EstimateInputSection - Секция ввода сметы с переключателем файл/ссылка
 * 
 * @param {number} executorId - ID исполнителя
 * @param {string} mode - режим: 'file' | 'link'
 * @param {string} amount - сумма сметы
 * @param {string} link - ссылка на смету
 * @param {object} file - локальный файл
 * @param {string} serverFile - URL файла с сервера
 * @param {function} onModeChange - изменение режима
 * @param {function} onAmountChange - изменение суммы
 * @param {function} onLinkChange - изменение ссылки
 * @param {function} onFilePick - выбор файла
 * @param {function} onFileView - просмотр файла
 * @param {boolean} autoSaving - идет автосохранение
 * @param {boolean} saved - сохранено
 * @param {function} t - функция переводов
 */
export default function EstimateInputSection({
  executorId,
  mode = 'file',
  amount = '',
  link = '',
  file = null,
  serverFile = null,
  onModeChange,
  onAmountChange,
  onLinkChange,
  onFilePick,
  onFileView,
  autoSaving = false,
  saved = false,
  t,
}) {
  const hasFile = !!file || !!serverFile;
  const hasLink = !!link;
  const fileName = file?.name || (serverFile ? 'estimate_file.pdf' : null);

  const formatAmountValue = (val) => {
    if (val === 0 || val === '0' || val === '0.00' || val === '') {
      return '';
    }
    return val.toString();
  };

  return (
    <View style={styles.container}>
      {/* Estimate Amount */}
      <View style={styles.amountSection}>
        <Text style={styles.label}>
          {t('Estimate Amount')}:
        </Text>
        <View style={styles.amountRow}>
          <View style={styles.amountInputContainer}>
            <TextInput
              style={styles.amountInput}
              value={formatAmountValue(amount)}
              onChangeText={onAmountChange}
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
            />
            <Text style={styles.currencySuffix}>AED</Text>
          </View>
          {(autoSaving || saved) && (
            <View style={styles.indicator}>
              {autoSaving ? (
                <ActivityIndicator size="small" color="#10B981" />
              ) : (
                <MaterialIcons name="check-circle" size={16} color="#10B981" />
              )}
            </View>
          )}
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Toggle File/Link */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            mode === 'file' && styles.toggleButtonActive,
          ]}
          onPress={() => onModeChange('file')}>
          <Ionicons
            name="document-attach"
            size={16}
            color={mode === 'file' ? '#FFFFFF' : '#6B7280'}
          />
          <Text
            style={[
              styles.toggleText,
              mode === 'file' && styles.toggleTextActive,
            ]}>
            {t('File')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleButton,
            mode === 'link' && styles.toggleButtonActive,
          ]}
          onPress={() => onModeChange('link')}>
          <Ionicons
            name="link"
            size={16}
            color={mode === 'link' ? '#FFFFFF' : '#6B7280'}
          />
          <Text
            style={[
              styles.toggleText,
              mode === 'link' && styles.toggleTextActive,
            ]}>
            {t('Link')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* File or Link Display */}
      {mode === 'link' ? (
        <View style={styles.linkSection}>
          <TextInput
            style={styles.linkInput}
            value={link}
            onChangeText={onLinkChange}
            placeholder={t('Estimate link')}
            placeholderTextColor="#9CA3AF"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {hasLink && (
            <TouchableOpacity
              style={styles.actionIcon}
              onPress={onFileView}>
              <Ionicons name="open-outline" size={18} color="#3B82F6" />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.fileSection}>
          {hasFile ? (
            <View style={styles.fileDisplay}>
              <View style={styles.fileInfo}>
                <Ionicons name="document-text" size={18} color="#3B82F6" />
                <Text style={styles.fileName} numberOfLines={1}>
                  {fileName}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.actionIcon}
                onPress={onFileView}>
                <Ionicons name="eye-outline" size={18} color="#3B82F6" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={onFilePick}>
              <Ionicons name="cloud-upload-outline" size={20} color="#3B82F6" />
              <Text style={styles.uploadText}>
                {t('Upload file')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = {
  container: {
    gap: 12,
  },
  amountSection: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amountInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  amountInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    padding: 0,
  },
  currencySuffix: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 4,
  },
  indicator: {
    width: 24,
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  toggleButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  linkSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fileSection: {
    gap: 8,
  },
  fileDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  fileInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fileName: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  actionIcon: {
    padding: 4,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#DBEAFE',
    borderStyle: 'dashed',
  },
  uploadText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
};

