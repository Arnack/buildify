import React from 'react';
import {View, TouchableOpacity, ActivityIndicator, TextInput} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {PremiumCard, CardContent, Avatar, ActionButton} from '../premium';
import Text from '../Text';

// Local formatPrice function
const formatPrice = (amount) => {
  if (!amount || amount === 0) return '0 AED';
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return '0 AED';
  return `${new Intl.NumberFormat('en-US').format(numericAmount)} AED`;
};

/**
 * ExecutorCompactCard - Компактная карточка исполнителя для выбора
 * 
 * @param {object} executor - объект исполнителя
 * @param {object} localValues - локальные значения (estimate_amount, estimate_link)
 * @param {string} estimateMode - режим: 'file' | 'link'
 * @param {object} localFile - локальный файл
 * @param {boolean} autoSaving - идет автосохранение
 * @param {boolean} saved - сохранено
 * @param {function} onSelect - выбрать исполнителя
 * @param {function} onDelete - удалить исполнителя
 * @param {function} onAmountChange - изменение суммы
 * @param {function} onLinkChange - изменение ссылки
 * @param {function} onFilePick - выбор файла
 * @param {function} onFileView - просмотр файла
 * @param {function} onToggleMode - переключение режима file/link
 * @param {function} getAvatarUrl - получение URL аватара
 * @param {function} t - функция переводов
 * @param {number} index - индекс для анимации
 */
export default function ExecutorCompactCard({
  executor,
  localValues,
  estimateMode = 'file',
  localFile,
  autoSaving = false,
  saved = false,
  onSelect,
  onDelete,
  onAmountChange,
  onLinkChange,
  onFilePick,
  onFileView,
  onToggleMode,
  getAvatarUrl,
  t,
  index = 0,
}) {
  const estimateAmount = localValues?.estimate_amount || executor.estimate_amount || '';
  const estimateLink = localValues?.estimate_link || executor.estimate_link || '';
  
  // Check if estimate amount is valid for selection
  const canSelect = estimateAmount && parseFloat(estimateAmount) > 0;
  const fileName = localValues?.selected_file_name || localFile?.name;
  const hasFile = !!fileName || !!executor.estimate_file_url;
  const hasLink = !!estimateLink;

  const getAvatarSource = () => {
    if (executor.avatar && getAvatarUrl) {
      return {uri: getAvatarUrl(executor.avatar)};
    }
    return null;
  };

  const formatAmountValue = (val) => {
    if (val === 0 || val === '0' || val === '0.00' || val === '') {
      return '';
    }
    return val.toString();
  };

  return (
    <PremiumCard
      style={styles.card}
      index={index}>
      <CardContent style={styles.content}>
        {/* Delete Button */}
        {onDelete && (
          <TouchableOpacity
            onPress={onDelete}
            style={styles.deleteButton}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Ionicons name="close" size={20} color="#EF4444" />
          </TouchableOpacity>
        )}

        {/* Executor Info */}
        <View style={styles.executorInfo}>
          {/* Avatar */}
          <Avatar
            source={getAvatarSource()}
            size={56}
            iconName="person"
            backgroundColor="#E5E7EB"
          />

          <View style={styles.executorDetails}>
            {/* Company Name */}
            <Text style={styles.companyName} numberOfLines={2}>
              {executor.company_name}
            </Text>

            {/* Stats */}
            <View style={styles.statsRow}>
              {/* Rating */}
              <View style={styles.stat}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <Text style={styles.statText}>
                  {(executor.average_rating || executor.executor_rating || 0).toFixed(1)}
                </Text>
                <Text style={styles.statSubtext}>
                  ({executor.reviews_count || 0})
                </Text>
              </View>
            </View>

            {/* Phone */}
            <View style={styles.phoneRow}>
              <Ionicons name="call" size={12} color="#6B7280" />
              <Text style={styles.phoneText} numberOfLines={1}>
                {executor.phone}
              </Text>
            </View>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Estimate Amount Input */}
        <View style={styles.estimateRow}>
          <Text style={styles.estimateLabel}>
            {t('Estimate')}:
          </Text>
          <View style={styles.estimateInputWrapper}>
            <View style={styles.estimateInputContainer}>
              <Text style={styles.currencySymbol}>~</Text>
              <TextInput
                value={formatAmountValue(estimateAmount)}
                onChangeText={onAmountChange}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                style={styles.estimateInput}
              />
              <Text style={styles.currencySuffix}>AED</Text>
            </View>
            {/* Save Indicator */}
            {(autoSaving || saved) && (
              <View style={styles.saveIndicator}>
                {autoSaving ? (
                  <ActivityIndicator size="small" color="#10B981" />
                ) : (
                  <MaterialIcons name="check-circle" size={16} color="#10B981" />
                )}
              </View>
            )}
          </View>
        </View>

        {/* Toggle File/Link */}
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              estimateMode === 'file' && styles.toggleButtonActive,
            ]}
            onPress={() => onToggleMode('file')}>
            <Ionicons
              name="document-attach"
              size={14}
              color={estimateMode === 'file' ? '#FFFFFF' : '#6B7280'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              estimateMode === 'link' && styles.toggleButtonActive,
            ]}
            onPress={() => onToggleMode('link')}>
            <Ionicons
              name="link"
              size={14}
              color={estimateMode === 'link' ? '#FFFFFF' : '#6B7280'}
            />
          </TouchableOpacity>
        </View>

        {/* File/Link Section */}
        {estimateMode === 'link' ? (
          <View style={styles.linkSection}>
            <View style={styles.linkInputWrapper}>
              <TextInput
                value={estimateLink}
                onChangeText={onLinkChange}
                placeholder="example.com/estimate.pdf"
                placeholderTextColor="#9CA3AF"
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.linkInput}
              />
            </View>
            {hasLink && (
              <TouchableOpacity
                style={styles.linkIcon}
                onPress={() => onFileView && onFileView()}>
                <Ionicons name="open-outline" size={18} color="#3B82F6" />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <TouchableOpacity
            style={styles.fileButton}
            onPress={onFilePick}>
            <Ionicons
              name={hasFile ? 'document-text' : 'cloud-upload-outline'}
              size={16}
              color="#3B82F6"
            />
            <Text style={styles.fileText} numberOfLines={1}>
              {fileName || (executor.estimate_file_url ? 'estimate_file.pdf' : t('Upload file'))}
            </Text>
            {hasFile && (
              <TouchableOpacity
                style={styles.fileViewIcon}
                onPress={() => onFileView && onFileView()}>
                <Ionicons name="eye-outline" size={16} color="#3B82F6" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        )}

        {/* Divider */}
        <View style={styles.divider} />

        {/* Select Button */}
        <View style={styles.selectButtonContainer}>
          <ActionButton
            title={t('Select as Approved')}
            icon="checkmark-circle"
            variant="success"
            size="medium"
            fullWidth
            onPress={onSelect}
            disabled={!canSelect}
          />
        </View>
      </CardContent>
    </PremiumCard>
  );
}

const styles = {
  card: {
    marginBottom: 12,
  },
  content: {
    padding: 10,
    position: 'relative',
  },
  deleteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    shadowColor: '#EF4444',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  executorInfo: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 8,
    alignItems: 'center',
  },
  executorDetails: {
    flex: 1,
  },
  companyName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 20,
    marginBottom: 3,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  statSubtext: {
    fontSize: 11,
    color: '#6B7280',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  phoneText: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  estimateRow: {
    marginBottom: 8,
  },
  estimateLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  estimateInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  estimateInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  currencySymbol: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 4,
  },
  estimateInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: 'transparent',
    padding: 0,
  },
  currencySuffix: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 4,
  },
  saveIndicator: {
    width: 24,
    alignItems: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  linkSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  linkInputWrapper: {
    flex: 1,
  },
  linkInput: {
    width: '100%',
    fontSize: 13,
    color: '#111827',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  linkIcon: {
    padding: 8,
  },
  fileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  fileText: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  fileViewIcon: {
    padding: 4,
  },
  selectButtonContainer: {
    marginVertical: 8,
  },
};

