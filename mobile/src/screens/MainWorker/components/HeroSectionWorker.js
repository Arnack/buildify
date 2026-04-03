import React from 'react';
import {View, TouchableOpacity, Animated, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

// Импорт логотипа Buildlify
const logo = require('../../../images/buildifylogo.png');

const HeroSectionWorker = () => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const card1Anim = React.useRef(new Animated.Value(0)).current;
  const card2Anim = React.useRef(new Animated.Value(0)).current;
  const card3Anim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    // Hero блок fade-in + scale
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Cascade animation для карточек
    Animated.stagger(100, [
      Animated.timing(card1Anim, {
        toValue: 1,
        duration: 300,
        delay: 400,
        useNativeDriver: true,
      }),
      Animated.timing(card2Anim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(card3Anim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const renderCard = (
    iconName,
    iconColor,
    title,
    description,
    animation,
    isMultiline = false,
  ) => {
    return (
      <Animated.View
        style={{
          opacity: animation,
          transform: [
            {
              translateY: animation.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
          backgroundColor: 'rgba(255, 255, 255, 0.15)',
          borderRadius: 12,
          padding: 12,
          marginBottom: 10,
          flexDirection: 'row',
          alignItems: isMultiline ? 'flex-start' : 'center',
        }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 12,
          }}>
          <Ionicons name={iconName} size={22} color={iconColor} />
        </View>

        <View style={{flex: 1}}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '600',
              color: '#FFFFFF',
              marginBottom: 2,
            }}>
            {title}
          </Text>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '400',
              color: '#FFFFFF',
              opacity: 0.85,
              lineHeight: isMultiline ? 18 : 16,
            }}>
            {description}
          </Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        marginHorizontal: 16,
        marginTop: 24,
      }}>
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={{
          borderRadius: 20,
          padding: 24,
          paddingTop: 20,
          shadowColor: '#3B82F6',
          shadowOffset: {width: 0, height: 4},
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
        }}>
        {/* Логотип Buildlify в белом контейнере */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            paddingVertical: 3,
            paddingHorizontal: 5,
            marginBottom: 20,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
          <Image 
            source={logo} 
            style={{
              width: '100%',
              height: 140,
            }}
            resizeMode="contain"
          />
        </View>

        {/* Заголовок */}
        <Text
          style={{
            fontSize: 22,
            fontWeight: '700',
            color: '#FFFFFF',
            marginBottom: 8,
            lineHeight: 28,
          }}>
          {t('worker_hero_title')}
        </Text>

        {/* Подзаголовок */}
        <Text
          style={{
            fontSize: 15,
            fontWeight: '400',
            color: '#FFFFFF',
            opacity: 0.9,
            marginBottom: 20,
            lineHeight: 22,
          }}>
          {t('worker_hero_subtitle')}
        </Text>

        {/* Карточка 1: Новые клиенты */}
        {renderCard(
          'people',
          '#FFFFFF',
          t('worker_hero_card1_title'),
          t('worker_hero_card1_desc'),
          card1Anim,
          false,
        )}

        {/* Карточка 2: Плати за результат */}
        {renderCard(
          'cash-outline',
          '#FCD34D',
          t('worker_hero_card2_title'),
          t('worker_hero_card2_desc'),
          card2Anim,
          true, // multiline description
        )}

        {/* Карточка 3: Масштабирование */}
        {renderCard(
          'trending-up',
          '#60A5FA',
          t('worker_hero_card3_title'),
          t('worker_hero_card3_desc'),
          card3Anim,
          false,
        )}
      </LinearGradient>
    </Animated.View>
  );
};

export default HeroSectionWorker;




