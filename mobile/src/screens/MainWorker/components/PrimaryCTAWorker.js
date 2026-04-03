import React from 'react';
import {TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const PrimaryCTAWorker = ({isVerified = false, onPress, onBlockedPress}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.9)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    // Fade in + scale анимация при появлении
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: 800,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Idle pulse анимация (только для активной кнопки)
    if (isVerified) {
      const pulseInterval = setInterval(() => {
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]).start();
      }, 5000);

      return () => clearInterval(pulseInterval);
    }
  }, [isVerified]);

  const handlePress = () => {
    if (isVerified) {
      onPress && onPress();
    } else {
      // Shake анимация для заблокированной кнопки
      Animated.sequence([
        Animated.timing(scaleAnim, {toValue: 0.97, duration: 100, useNativeDriver: true}),
        Animated.timing(scaleAnim, {toValue: 1, duration: 100, useNativeDriver: true}),
      ]).start();
      
      onBlockedPress && onBlockedPress();
    }
  };

  return (
    <Animated.View
      style={{
        marginHorizontal: 20,
        marginTop: 24,
        opacity: fadeAnim,
        transform: [{scale: isVerified ? pulseAnim : scaleAnim}],
      }}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.9}
        disabled={!isVerified && !onBlockedPress}>
        {isVerified ? (
          // Активная кнопка (верифицирован)
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              height: 56,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#3B82F6',
              shadowOffset: {width: 0, height: 4},
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 8,
            }}>
            <Ionicons
              name="search"
              size={24}
              color="#FFFFFF"
              style={{marginRight: 12}}
            />
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: '#FFFFFF',
              }}>
              {t('worker_cta_find_orders')}
            </Text>
          </LinearGradient>
        ) : (
          // Заблокированная кнопка (не верифицирован)
          <LinearGradient
            colors={['#D1D5DB', '#9CA3AF']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              height: 56,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#000',
              shadowOffset: {width: 0, height: 2},
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
            <Ionicons
              name="lock-closed"
              size={24}
              color="#FFFFFF"
              style={{marginRight: 12}}
            />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: '#FFFFFF',
              }}>
              {t('worker_cta_locked')}
            </Text>
          </LinearGradient>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

export default PrimaryCTAWorker;




