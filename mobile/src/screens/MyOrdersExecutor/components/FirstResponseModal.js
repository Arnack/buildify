import React from 'react';
import {View, StyleSheet, TouchableOpacity, Modal} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import LinearGradient from 'react-native-linear-gradient';

/**
 * Модальное окно при первом отклике исполнителя
 * Показывается один раз после первого отклика
 * Содержит поясняющую информацию о дальнейших шагах
 */
const FirstResponseModal = ({visible, onClose}) => {
  const {t} = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <TouchableOpacity 
        style={styles.backdrop} 
        activeOpacity={1} 
        onPress={onClose}>
        <View style={styles.container}>
          {/* Свайпабельная шторка */}
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={e => e.stopPropagation()}
            style={styles.sheet}>
            
            {/* Ручка для свайпа */}
            <View style={styles.handle} />
            
            {/* Иконка успеха */}
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={['#10B981', '#059669']}
                style={styles.iconGradient}>
                <Ionicons name="checkmark-circle" size={48} color="#FFF" />
              </LinearGradient>
            </View>
            
            {/* Заголовок */}
            <Text style={styles.title}>
              {t('myOrders.firstResponse.title')}
            </Text>
            
            {/* Описание */}
            <Text style={styles.description}>
              {t('myOrders.firstResponse.description')}
            </Text>
            
            {/* Список рекомендаций */}
            <View style={styles.tipsList}>
              <TipItem 
                icon="notifications-outline"
                text={t('myOrders.firstResponse.tip1')}
              />
              <TipItem 
                icon="flash"
                text={t('myOrders.firstResponse.tip2')}
              />
              <TipItem 
                icon="time-outline"
                text={t('myOrders.firstResponse.tip3')}
              />
            </View>
            
            {/* Кнопка закрытия */}
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={onClose}>
              <Text style={styles.closeButtonText}>
                {t('Got it')}
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const TipItem = ({icon, text}) => (
  <View style={styles.tipItem}>
    <Ionicons name={icon} size={20} color="#3B82F6" />
    <Text style={styles.tipText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  tipsList: {
    gap: 16,
    marginBottom: 32,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  closeButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default FirstResponseModal;

