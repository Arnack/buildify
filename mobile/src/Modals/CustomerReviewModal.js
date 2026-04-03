import React, {useState} from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import Text from '../components/Text';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import styles from '../styles';
import {getAvatarUrl} from '../config';

export default function CustomerReviewModal({
  visible,
  onClose,
  customerData,
  orderData,
  onSubmit,
}) {
  const {t} = useTranslation();
  const [rating, setRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert(t('Error'), t('Please select a rating'));
      return;
    }

    setSubmitting(true);
    try {
      const reviewData = {
        order_id: orderData?.id,
        rating: rating,
        // Убираем поле comment - только рейтинг
      };

      await onSubmit(reviewData);
      setRating(0); // Сброс рейтинга после успешной отправки
    } catch (error) {
      console.error('Error submitting review:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.container}>
          {/* Header */}
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{t('Rate customer')}</Text>
            <TouchableOpacity onPress={handleClose} style={modalStyles.closeButton}>
              <Ionicons name="close" size={24} color={styles.colors.gray} />
            </TouchableOpacity>
          </View>

          {/* Customer Info */}
          <View style={modalStyles.customerInfo}>
            {customerData?.avatar ? (
              <Image
                source={{uri: getAvatarUrl(customerData.avatar)}}
                style={modalStyles.avatar}
              />
            ) : (
              <View style={modalStyles.avatarPlaceholder}>
                <Ionicons name="person" size={30} color="#3579F5" />
              </View>
            )}
            
            <View style={modalStyles.customerDetails}>
              <Text style={modalStyles.customerName}>
                {customerData?.name || t('Customer')}
              </Text>
              <Text style={modalStyles.orderInfo}>
                {t('Order')} #{orderData?.id}
              </Text>
            </View>
          </View>

          {/* Rating Section */}
          <View style={modalStyles.ratingSection}>
            <Text style={modalStyles.ratingTitle}>{t('Your rating')}</Text>
            
            <View style={modalStyles.starsContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRating(star)}
                  style={modalStyles.starButton}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={40}
                    color={star <= rating ? '#FFD700' : '#E0E0E0'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            
            {rating > 0 && (
              <Text style={modalStyles.ratingText}>
                {rating} {rating === 1 ? t('star') : t('stars')}
              </Text>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              modalStyles.submitButton,
              rating === 0 && modalStyles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={rating === 0 || submitting}>
            <Text
              style={[
                modalStyles.submitButtonText,
                rating === 0 && modalStyles.submitButtonTextDisabled,
              ]}>
              {submitting ? t('Submitting...') : t('Submit')}
            </Text>
          </TouchableOpacity>

          {/* Validation Message */}
          {rating === 0 && (
            <Text style={modalStyles.validationText}>
              {t('Please select a rating to continue')}
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  container: {
    backgroundColor: styles.colors.white,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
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
    color: styles.colors.black,
  },
  closeButton: {
    padding: 4,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: styles.colors.border,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F9F9F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '500',
    color: styles.colors.black,
    marginBottom: 4,
  },
  orderInfo: {
    fontSize: 14,
    color: styles.colors.gray,
  },
  ratingSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  ratingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: styles.colors.black,
    marginBottom: 20,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 12,
  },
  starButton: {
    padding: 8,
    marginHorizontal: 4,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '500',
    color: styles.colors.primary,
  },
  submitButton: {
    backgroundColor: styles.colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitButtonDisabled: {
    backgroundColor: styles.colors.gray,
    opacity: 0.6,
  },
  submitButtonText: {
    color: styles.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  submitButtonTextDisabled: {
    color: styles.colors.white,
  },
  validationText: {
    fontSize: 14,
    color: styles.colors.gray,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
