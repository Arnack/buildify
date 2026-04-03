import React from 'react';
import {View, TouchableOpacity, Linking, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';
import Avatar from '../premium/Avatar';
import config from '../../config';
import Text from '../Text';

// Local formatPrice function
const formatPrice = (amount) => {
  if (!amount || amount === 0) return '0 AED';
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return '0 AED';
  return `${new Intl.NumberFormat('en-US').format(numericAmount)} AED`;
};

/**
 * SelectedExecutorCard - Карточка выбранного исполнителя
 * 
 * @param {object} executor - объект исполнителя
 * @param {object} localValues - локальные значения (estimate_amount, estimate_link)
 * @param {string} estimateMode - режим: 'file' | 'link'
 * @param {object} localFile - локальный файл
 * @param {function} onUnselect - обработчик снятия выбора
 * @param {function} onViewProfile - переход в профиль
 * @param {function} onViewEstimate - просмотр сметы
 * @param {function} onCall - позвонить
 * @param {function} getAvatarUrl - получение URL аватара
 * @param {function} t - функция переводов
 */
export default function SelectedExecutorCard({
  executor,
  localValues,
  estimateMode,
  localFile,
  onUnselect,
  onViewProfile,
  onViewEstimate,
  onCall,
  getAvatarUrl,
  t,
}) {
  const estimateAmount = localValues?.estimate_amount || executor.estimate_amount || 0;
  const estimateLink = localValues?.estimate_link || executor.estimate_link;
  const fileName = localValues?.selected_file_name || localFile?.name;
  const hasFile = !!fileName || !!executor.estimate_file_url;
  const hasLink = !!estimateLink;

  const getAvatarSource = () => {
    if (executor.avatar && getAvatarUrl) {
      return {uri: getAvatarUrl(executor.avatar)};
    }
    return null;
  };

  return (
    <PremiumCard
      style={styles.card}>
      <CardContent style={styles.content}>
        {/* Header: Selected Badge + Unselect Button */}
        <View style={styles.header}>
          <View style={styles.selectedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#059669" />
            <Text style={styles.selectedBadgeText}>
              {t('SELECTED')}
            </Text>
          </View>

          {/* Unselect Button */}
          <TouchableOpacity
            onPress={onUnselect}
            style={styles.unselectButton}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Ionicons name="close" size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>

        {/* Executor Info */}
        <View style={styles.executorInfo}>
          {/* Avatar */}
          <Avatar
            source={getAvatarSource()}
            size={80}
            iconName="person"
            iconColor="#10B981"
            backgroundColor="#D1FAE5"
            borderWidth={3}
            borderColor="#10B981"
          />

          <View style={styles.executorDetails}>
            {/* Company Name */}
            <Text style={styles.companyName} numberOfLines={2}>
              {executor.company_name}
            </Text>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              {/* Rating */}
              <View style={styles.stat}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.statText}>
                  {(executor.average_rating || executor.executor_rating || 0).toFixed(1)}
                </Text>
                <Text style={styles.statSubtext}>
                  ({executor.reviews_count || 0})
                </Text>
              </View>

              {/* Separator */}
              <Text style={styles.separator}>•</Text>

              {/* Orders */}
              <View style={styles.stat}>
                <Ionicons name="checkmark-done-circle" size={14} color="#10B981" />
                <Text style={styles.statText}>
                  {executor.orders_count || 0} {t('orders')}
                </Text>
              </View>
            </View>

            {/* Phone */}
            <TouchableOpacity
              onPress={() => {
                if (onCall) onCall();
                else Linking.openURL(`tel:${executor.phone}`);
              }}
              style={styles.phoneRow}>
              <View style={styles.phoneIcon}>
                <Ionicons name="call" size={14} color="#059669" />
              </View>
              <Text style={styles.phoneText}>
                {executor.phone}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Estimate Amount */}
        <View style={styles.estimateSection}>
          <View style={styles.estimateLabelRow}>
            <Ionicons name="document-text-outline" size={16} color="#059669" />
            <Text style={styles.estimateLabel}>
              {t('Estimate Amount')}:
            </Text>
          </View>
          <Text 
            style={styles.estimateAmount}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.7}>
            {formatPrice(parseFloat(estimateAmount) || 0)}
          </Text>
        </View>

        {/* File/Link Display */}
        {(hasFile || hasLink) && (
          <View style={styles.fileSection}>
            {/* Link */}
            {hasLink && (
              <View style={[styles.fileRow, hasFile && {marginBottom: 6}]}>
                <Ionicons name="link" size={16} color="#3B82F6" />
                <Text style={styles.fileName} numberOfLines={1}>
                  {estimateLink}
                </Text>
              </View>
            )}
            {/* File */}
            {hasFile && (
              <View style={styles.fileRow}>
                <Ionicons name="document-text" size={16} color="#3B82F6" />
                <Text style={styles.fileName} numberOfLines={1}>
                  {fileName || t('estimate_file.pdf')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          {/* View Profile */}
          {executor.user_id && (
            <TouchableOpacity
              onPress={onViewProfile}
              style={[styles.actionButton, styles.actionButtonPrimary]}>
              <Ionicons name="person-circle-outline" size={18} color="#3B82F6" />
              <Text style={styles.actionButtonPrimaryText}>
                {t('View Profile')}
              </Text>
            </TouchableOpacity>
          )}

          {/* View Link */}
          {hasLink && (
            <TouchableOpacity
              onPress={() => onViewEstimate('link')}
              style={[styles.actionButton, styles.actionButtonPrimary]}>
              <Ionicons name="link" size={18} color="#3B82F6" />
              <Text style={styles.actionButtonPrimaryText}>
                {t('View link')}
              </Text>
            </TouchableOpacity>
          )}

          {/* View File */}
          {hasFile && (
            <TouchableOpacity
              onPress={() => onViewEstimate('file')}
              style={[styles.actionButton, styles.actionButtonPrimary]}>
              <Ionicons name="document-text-outline" size={18} color="#3B82F6" />
              <Text style={styles.actionButtonPrimaryText}>
                {t('View file')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </CardContent>
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    marginBottom: 16,
  },
  content: {
    padding: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#6EE7B7',
  },
  selectedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  unselectButton: {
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
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  executorInfo: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  executorDetails: {
    flex: 1,
  },
  companyName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#065F46',
    lineHeight: 20,
    marginBottom: 3,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  statSubtext: {
    fontSize: 12,
    color: '#6B7280',
  },
  separator: {
    fontSize: 14,
    color: '#D1D5DB',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  phoneIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  phoneText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#047857',
    textDecorationLine: 'underline',
  },
  divider: {
    height: 1,
    backgroundColor: '#D1FAE5',
    marginVertical: 8,
  },
  estimateSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 8,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#D1FAE5',
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  estimateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  estimateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  estimateAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.3,
    lineHeight: 26,
  },
  fileSection: {
    marginBottom: 8,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  fileName: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  actionButtonPrimary: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DBEAFE',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  actionButtonPrimaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B82F6',
  },
});

