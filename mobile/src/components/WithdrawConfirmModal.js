import React from 'react';
import {Modal, View, Text, TouchableOpacity, StyleSheet, Dimensions} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {useTranslation} from 'react-i18next';

const {width} = Dimensions.get('window');

const WithdrawConfirmModal = ({visible, onConfirm, onCancel}) => {
  const {t} = useTranslation();

  if (!visible) {
    return null;
  }

  return (
    <Modal
      transparent={true}
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Иконка предупреждения */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={['#FEE2E2', '#FCA5A5']}
              style={styles.iconGradient}>
              <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
            </LinearGradient>
          </View>

          {/* Заголовок */}
          <Text style={styles.title}>{t('Withdraw response')}</Text>

          {/* Описание */}
          <Text style={styles.description}>
            {t('Are you sure you want to withdraw your response? Please note:')}
          </Text>

          {/* Список предупреждений */}
          <View style={styles.warningsList}>
            <WarningItem 
              icon="close-circle" 
              text={t('This action cannot be undone')} 
            />
            <WarningItem 
              icon="trending-down" 
              text={t('You may lose priority access to this order')} 
            />
            <WarningItem 
              icon="card" 
              text={t('If you already viewed customer contacts, charges may still apply according to your subscription plan')} 
            />
            <WarningItem 
              icon="lock-closed" 
              text={t('Future responses to this order may be limited')} 
            />
          </View>

          {/* Вопрос */}
          <Text style={styles.question}>{t('Proceed with withdrawal?')}</Text>

          {/* Кнопки */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onCancel}
              activeOpacity={0.8}>
              <Text style={styles.cancelButtonText}>{t('Cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={onConfirm}
              activeOpacity={0.8}>
              <LinearGradient
                colors={['#EF4444', '#DC2626']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={styles.confirmButtonGradient}>
                <Text style={styles.confirmButtonText}>{t('Withdraw')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const WarningItem = ({icon, text}) => (
  <View style={styles.warningItem}>
    <Ionicons name={icon} size={16} color="#EF4444" style={styles.warningIcon} />
    <Text style={styles.warningText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: width - 40,
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  warningsList: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  warningItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  warningIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#991B1B',
    lineHeight: 20,
  },
  question: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 24,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  confirmButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default WithdrawConfirmModal;

