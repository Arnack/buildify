import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';
import StatusBadge from '../premium/StatusBadge';
import ActionButton from '../premium/ActionButton';
import EmptyState from '../premium/EmptyState';

/**
 * InvoiceStatusCard - отображение статуса инвойса
 * 
 * @param {Object} invoice - объект инвойса
 * @param {Function} onSend - отправить инвойс
 * @param {Function} onDownload - скачать PDF
 * @param {Function} onEdit - редактировать (для draft)
 * @param {Function} onResend - переотправить (для sent)
 * @param {Function} onGenerate - сгенерировать (если нет инвойса)
 * @param {boolean} loading - загрузка
 */
export default function InvoiceStatusCard({
  invoice = null,
  onSend,
  onDownload,
  onEdit,
  onResend,
  onGenerate,
  loading = false,
  t = (key) => key,
}) {
  // Нет инвойса
  if (!invoice) {
    return (
      <PremiumCard>
        <CardContent>
          <EmptyState
            icon="document-text-outline"
            iconSize={60}
            iconColor="#D1D5DB"
            title={t('No invoice yet')}
            message={t('Create an invoice to send to the customer')}
            actionText={t('Generate Invoice')}
            actionIcon="add-circle"
            onActionPress={onGenerate}
            compact
          />
        </CardContent>
      </PremiumCard>
    );
  }

  const isDraft = invoice.status === 'draft';
  const isSent = invoice.status === 'sent' || invoice.sent_at;

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB').replace(/\//g, '.');
  };

  return (
    <PremiumCard>
      <CardContent>
        {/* Header with Status Badge */}
        <View style={styles.header}>
          <StatusBadge
            label={isDraft ? t('Draft') : isSent ? t('Sent') : invoice.status}
            variant={isDraft ? 'warning' : isSent ? 'info' : 'default'}
            icon={isDraft ? 'document-outline' : 'checkmark-circle'}
          />
        </View>

        {/* Invoice Info */}
        <View style={styles.invoiceInfo}>
          <View style={styles.invoiceRow}>
            <Ionicons name="document-text" size={24} color="#3B82F6" />
            <View style={styles.invoiceDetails}>
              <Text style={styles.invoiceNumber}>
                {t('Invoice')} #{invoice.invoice_number}
              </Text>
              <Text style={styles.invoiceDate}>
                {t('Created')}: {formatDate(invoice.created_at)}
              </Text>
              {isSent && invoice.sent_at && (
                <Text style={styles.invoiceSent}>
                  {t('Sent')}: {formatDate(invoice.sent_at)}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {isDraft && (
            <>
              <ActionButton
                title={t('Send to Customer')}
                icon="mail"
                variant="primary"
                size="medium"
                onPress={onSend}
                loading={loading}
                fullWidth
              />
              <View style={styles.actionRow}>
                <ActionButton
                  title={t('Download PDF')}
                  icon="download"
                  variant="secondary"
                  size="medium"
                  onPress={onDownload}
                  loading={loading}
                  flex={1}
                />
                {onEdit && (
                  <ActionButton
                    title={t('Edit')}
                    icon="pencil"
                    variant="ghost"
                    size="medium"
                    onPress={onEdit}
                    flex={1}
                  />
                )}
              </View>
            </>
          )}

          {isSent && (
            <View style={styles.actionRow}>
              {onResend && (
                <ActionButton
                  title={t('Resend')}
                  icon="refresh"
                  variant="secondary"
                  size="medium"
                  onPress={onResend}
                  loading={loading}
                  flex={1}
                />
              )}
              <ActionButton
                title={t('Download PDF')}
                icon="download"
                variant="secondary"
                size="medium"
                onPress={onDownload}
                loading={loading}
                flex={1}
              />
            </View>
          )}
        </View>
      </CardContent>
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 16,
  },
  invoiceInfo: {
    marginBottom: 16,
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  invoiceDetails: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  invoiceDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  invoiceSent: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '500',
    marginTop: 2,
  },
  actions: {
    gap: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
});








