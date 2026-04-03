import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import PropTypes from 'prop-types';
import Text from '../Text';
import { useTranslation } from 'react-i18next';

/**
 * ExampleCard - Карточка с примером заполнения
 * 
 * Показывает примеры хорошего или плохого заполнения портфолио
 * Помогает понять как правильно описывать проекты
 */
const ExampleCard = ({
  type = 'good',
  title,
  description,
  photoCount,
  problem,
  onViewExample,
}) => {
  const { t } = useTranslation();
  const isGood = type === 'good';
  
  const containerStyle = [
    styles.container,
    isGood ? styles.goodContainer : styles.badContainer,
  ];

  const getPhotoCountText = (count) => {
    if (count === 1) return t('photo');
    if (count < 5) return t('photos');
    return t('photos_many');
  };

  return (
    <View style={containerStyle}>
      {/* Заголовок */}
      <View style={styles.header}>
        <Text style={styles.headerIcon}>
          {isGood ? '✅' : '❌'}
        </Text>
        <Text style={styles.headerText}>
          {isGood ? t('Good example') : t('Bad example')}
        </Text>
      </View>

      {/* Название проекта */}
      {title && (
        <View style={styles.section}>
          <Text style={styles.label}>{t('Title:')}</Text>
          <Text style={[
            styles.value,
            isGood ? styles.goodValue : styles.badValue,
          ]}>
            "{title}"
          </Text>
        </View>
      )}

      {/* Описание */}
      {description && (
        <View style={styles.section}>
          <Text style={styles.label}>{t('Description:')}</Text>
          <Text style={[
            styles.value,
            isGood ? styles.goodValue : styles.badValue,
          ]} numberOfLines={3}>
            "{description}"
          </Text>
        </View>
      )}

      {/* Количество фото */}
      {photoCount !== undefined && (
        <View style={styles.photoInfo}>
          <Text style={styles.photoIcon}>📸</Text>
          <Text style={styles.photoText}>
            {photoCount} {getPhotoCountText(photoCount)}
          </Text>
        </View>
      )}

      {/* Проблема (для плохих примеров) */}
      {!isGood && problem && (
        <View style={styles.problemSection}>
          <Text style={styles.problemLabel}>{t('Problem:')}</Text>
          <Text style={styles.problemText}>{problem}</Text>
        </View>
      )}

      {/* Кнопка просмотра (опционально) */}
      {onViewExample && (
        <TouchableOpacity
          style={styles.viewButton}
          onPress={onViewExample}
          activeOpacity={0.8}
        >
          <Text style={styles.viewButtonText}>{t('View example')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

ExampleCard.propTypes = {
  type: PropTypes.oneOf(['good', 'bad']),
  title: PropTypes.string,
  description: PropTypes.string,
  photoCount: PropTypes.number,
  problem: PropTypes.string,
  onViewExample: PropTypes.func,
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 2,
  },
  goodContainer: {
    backgroundColor: '#E8F5E9',
    borderColor: '#28A745',
  },
  badContainer: {
    backgroundColor: '#FFEBEE',
    borderColor: '#DC3545',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  headerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333333',
  },
  section: {
    marginBottom: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666666',
    marginBottom: 4,
  },
  value: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  goodValue: {
    color: '#2E7D32',
  },
  badValue: {
    color: '#C62828',
  },
  photoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  photoIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  photoText: {
    fontSize: 13,
    color: '#666666',
  },
  problemSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  problemLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C62828',
    marginBottom: 4,
  },
  problemText: {
    fontSize: 13,
    color: '#C62828',
    lineHeight: 18,
  },
  viewButton: {
    marginTop: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    textDecorationLine: 'underline',
  },
});

export default ExampleCard;
