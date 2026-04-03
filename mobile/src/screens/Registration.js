import React from 'react';
import {
  View,
  TouchableOpacity,
  Dimensions,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../components/Text';
import styles from '../styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import StandardButton from '../components/StandardButton';
import StandardInput from '../components/StandardInput';
import {useRegistration} from '../hooks/useRegistration';
import {useTranslation} from 'react-i18next';
import {KeyboardAvoidingScrollView} from 'react-native-keyboard-avoiding-scroll-view';
import CodeInput from '../components/CodeInput';
import DatePickerInput from '../components/DatePickerInput';
import PhoneInput from '../components/PhoneInput';
import HeaderBack from '../headers/HeaderBack';
import LicenseFileUpload from '../components/LicenseFileUpload';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

// Импорт логотипа Buildlify
const logo = require('../images/buildifylogo.png');

// Функция для получения иконок категорий
const getCategoryIconImage = (categoryName) => {
  const iconMap = {
    'Repair and Construction': require('../images/categories/01_repair_construction_FINAL.png'),
    'Handyman Services': require('../images/categories/02_handyman_services.png'),
    'Air Conditioning': require('../images/categories/03_air_conditioning.png'),
    'Painting and Finishing': require('../images/categories/04_painting_finishing.png'),
    'Electrical': require('../images/categories/05_electrical.png'),
    'Plumbing': require('../images/categories/06_plumbing.png'),
    'Cleaning': require('../images/categories/07_cleaning.png'),
    'Custom Furniture': require('../images/categories/08_custom_furniture.png'),
    'Interior Design': require('../images/categories/09_interior_design.png'),
    'Landscape Design': require('../images/categories/10_landscape_design.png'),
    'Roofing and Facade': require('../images/categories/11_roofing_facade.png'),
    'Building Construction': require('../images/categories/12_building_construction.png'),
  };
  
  return iconMap[categoryName] || require('../images/categories/01_repair_construction_FINAL.png');
};

function Registration({navigation, route}) {
  // Проверяем, пришёл ли пользователь из онбординга и получаем выбранную роль
  const fromOnboarding = route?.params?.fromOnboarding || false;
  const selectedRole = route?.params?.selectedRole || null;

  const {
    step,
    formData,
    errors,
    setStep,
    handleInputChange,
    handleSubmit,
    loading,
    licenseFile,
    handleLicenseFileSelect,
    workDirections,
    workTypes,
    workTypesLoading,
    selectedDirections,
    toggleWorkDirection,
    toggleWorkType,
  } = useRegistration(selectedRole);
  const {
    email,
    name,
    password,
    confirmed_password,
    code,
    phone,
    license,
    type,
    work_types,
    promo_code,
  } = formData;
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();

  const titleByStep = step => {
    switch (step) {
      case 1:
        return t('Sign up as customer');
      case 2:
        return t('Sign up as worker');
      case 3:
        return t('Confirmation code');
      default:
        return t('Sign up');
    }
  };

  const backByStep = () => {
    switch (step) {
      case 1:
      case 2:
        // Возвращаемся к онбордингу если пришли оттуда, иначе закрываем экран
        return fromOnboarding
          ? navigation.replace('Loading')
          : navigation.pop();
      case 3:
        return setStep(type === 0 ? 2 : 1);
      default:
        return navigation.pop();
    }
  };

  return (
    <View style={regStyles.container}>
      {/* Premium Header with Logo */}
      <View style={[regStyles.header, {paddingTop: insets.top + 16}]}>
        <TouchableOpacity
          style={regStyles.backButton}
          onPress={() => backByStep()}
          activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color="#3B82F6" />
        </TouchableOpacity>
        <View style={regStyles.logoContainer}>
          <Image source={logo} style={regStyles.logo} resizeMode="contain" />
        </View>
        <View style={{width: 40}} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{flex: 1}}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          style={regStyles.scrollView}
          contentContainerStyle={[
            regStyles.scrollContent,
            {paddingBottom: insets.bottom + 24},
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={regStyles.formCard}>
          {(step === 1 || step === 2) && (
            <View style={{width: '100%', gap: 16}}>
              {/* Заголовок и описание */}
              <View style={regStyles.headerSection}>
                <Text style={regStyles.formTitle}>
                  {type === 0 ? t('Create executor account') : t('Create your account')}
                </Text>
                <Text style={regStyles.formDescription}>
                  {type === 0 
                    ? t('Fill in your details to start receiving orders from customers')
                    : t('Fill in your details to start posting orders and finding professionals')}
                </Text>
              </View>

              <StandardInput
                value={name}
                mode="name"
                autoComplete="name"
                onChange={val => handleInputChange('name', val)}
                placeholder={
                  type === 0 ? `${t('Company name')}` : `${t('Name')}`
                }
                size="md"
                width="100%"
                error={errors?.find(e => e.path === 'name')?.message || null}
              />
              <PhoneInput
                value={phone}
                onChange={val => handleInputChange('phone', val)}
                placeholder={`${t('Phone number')}`}
                size="md"
                width="100%"
                error={errors?.find(e => e.path === 'phone')?.message || null}
              />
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
                error={
                  errors?.find(e => e.path === 'password')?.message || null
                }
                help={t('Password must be at least 8 characters and use Latin letters only')}
              />
              <StandardInput
                value={confirmed_password}
                onChange={val => handleInputChange('confirmed_password', val)}
                placeholder={`${t('Confirm password')}`}
                size="md"
                width="100%"
                secureTextEntry
                error={
                  errors?.find(e => e.path === 'confirmed_password')?.message ||
                  null
                }
              />
              {type === 0 && (
                <StandardInput
                  value={promo_code || ''}
                  onChange={val =>
                    handleInputChange('promo_code', val.toUpperCase())
                  }
                  placeholder={`${t('Referral code')} (${t('optional')})`}
                  size="md"
                  width="100%"
                  autoCapitalize="characters"
                  maxLength={20}
                  error={
                    errors?.find(e => e.path === 'promo_code')?.message || null
                  }
                  help={t(
                    'If you have a referral code from another executor, enter it here',
                  )}
                />
              )}
              <StandardButton
                title={t('Send code')}
                action={handleSubmit}
                style={{padding: 5}}
                disabled={
                  !email.length ||
                  !name.length ||
                  !phone.length ||
                  !password.length
                }
                loading={loading}
              />
            </View>
          )}
          {step == 3 && (
            <View style={{width: '100%', gap: 20}}>
              <Text
                style={{
                  color: styles.colors.regular,
                  fontSize: styles.fonSize.md,
                  fontWeight: '300',
                  textAlign: 'left',
                  width: '100%',
                }}>
                {t('We send code to')}
                <Text
                  style={{
                    color: styles.colors.black,
                    fontSize: styles.fonSize.md,
                    fontWeight: '400',
                    textAlign: 'left',
                    width: '100%',
                  }}>
                  {' '}
                  {formData.email}
                </Text>
              </Text>

              <CodeInput
                value={code}
                onChange={val => handleInputChange('code', val)}
                onCodeComplete={() => {}}
                error={errors?.find(e => e.path === 'code')?.message || null}
              />
              <StandardButton
                title={t('Complete registration')}
                action={handleSubmit}
                style={{padding: 5}}
                disabled={!email.length || !password.length}
                loading={loading}
              />
            </View>
          )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// 🎨 Premium Styles for Registration Screen
const regStyles = StyleSheet.create({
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
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryItemSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  categoryIconContainer: {
    width: 48,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryIcon: {
    width: 42,
    height: 42,
  },
  categoryText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
  },
  categoryTextSelected: {
    color: '#1F2937',
    fontWeight: '600',
  },
});

export default Registration;
