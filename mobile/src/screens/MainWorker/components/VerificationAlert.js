import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const VerificationAlert = ({licenseStatus, onPress}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    // Fade in анимация при появлении - ускорено для быстрого отклика
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 150, // Ускорено с 400ms до 150ms
      useNativeDriver: true,
    }).start();

    // Gentle pulse каждые 3 секунды
    const pulseInterval = setInterval(() => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.02,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }, 3000);

    return () => clearInterval(pulseInterval);
  }, []);

  // Определяем контент на основе статуса лицензии
  const getAlertContent = () => {
    switch (licenseStatus) {
      case 0: // Pending - на проверке
        return {
          title: t('worker_verification_pending_title'),
          description: t('worker_verification_pending_desc'),
          colors: ['#DBEAFE', '#BFDBFE'],
          borderColor: '#3B82F6',
          iconName: 'time-outline',
          iconColor: '#3B82F6',
          showButton: false,
        };
      case 2: // Rejected - отклонена
        return {
          title: t('worker_verification_rejected_title'),
          description: t('worker_verification_rejected_desc'),
          colors: ['#FEE2E2', '#FECACA'],
          borderColor: '#EF4444',
          iconName: 'close-circle-outline',
          iconColor: '#EF4444',
          buttonText: t('worker_verification_rejected_btn'),
          buttonColor: '#EF4444',
          showButton: true,
        };
      case 4: // NotUploaded - после смены направления
        return {
          title: t('Verify License') || 'Verify License',
          description: t('Upload license to access orders') || 'Upload license to access orders',
          colors: ['#FEF3C7', '#FDE68A'],
          borderColor: '#F59E0B',
          iconName: 'shield-checkmark-outline',
          iconColor: '#F59E0B',
          buttonText: t('Upload') || 'Upload',
          buttonColor: '#F59E0B',
          showButton: true,
        };
      default: // null или другой статус
        return {
          title: t('worker_verification_title'),
          description: t('worker_verification_desc'),
          colors: ['#FEF3C7', '#FDE68A'],
          borderColor: '#F59E0B',
          iconName: 'shield-checkmark-outline',
          iconColor: '#F59E0B',
          buttonText: t('worker_verification_btn'),
          buttonColor: '#F59E0B',
          showButton: true,
        };
    }
  };

  const content = getAlertContent();

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{scale: pulseAnim}],
      }}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={{
          marginHorizontal: 16,
          marginTop: 16,
          borderRadius: 12,
          borderWidth: 2,
          borderColor: content.borderColor,
          overflow: 'hidden',
          shadowColor: content.iconColor,
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: 0.15,
          shadowRadius: 4,
          elevation: 3,
        }}>
        <LinearGradient
          colors={content.colors}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={{
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          {/* Левая часть - Иконка */}
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#FFFFFF',
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: {width: 0, height: 1},
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: 2,
            }}>
            <Ionicons
              name={content.iconName}
              size={24}
              color={content.iconColor}
            />
          </View>

          {/* Центральная часть - Текст */}
          <View
            style={{
              flex: 1,
              marginLeft: 12,
              marginRight: content.showButton ? 12 : 0,
            }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: '#92400E',
                marginBottom: 4,
              }}
              numberOfLines={1}>
              {content.title}
            </Text>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '400',
                color: '#92400E',
                opacity: 0.8,
                lineHeight: 18,
              }}
              numberOfLines={2}>
              {content.description}
            </Text>
          </View>

          {/* Правая часть - Кнопка (если нужна) */}
          {content.showButton && (
            <View
              style={{
                backgroundColor: content.buttonColor,
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 18,
                height: 36,
                justifyContent: 'center',
              }}>
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 14,
                  fontWeight: '600',
                }}>
                {content.buttonText}
              </Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default VerificationAlert;

