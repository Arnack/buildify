import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const HeroSection = ({
  onVerificationPress,
  onAIDesignPress,
  onQuickSearchPress,
}) => {
  const {t} = useTranslation();

  const advantages = [
    {
      id: 1,
      icon: 'shield-checkmark',
      iconColor: '#10B981',
      title: t('home_hero_verified_title'),
      description: t('home_hero_verified_desc'),
    },
    {
      id: 2,
      icon: 'sparkles',
      iconColor: '#F59E0B',
      title: t('home_hero_ai_title'),
      description: t('home_hero_ai_desc'),
    },
    {
      id: 3,
      icon: 'flash',
      iconColor: '#FFFFFF',
      title: t('home_hero_search_title'),
      description: t('home_hero_search_desc'),
    },
  ];

  return (
    <View style={localStyles.wrapper}>
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={localStyles.container}>
        {/* Заголовок */}
        <Text style={localStyles.title}>{t('home_hero_title')}</Text>
        <Text style={localStyles.subtitle}>{t('home_hero_subtitle')}</Text>

        {/* Преимущества */}
        <View style={localStyles.advantagesContainer}>
          {advantages.map((item, index) => (
            <View
              key={item.id}
              style={localStyles.advantageCard}>
              <View style={localStyles.advantageContent}>
                <Ionicons name={item.icon} size={24} color={item.iconColor} />
                <View style={localStyles.advantageTextContainer}>
                  <Text style={localStyles.advantageTitle}>{item.title}</Text>
                  <Text style={localStyles.advantageDescription}>
                    {item.description}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </LinearGradient>
    </View>
  );
};

const localStyles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 20,
    // Shadow
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  container: {
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 32,
    includeFontPadding: false,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 20,
  },
  advantagesContainer: {
    gap: 8,
  },
  advantageCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
  },
  advantageContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  advantageTextContainer: {
    flex: 1,
    marginStart: 12,
  },
  advantageTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  advantageDescription: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
  },
});

export default HeroSection;

