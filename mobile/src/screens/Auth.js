import React from 'react';
import {
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import Text from '../components/Text';
import styles from '../styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import StandardButton from '../components/StandardButton';
import StandardInput from '../components/StandardInput';
import {useAuth} from '../hooks/useAuth';
import {useTranslation} from 'react-i18next';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

// Импорт логотипа Buildlify
const logo = require('../images/buildifylogo.png');

function Auth({navigation, route}) {
  // Проверяем, пришёл ли пользователь из онбординга
  const fromOnboarding = route?.params?.fromOnboarding || false;

  const {formData, errors, handleInputChange, handleSubmit, loading} =
    useAuth();
  const {email, password} = formData;
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View style={authStyles.container}>
      {/* Premium Header with Logo */}
      <View style={[authStyles.header, {paddingTop: insets.top + 16}]}>
        <TouchableOpacity
          style={authStyles.backButton}
          onPress={() => fromOnboarding && navigation.replace('Loading')}
          activeOpacity={0.7}>
          {fromOnboarding && <Ionicons name="arrow-back" size={24} color="#3B82F6" />}
        </TouchableOpacity>
        <View style={authStyles.logoContainer}>
          <Image source={logo} style={authStyles.logo} resizeMode="contain" />
        </View>
        <View style={{width: 40}} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{flex: 1}}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          style={authStyles.scrollView}
          contentContainerStyle={[
            authStyles.scrollContent,
            {paddingBottom: insets.bottom + 24},
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={authStyles.formCard}>
            <View style={{width: '100%', gap: 16}}>
              {/* Заголовок и описание */}
              <View style={authStyles.headerSection}>
                <Text style={authStyles.formTitle}>
                  {t('Welcome back')}
                </Text>
                <Text style={authStyles.formDescription}>
                  {t('Sign in to your account to continue')}
                </Text>
              </View>

              <StandardInput
                value={email}
                mode="email"
                autoComplete="email"
                onChange={val => handleInputChange('email', val)}
                placeholder={`${t('Email')}`}
                size="md"
                width="100%"
                error={errors?.find(e => e.path === 'email')?.message || null}
              />
              
              <StandardInput
                value={password}
                onChange={val => handleInputChange('password', val)}
                placeholder={`${t('Password')}`}
                size="md"
                width="100%"
                secureTextEntry
                error={errors?.find(e => e.path === 'password')?.message || null}
              />
              
              <View
                style={{
                  width: '100%',
                  flexDirection: 'row',
                  justifyContent: 'flex-end',
                  marginTop: -4,
                }}>
                <TouchableOpacity
                  onPress={() => navigation.push('PasswordRecovery')}>
                  <Text
                    style={{
                      color: '#6B7280',
                      fontSize: 14,
                      fontWeight: '500',
                    }}>
                    {t('Forgot password?')}
                  </Text>
                </TouchableOpacity>
              </View>

              <StandardButton
                title={t('Sign in')}
                action={handleSubmit}
                style={{padding: 5}}
                disabled={!email.length || !password.length}
                loading={loading}
              />

              <View
                style={{
                  width: '100%',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginTop: 8,
                  gap: 6,
                }}>
                <Text
                  style={{
                    color: '#6B7280',
                    fontSize: 14,
                    fontWeight: '400',
                  }}>
                  {t("Don't have an account?")}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('Loading', {showOnboarding: true})
                  }>
                  <Text
                    style={{
                      color: '#3B82F6',
                      fontSize: 14,
                      fontWeight: '600',
                    }}>
                    {t('Sign up')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// 🎨 Premium Styles for Auth Screen
const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  logoContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  logo: {
    width: 160,
    height: 50,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  formCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  headerSection: {
    width: '100%',
    marginBottom: 8,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 32,
  },
  formDescription: {
    fontSize: 15,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 22,
  },
});

export default Auth;
