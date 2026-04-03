import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
} from 'react-native';
import PropTypes from 'prop-types';
import Text from '../Text';
import { useTranslation } from 'react-i18next';

/**
 * FieldTooltip - Модальная подсказка для поля ввода
 * 
 * Показывает детальную подсказку как правильно заполнить поле
 * с примерами хорошего и плохого заполнения
 */
const FieldTooltip = ({
  visible = false,
  title,
  description,
  example,
  badExample,
  onDismiss,
}) => {
  const { t } = useTranslation();
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modal}>
              <ScrollView 
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
              >
                {/* Заголовок */}
                <View style={styles.header}>
                  <Text style={styles.headerIcon}>💡</Text>
                  <Text style={styles.title}>{title}</Text>
                </View>

                {/* Описание */}
                <Text style={styles.description}>{description}</Text>

                {/* Хороший пример */}
                {example && (
                  <View style={styles.exampleBlock}>
                    <View style={styles.exampleHeader}>
                      <Text style={styles.exampleIcon}>✅</Text>
                      <Text style={styles.exampleTitle}>{t('Good example:')}</Text>
                    </View>
                    <Text style={styles.exampleText}>{example}</Text>
                  </View>
                )}

                {/* Плохой пример */}
                {badExample && (
                  <View style={[styles.exampleBlock, styles.badExampleBlock]}>
                    <View style={styles.exampleHeader}>
                      <Text style={styles.exampleIcon}>❌</Text>
                      <Text style={styles.badExampleTitle}>{t('Bad example:')}</Text>
                    </View>
                    <Text style={styles.badExampleText}>{badExample}</Text>
                  </View>
                )}

                {/* Кнопка закрытия */}
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={onDismiss}
                  activeOpacity={0.8}
                >
                  <Text style={styles.closeButtonText}>{t('Got it')}</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

FieldTooltip.propTypes = {
  visible: PropTypes.bool,
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  example: PropTypes.string,
  badExample: PropTypes.string,
  onDismiss: PropTypes.func.isRequired,
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    maxWidth: 400,
    width: '100%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333333',
    flex: 1,
  },
  description: {
    fontSize: 15,
    color: '#666666',
    lineHeight: 22,
    marginBottom: 20,
  },
  exampleBlock: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#28A745',
  },
  badExampleBlock: {
    backgroundColor: '#FFEBEE',
    borderLeftColor: '#DC3545',
  },
  exampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  exampleIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
  },
  badExampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#C62828',
  },
  exampleText: {
    fontSize: 14,
    color: '#2E7D32',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  badExampleText: {
    fontSize: 14,
    color: '#C62828',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  closeButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default FieldTooltip;

