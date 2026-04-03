import React, { useMemo } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PropTypes from 'prop-types';
import Text from '../Text';
import { useTranslation } from 'react-i18next';

/**
 * QualityChecklist - Чеклист качества портфолио
 * 
 * Показывается перед публикацией проекта.
 * Проверяет соответствие критериям качества.
 * Блокирует публикацию если не выполнены обязательные критерии.
 */
const QualityChecklist = ({
  visible = false,
  portfolio = {},
  onPublish,
  onContinueEditing,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  
  // Проверка критериев
  const checks = useMemo(() => {
    const { name = '', description = '', photos = [] } = portfolio;
    
    const getPhotoText = (count) => {
      if (count === 1) return t('photo');
      if (count < 5) return t('photos');
      return t('photos_many');
    };
    
    return {
      // Обязательные (блокирующие)
      required: [
        {
          check: photos.length >= 1,
          text: `${t('Uploaded')} ${photos.length} ${getPhotoText(photos.length)}`,
          icon: photos.length >= 1 ? '✅' : '❌',
        },
        {
          check: name.length >= 10,
          text: `${t('Title')} ${name.length >= 10 ? t('is detailed') : t('too short')} (${name.length} ${t('characters')})`,
          icon: name.length >= 10 ? '✅' : '❌',
        },
        {
          check: description.length >= 30,
          text: `${t('Description')} ${description.length >= 30 ? t('is detailed') : t('too short')} (${description.length} ${t('characters')})`,
          icon: description.length >= 30 ? '✅' : '❌',
        },
      ],
      // Рекомендуемые (не блокирующие)
      recommended: [
        {
          check: photos.length >= 5,
          text: photos.length >= 5 
            ? `${t('Excellent!')} ${photos.length} ${getPhotoText(photos.length)}` 
            : `${t('Recommended: add')} ${5 - photos.length} ${t('more photos')}`,
          icon: photos.length >= 5 ? '⭐' : '💡',
        },
        {
          check: name.length >= 20,
          text: name.length >= 20
            ? t('Title is very detailed')
            : t('Recommended: make title more detailed'),
          icon: name.length >= 20 ? '⭐' : '💡',
        },
        {
          check: description.length >= 50,
          text: description.length >= 50
            ? t('Description is detailed')
            : t('Recommended: add details to description'),
          icon: description.length >= 50 ? '⭐' : '💡',
        },
      ],
    };
  }, [portfolio, t]);

  // Расчет качества (0-100)
  const quality = useMemo(() => {
    const { name = '', description = '', photos = [] } = portfolio;
    
    let score = 0;
    if (photos.length >= 1) score += 20;
    if (photos.length >= 5) score += 20;
    if (photos.length >= 7) score += 10;
    if (name.length >= 20) score += 20;
    if (description.length >= 50) score += 20;
    if (description.length >= 100) score += 10;
    
    return Math.min(100, score);
  }, [portfolio]);

  // Все обязательные критерии выполнены?
  const canPublish = useMemo(() => {
    return checks.required.every(item => item.check);
  }, [checks]);

  // Цвет прогресс бара
  const progressColor = useMemo(() => {
    if (quality >= 80) return '#28A745';
    if (quality >= 50) return '#FFC107';
    return '#DC3545';
  }, [quality]);

  // Сообщение
  const getMessage = () => {
    if (quality >= 80) {
      return {
        text: t('Portfolio looks great! Clients will appreciate this 👍'),
        color: '#28A745',
      };
    }
    if (quality >= 50) {
      return {
        text: t('Good, but can be improved for better effect'),
        color: '#FF8C00',
      };
    }
    return {
      text: t('Minimum requirements met, but recommend improving'),
      color: '#666666',
    };
  };

  const message = getMessage();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onContinueEditing}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.safeArea}>
            {/* Заголовок */}
            <View style={styles.header}>
              <Text style={styles.title}>{t('Portfolio quality check')}</Text>
            </View>

            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
            {/* Обязательные критерии */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('Required:')}</Text>
              {checks.required.map((item, index) => (
                <View key={index} style={styles.checkItem}>
                  <Text style={styles.checkIcon}>{item.icon}</Text>
                  <Text style={[
                    styles.checkText,
                    !item.check && styles.checkTextFailed
                  ]}>
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>

            {/* Рекомендуемые */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('Recommendations:')}</Text>
              {checks.recommended.map((item, index) => (
                <View key={index} style={styles.checkItem}>
                  <Text style={styles.checkIcon}>{item.icon}</Text>
                  <Text style={styles.checkText}>{item.text}</Text>
                </View>
              ))}
            </View>

            {/* Качество */}
            <View style={styles.qualitySection}>
              <View style={styles.qualityHeader}>
                <Text style={styles.qualityLabel}>{t('Quality:')}</Text>
                <Text style={[styles.qualityValue, { color: progressColor }]}>
                  {quality}%
                </Text>
              </View>
              
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progress, 
                    { 
                      width: `${quality}%`,
                      backgroundColor: progressColor,
                    }
                  ]} 
                />
              </View>

              <Text style={[styles.message, { color: message.color }]}>
                {message.text}
              </Text>
            </View>

            {/* Кнопки */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={onContinueEditing}
                activeOpacity={0.8}
              >
                <Text style={styles.editButtonText}>{t('Refine')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.publishButton}
                onPress={onPublish}
                activeOpacity={0.8}
              >
                <Text style={styles.publishButtonText}>
                  {t('Publish')}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
};

QualityChecklist.propTypes = {
  visible: PropTypes.bool,
  portfolio: PropTypes.shape({
    name: PropTypes.string,
    description: PropTypes.string,
    photos: PropTypes.array,
  }),
  onPublish: PropTypes.func.isRequired,
  onContinueEditing: PropTypes.func.isRequired,
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
  },
  safeArea: {
    paddingTop: 50,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 0,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333333',
    textAlign: 'center',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  checkIcon: {
    fontSize: 18,
    marginRight: 10,
    width: 24,
  },
  checkText: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
  },
  checkTextFailed: {
    color: '#DC3545',
  },
  qualitySection: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  qualityLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  qualityValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  progressBar: {
    height: 10,
    backgroundColor: '#E9ECEF',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progress: {
    height: '100%',
    borderRadius: 5,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 20,
  },
  actions: {
    gap: 12,
  },
  editButton: {
    backgroundColor: '#F8F9FA',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
  },
  publishButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  publishButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  publishButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  publishButtonTextDisabled: {
    color: '#999999',
  },
  warningText: {
    fontSize: 13,
    color: '#DC3545',
    textAlign: 'center',
    marginTop: 12,
  },
});

export default QualityChecklist;
