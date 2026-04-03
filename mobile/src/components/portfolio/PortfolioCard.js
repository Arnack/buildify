import React from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import PropTypes from 'prop-types';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import Text from '../Text';
import config from '../../config';

/**
 * PortfolioCard - Карточка проекта в списке портфолио
 * 
 * Отображает превью проекта с фото, названием, кратким описанием и датой.
 * Поддерживает действия: просмотр, редактирование, удаление.
 */
const PortfolioCard = ({
  id,
  name,
  description,
  photos = [],
  createdAt,
  onPress,
  onEdit,
  onDelete,
}) => {
  // Функция для формирования полного URL фото
  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    
    const photoPath = photo.path || photo.url;
    if (!photoPath) return null;
    
    // Если путь уже полный URL, возвращаем как есть
    if (photoPath.startsWith('http://') || photoPath.startsWith('https://')) {
      return photoPath;
    }
    
    // Если путь относительный, добавляем siteUrl
    return `${config.siteUrl.replace(/\/$/, '')}${photoPath}`;
  };

  // Форматирование даты
  const formattedDate = createdAt 
    ? formatDistanceToNow(new Date(createdAt), { 
        addSuffix: true, 
        locale: ru 
      })
    : '';

  // Обрезка описания до 2 строк (примерно 80 символов)
  const truncatedDescription = description && description.length > 80
    ? description.substring(0, 80) + '...'
    : description;

  // Рендер фото: одно главное или сетка 2x2
  const renderPhotos = () => {
    if (!photos || photos.length === 0) {
      return (
        <View style={styles.photoPlaceholder}>
          <Text style={styles.placeholderText}>📸</Text>
        </View>
      );
    }

    if (photos.length === 1) {
      // Проверяем что URL валидный (используем path или url)
      const photoUrl = getPhotoUrl(photos[0]);
      if (!photoUrl || photoUrl === 'null' || photoUrl === 'undefined') {
        return (
          <View style={styles.photoPlaceholder}>
            <Text style={styles.placeholderText}>📸</Text>
          </View>
        );
      }
      
      return (
        <Image
          source={{ uri: photoUrl }}
          style={styles.singlePhoto}
          resizeMode="cover"
        />
      );
    }

    // Сетка 2x2 для множества фото (показываем до 4)
    const displayPhotos = photos.slice(0, 4);
    const remaining = photos.length - 4;

    return (
      <View style={styles.photoGrid}>
        {displayPhotos.map((photo, index) => {
          // Проверяем что URL валидный (используем path или url)
          const photoUrl = getPhotoUrl(photo);
          if (!photoUrl || photoUrl === 'null' || photoUrl === 'undefined') {
            return (
              <View key={photo.id || index} style={[styles.gridItem, styles.photoPlaceholder]}>
                <Text style={styles.placeholderText}>📸</Text>
              </View>
            );
          }
          
          return (
            <View key={photo.id || index} style={styles.gridItem}>
              <Image
                source={{ uri: photoUrl }}
                style={styles.gridPhoto}
                resizeMode="cover"
              />
              {/* Показываем количество оставшихся фото на последней плитке */}
              {index === 3 && remaining > 0 && (
                <View style={styles.remainingOverlay}>
                  <Text style={styles.remainingText}>+{remaining}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* Фото */}
      <View style={styles.photoContainer}>
        {renderPhotos()}
      </View>

      {/* Контент */}
      <View style={styles.content}>
        {/* Название */}
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>

        {/* Описание */}
        {description && (
          <Text style={styles.description} numberOfLines={2}>
            {truncatedDescription}
          </Text>
        )}

        {/* Дата и действия */}
        <View style={styles.footer}>
          <Text style={styles.date}>{formattedDate}</Text>
          
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              style={styles.actionButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.actionText}>✏️</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              style={styles.actionButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.actionText}>🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

PortfolioCard.propTypes = {
  id: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  description: PropTypes.string,
  photos: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number,
      url: PropTypes.string,
      path: PropTypes.string,
      uri: PropTypes.string,
    })
  ),
  createdAt: PropTypes.string,
  onPress: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
    overflow: 'hidden',
  },
  photoContainer: {
    width: '100%',
    aspectRatio: 3 / 2,
    backgroundColor: '#F9FAFB',
  },
  singlePhoto: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  placeholderText: {
    fontSize: 48,
    opacity: 0.2,
  },
  photoGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '50%',
    height: '50%',
    padding: 0.5,
  },
  gridPhoto: {
    width: '100%',
    height: '100%',
  },
  remainingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remainingText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
  },
  content: {
    padding: 14,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    padding: 4,
  },
  actionText: {
    fontSize: 18,
  },
});

export default PortfolioCard;

