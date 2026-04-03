import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Text from '../components/Text';
import StandardButton from '../components/StandardButton';
import styles from '../styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

const Welcome = ({navigation}) => {
  const {t} = useTranslation();
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef(null);
  const autoScrollInterval = useRef(null);

  const slides = [
    {
      id: 1,
      title: t('All home services –\nin one app'),
      subtitle: t('Construction, repair, design and professional executors'),
      services: [
        {
          icon: 'hammer-outline',
          title: t('Construction'),
          subtitle: t('Find contractors'),
          color: '#FF6B6B',
        },
        {
          icon: 'people-outline',
          title: t('Executors'),
          subtitle: t('With ratings'),
          color: '#4ECDC4',
        },
        {
          icon: 'sparkles-outline',
          title: t('AI Design'),
          subtitle: t('Smart interior'),
          color: '#FFD93D',
        },
        {
          icon: 'shield-checkmark-outline',
          title: t('Mediation'),
          subtitle: t('Secure deals'),
          color: '#6C5CE7',
        },
        {
          icon: 'gift-outline',
          title: t('Referrals'),
          subtitle: t('Earn rewards'),
          color: '#00B894',
        },
        {
          icon: 'wallet-outline',
          title: t('Wallet'),
          subtitle: t('Easy payments'),
          color: '#FD79A8',
        },
      ],
    },
  ];

  // Auto-scroll
  useEffect(() => {
    autoScrollInterval.current = setInterval(() => {
      if (currentSlide < slides.length - 1) {
        const nextSlide = currentSlide + 1;
        scrollViewRef.current?.scrollTo({
          x: nextSlide * screenWidth,
          animated: true,
        });
        setCurrentSlide(nextSlide);
      } else {
        scrollViewRef.current?.scrollTo({x: 0, animated: true});
        setCurrentSlide(0);
      }
    }, 5000);

    return () => {
      if (autoScrollInterval.current) {
        clearInterval(autoScrollInterval.current);
      }
    };
  }, [currentSlide, slides.length]);

  const handleScroll = event => {
    const slideIndex = Math.round(
      event.nativeEvent.contentOffset.x / screenWidth,
    );
    setCurrentSlide(slideIndex);

    // Reset auto-scroll
    if (autoScrollInterval.current) {
      clearInterval(autoScrollInterval.current);
    }
  };

  const renderServiceCard = (service, index) => (
    <View
      key={index}
      style={[
        localStyles.serviceCard,
        {
          backgroundColor: service.color,
          marginRight: index % 2 === 0 ? 8 : 0,
          marginLeft: index % 2 === 1 ? 8 : 0,
        },
      ]}>
      {/* Icon Container */}
      <View style={localStyles.iconContainer}>
        <View
          style={[
            localStyles.iconBg,
            {backgroundColor: 'rgba(255, 255, 255, 0.25)'},
          ]}>
          <Ionicons name={service.icon} size={28} color="#FFFFFF" />
        </View>
      </View>

      {/* Text Content */}
      <View style={localStyles.cardContent}>
        <Text style={localStyles.cardTitle}>{service.title}</Text>
        <Text style={localStyles.cardSubtitle}>{service.subtitle}</Text>
      </View>

      {/* Decorative elements */}
      <View style={localStyles.decorativeCircle1} />
      <View style={localStyles.decorativeCircle2} />
    </View>
  );

  return (
    <View style={localStyles.container}>
      {/* Slides */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}>
        {slides.map((slide, slideIndex) => (
          <View key={slide.id} style={localStyles.slide}>
            {/* Header */}
            <View style={localStyles.header}>
              <Text style={localStyles.mainTitle}>{slide.title}</Text>
              <Text style={localStyles.subtitle}>{slide.subtitle}</Text>
            </View>

            {/* Services Grid */}
            <View style={localStyles.servicesContainer}>
              {slide.services.map((service, index) =>
                renderServiceCard(service, index),
              )}
            </View>

            {/* Features Banner */}
            <View style={localStyles.featuresBanner}>
              <View style={localStyles.featureItem}>
                <Ionicons name="star" size={16} color={styles.colors.primary} />
                <Text style={localStyles.featureText}>
                  {t('Verified pros')}
                </Text>
              </View>
              <View style={localStyles.divider} />
              <View style={localStyles.featureItem}>
                <Ionicons
                  name="shield-checkmark"
                  size={16}
                  color={styles.colors.primary}
                />
                <Text style={localStyles.featureText}>
                  {t('Secure deals')}
                </Text>
              </View>
              <View style={localStyles.divider} />
              <View style={localStyles.featureItem}>
                <Ionicons
                  name="flash"
                  size={16}
                  color={styles.colors.primary}
                />
                <Text style={localStyles.featureText}>
                  {t('Fast response')}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Dots Indicator */}
      {slides.length > 1 && (
        <View style={localStyles.dotsContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                localStyles.dot,
                currentSlide === index && localStyles.dotActive,
              ]}
            />
          ))}
        </View>
      )}

      {/* Bottom Button */}
      <View style={localStyles.bottomContainer}>
        <StandardButton
          title={t('Sign in')}
          action={() => navigation.navigate('Auth', {fromOnboarding: true})}
          style={localStyles.signInButton}
        />

        <TouchableOpacity
          style={localStyles.signUpButton}
          onPress={() => navigation.navigate('Loading', {showOnboarding: true})}>
          <Text style={localStyles.signUpText}>
            {t("Don't have an account?")}{' '}
            <Text style={localStyles.signUpLink}>{t('Sign up')}</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  slide: {
    width: screenWidth,
    height: screenHeight,
    paddingTop: 60,
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: styles.colors.titles,
    lineHeight: 38,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: styles.colors.actionGray,
    lineHeight: 22,
  },
  servicesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  serviceCard: {
    width: (screenWidth - 48) / 2,
    height: 140,
    borderRadius: 20,
    marginBottom: 16,
    padding: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  iconContainer: {
    marginBottom: 12,
  },
  iconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 18,
  },
  cardSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 16,
  },
  decorativeCircle1: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    top: -20,
    right: -20,
  },
  decorativeCircle2: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    bottom: -10,
    left: -10,
  },
  featuresBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 20,
    marginHorizontal: 16,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  featureItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  featureText: {
    fontSize: 13,
    color: styles.colors.titles,
    fontWeight: '500',
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: styles.colors.border,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D0D0D0',
  },
  dotActive: {
    width: 24,
    backgroundColor: styles.colors.primary,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
    backgroundColor: '#F8F9FA',
  },
  signInButton: {
    paddingVertical: 16,
    marginBottom: 16,
  },
  signUpButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  signUpText: {
    fontSize: 14,
    color: styles.colors.actionGray,
  },
  signUpLink: {
    color: styles.colors.primary,
    fontWeight: '600',
  },
});

export default Welcome;


