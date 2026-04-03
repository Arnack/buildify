import React, {useState} from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import styles from '../styles';
import Text from '../components/Text';

const ExecutorReviewModal = ({
  visible,
  onClose,
  executorData,
  orderData,
  onSubmit,
}) => {
  const {t} = useTranslation();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    console.log('🎯 ExecutorReviewModal - начало отправки');
    console.log('Rating:', rating);
    console.log('Comment:', comment);
    console.log('OrderData:', orderData);
    console.log('ExecutorData:', executorData);
    
    // Валидация
    if (rating === 0) {
      console.log('❌ Валидация: рейтинг не выбран');
      Alert.alert(t('Error'), t('Please provide a rating'));
      return;
    }

    // Проверяем наличие необходимых данных
    if (!orderData?.id) {
      console.log('❌ Валидация: orderData.id не найден');
      Alert.alert(t('Error'), t('Order data not found'));
      return;
    }

    // Получаем executor_id из разных возможных мест
    const executorId = executorData?.id || orderData?.executor_id || orderData?.selectedPerformer?.id;
    
    if (!executorId) {
      console.log('❌ Валидация: executorId не найден');
      Alert.alert(t('Error'), t('Executor data not found'));
      return;
    }

    const payload = {
      order_id: orderData.id,
      executor_id: executorId,
      rating: rating,
      comment: comment.trim(),
    };
    
    console.log('✅ Валидация пройдена, отправляем:', JSON.stringify(payload, null, 2));

    setIsSubmitting(true);
    try {
      await onSubmit(payload);

      // Сброс формы
      setRating(0);
      setComment('');

      onClose();
    } catch (error) {
      console.error('❌ Error submitting review:', error);
      Alert.alert(t('Error'), t('Failed to submit review'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStarRating = () => (
    <View style={localStyles.starsContainer}>
      {[1, 2, 3, 4, 5].map(star => (
        <TouchableOpacity
          key={star}
          onPress={() => setRating(star)}
          style={localStyles.starButton}>
          <Ionicons
            name={star <= rating ? 'star' : 'star-outline'}
            size={32}
            color={star <= rating ? '#FCD34D' : '#D1D5DB'}
          />
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}>
      <View style={localStyles.overlay}>
        <View style={localStyles.modal}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Заголовок */}
            <View style={localStyles.header}>
              <Text style={localStyles.title}>{t('Rate executor')}</Text>
              <TouchableOpacity
                onPress={onClose}
                style={localStyles.closeButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Информация об исполнителе */}
            <View style={localStyles.executorInfo}>
              <Text style={localStyles.executorName}>
                {executorData?.name || orderData?.selectedPerformer?.name || t('Executor')}
              </Text>
              <Text style={localStyles.orderTitle}>{orderData?.title}</Text>
            </View>

            {/* Общая оценка */}
            <View style={localStyles.ratingSection}>
              <Text style={localStyles.ratingTitle}>{t('Overall rating')}</Text>
              {renderStarRating()}
            </View>

            {/* Комментарий */}
            <View style={localStyles.commentContainer}>
              <Text style={localStyles.commentLabel}>
                {t('Comment')} ({t('optional')})
              </Text>
              <TextInput
                style={localStyles.commentInput}
                value={comment}
                onChangeText={setComment}
                placeholder={t('Share your experience with this executor')}
                multiline
                numberOfLines={4}
                maxLength={1000}
                textAlignVertical="top"
              />
              <Text style={localStyles.charCount}>{comment.length}/1000</Text>
            </View>

            {/* Кнопки */}
            <View style={localStyles.buttonsContainer}>
              <TouchableOpacity
                style={[localStyles.button, localStyles.cancelButton]}
                onPress={onClose}
                disabled={isSubmitting}>
                <Text style={localStyles.cancelButtonText}>{t('Cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[localStyles.button, localStyles.submitButton]}
                onPress={handleSubmit}
                disabled={isSubmitting}>
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={localStyles.submitButtonText}>
                    {t('Submit review')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const localStyles = {
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  executorInfo: {
    alignItems: 'center',
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  executorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  orderTitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  ratingSection: {
    marginBottom: 32,
    alignItems: 'center',
  },
  ratingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 16,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  starButton: {
    padding: 4,
  },
  commentContainer: {
    marginBottom: 28,
  },
  commentLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  commentInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 16,
    fontSize: 14,
    minHeight: 100,
    fontFamily: 'Inter',
    color: '#111827',
  },
  charCount: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  submitButton: {
    backgroundColor: '#3B82F6',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontWeight: '600',
    fontSize: 15,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
};

export default ExecutorReviewModal;
