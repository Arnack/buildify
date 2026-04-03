import React from 'react';
import {View, StyleSheet, Dimensions, ScrollView, Image} from 'react-native';
import Text from './Text';
import styles from '../styles';
import Ionicons from 'react-native-vector-icons/Ionicons';

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

const WelcomeSlide = () => {
  const services = [
    {
      id: 'orders',
      icon: 'hammer-outline',
      title: 'Construction & Repair',
      subtitle: 'Find verified contractors',
      color: '#FF6B6B',
      gradient: ['#FF6B6B', '#FF8E8E'],
    },
    {
      id: 'executors',
      icon: 'people-outline',
      title: 'Professional Executors',
      subtitle: 'Ratings & reviews',
      color: '#4ECDC4',
      gradient: ['#4ECDC4', '#6FDDD5'],
    },
    {
      id: 'ai_design',
      icon: 'sparkles-outline',
      title: 'AI Design Generation',
      subtitle: 'Smart interior design',
      color: '#FFD93D',
      gradient: ['#FFD93D', '#FFE66D'],
    },
    {
      id: 'mediator',
      icon: 'shield-checkmark-outline',
      title: 'Deal Mediation',
      subtitle: 'Secure transactions',
      color: '#6C5CE7',
      gradient: ['#6C5CE7', '#8B7FF4'],
    },
    {
      id: 'partner',
      icon: 'gift-outline',
      title: 'Partner Program',
      subtitle: 'Earn with referrals',
      color: '#00B894',
      gradient: ['#00B894', '#00D7A1'],
    },
    {
      id: 'wallet',
      icon: 'wallet-outline',
      title: 'Digital Wallet',
      subtitle: 'Easy payments',
      color: '#FD79A8',
      gradient: ['#FD79A8', '#FE99BA'],
    },
  ];

  return (
    <View style={localStyles.container}>
      {/* Header */}
      <View style={localStyles.header}>
        <Text style={localStyles.mainTitle}>All home services –{'\n'}in one app</Text>
        <Text style={localStyles.subtitle}>
          Construction, repair, design and professional executors
        </Text>
      </View>

      {/* Services Grid */}
      <ScrollView
        style={localStyles.scrollView}
        contentContainerStyle={localStyles.servicesContainer}
        showsVerticalScrollIndicator={false}>
        {services.map((service, index) => (
          <View
            key={service.id}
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
        ))}
      </ScrollView>

      {/* Features Banner */}
      <View style={localStyles.featuresBanner}>
        <View style={localStyles.featureItem}>
          <Ionicons name="star" size={16} color={styles.colors.primary} />
          <Text style={localStyles.featureText}>Verified pros</Text>
        </View>
        <View style={localStyles.divider} />
        <View style={localStyles.featureItem}>
          <Ionicons name="shield-checkmark" size={16} color={styles.colors.primary} />
          <Text style={localStyles.featureText}>Secure deals</Text>
        </View>
        <View style={localStyles.divider} />
        <View style={localStyles.featureItem}>
          <Ionicons name="flash" size={16} color={styles.colors.primary} />
          <Text style={localStyles.featureText}>Fast response</Text>
        </View>
      </View>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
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
  scrollView: {
    flex: 1,
  },
  servicesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 100,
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
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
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
});

export default WelcomeSlide;


