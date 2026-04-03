import React from 'react';
import {View, ScrollView, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../components/Text';
import styles from '../styles';
import HeaderBack from '../headers/HeaderBack';
import {PremiumCard, CardTitle, CardContent} from '../components/premium';

export default function AboutApp({navigation}) {
  const {t} = useTranslation();

  const appVersion = '1.0.0';
  const buildNumber = '1';

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <HeaderBack title={t('About app')} action={() => navigation.goBack()} />

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 100,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}>
        {/* App Info Section */}
        <PremiumCard>
          <CardContent style={{alignItems: 'center'}}>
            <Text
              style={{
                fontSize: 28,
                fontWeight: '700',
                color: '#3B82F6',
                marginBottom: 8,
              }}>
              Buildlify
            </Text>
            <Text
              style={{
                fontSize: 15,
                color: '#6B7280',
                textAlign: 'center',
                lineHeight: 22,
              }}>
              {t('Professional platform for construction services in Dubai')}
            </Text>
          </CardContent>
        </PremiumCard>

        {/* Version Info */}
        <PremiumCard>
          <CardTitle title={t('Version Information')} />
          <CardContent>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: '#F3F4F6',
              }}>
              <Text style={{fontSize: 15, color: '#6B7280'}}>
                {t('Version')}
              </Text>
              <Text style={{fontSize: 15, fontWeight: '500', color: '#111827'}}>
                {appVersion}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
              }}>
              <Text style={{fontSize: 15, color: '#6B7280'}}>{t('Build')}</Text>
              <Text style={{fontSize: 15, fontWeight: '500', color: '#111827'}}>
                {buildNumber}
              </Text>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Description */}
        <PremiumCard>
          <CardTitle title={t('Description')} />
          <CardContent>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              {t(
                'Buildlify is a comprehensive platform that connects customers with verified construction professionals in Dubai. Our app provides AI-powered interior design generation, secure payment processing, and quality assurance for all construction projects.',
              )}
            </Text>
          </CardContent>
        </PremiumCard>

        {/* Key Features */}
        <PremiumCard>
          <CardTitle title={t('Key Features')} />
          <CardContent style={{gap: 8}}>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              • {t('AI Interior Design Generation')}
            </Text>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              • {t('Verified Construction Professionals')}
            </Text>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              • {t('Secure Payment System')}
            </Text>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              • {t('Real-time Project Tracking')}
            </Text>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              • {t('Quality Assurance & Reviews')}
            </Text>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              • {t('Multi-language Support')}
            </Text>
          </CardContent>
        </PremiumCard>

        {/* Technical Information */}
        <PremiumCard>
          <CardTitle title={t('Technical Information')} />
          <CardContent>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: '#F3F4F6',
              }}>
              <Text style={{fontSize: 15, color: '#6B7280'}}>
                {t('Platform')}
              </Text>
              <Text style={{fontSize: 15, fontWeight: '500', color: '#111827'}}>
                {t('React Native')}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: '#F3F4F6',
              }}>
              <Text style={{fontSize: 15, color: '#6B7280'}}>
                {t('Supported OS')}
              </Text>
              <Text style={{fontSize: 15, fontWeight: '500', color: '#111827'}}>
                {t('iOS 12.0+, Android 6.0+')}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
              }}>
              <Text style={{fontSize: 15, color: '#6B7280'}}>
                {t('Languages')}
              </Text>
              <Text style={{fontSize: 15, fontWeight: '500', color: '#111827'}}>
                {t('English, العربية')}
              </Text>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Contact */}
        <PremiumCard>
          <CardTitle title={t('Contact')} />
          <CardContent>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 22}}>
              {t(
                'For support and inquiries, please contact us through the Technical Support section in the app menu.',
              )}
            </Text>
          </CardContent>
        </PremiumCard>

        {/* Copyright */}
        <View style={{alignItems: 'center', marginTop: 8}}>
          <Text style={{fontSize: 13, color: '#9CA3AF', textAlign: 'center'}}>
            © 2025 Buildlify. {t('All rights reserved.')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },
  content: {
    flex: 1,
  },
  infoContainer: {
    padding: 16,
    paddingTop: 24,
  },
  section: {
    marginBottom: 24,
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    color: styles.colors.primary,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 34,
  },
  appDescription: {
    fontSize: 16,
    fontWeight: '400',
    color: styles.colors.regular,
    textAlign: 'center',
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: styles.colors.black,
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    fontWeight: '400',
    color: styles.colors.regular,
    lineHeight: 22,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  infoLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: styles.colors.regular,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    color: styles.colors.black,
  },
  featuresList: {
    gap: 8,
  },
  featureItem: {
    fontSize: 15,
    fontWeight: '400',
    color: styles.colors.regular,
    lineHeight: 22,
  },
  contactText: {
    fontSize: 15,
    fontWeight: '400',
    color: styles.colors.regular,
    lineHeight: 22,
  },
  copyrightText: {
    fontSize: 13,
    fontWeight: '400',
    color: styles.colors.regular,
    textAlign: 'center',
    lineHeight: 18,
  },
});
