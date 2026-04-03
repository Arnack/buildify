import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import en from './en.json'; // English (United States)
import ar from './ar.json'; // Arabic
import {Platform, NativeModules, I18nManager} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Function to get saved language from AsyncStorage
const getSavedLanguage = async () => {
  try {
    const savedLanguage = await AsyncStorage.getItem('language');
    return savedLanguage || null; // Return saved language or null if none
  } catch (error) {
    console.error('Error getting language from AsyncStorage:', error);
    return null;
  }
};

// Function to map device language to supported language
const mapDeviceLanguageToSupported = (deviceLang) => {
  if (!deviceLang) return 'en-US';
  
  const langCode = deviceLang.toLowerCase();
  
  // Map Arabic locales
  if (langCode.startsWith('ar')) {
    return 'ar-SA';
  }
  
  // Map English locales (default)
  return 'en-US';
};

// Function to initialize i18next
const initializeI18n = async () => {
  try {
    // Get device language
    const deviceLanguage =
      Platform.OS === 'ios'
        ? NativeModules.SettingsManager?.settings?.AppleLocale ||
          NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
        : NativeModules.I18nManager?.localeIdentifier;

    // Get saved language
    const savedLanguage = await getSavedLanguage();

    let lng = 'en-US';

    if (savedLanguage) {
      // Use saved language if exists
      lng = savedLanguage;
    } else if (deviceLanguage) {
      // Use device language if no saved preference
      lng = mapDeviceLanguageToSupported(deviceLanguage);
      // Save detected language for future use
      await AsyncStorage.setItem('language', lng);
    } else {
      // Fallback to English
      await AsyncStorage.setItem('language', 'en-US');
    }

    const resources = {
      'en-US': en, // English (United States)
      'ar-SA': ar, // Arabic (Saudi Arabia)
    };

    // Enable RTL for Arabic
    const isRTL = lng.startsWith('ar');
    if (I18nManager.isRTL !== isRTL) {
      I18nManager.forceRTL(isRTL);
      I18nManager.allowRTL(isRTL);
    }

    i18n.use(initReactI18next).init({
      compatibilityJSON: 'v3',
      resources,
      lng: lng,
      fallbackLng: 'en-US', // Default language if selected language is unavailable
      interpolation: {
        escapeValue: false, // Don't escape HTML tags in translations
      },
    });

    console.log('i18n initialized with language:', lng, 'RTL:', isRTL);
  } catch (error) {
    console.error('Error initializing i18n:', error);
    // Fallback initialization
    const resources = {
      'en-US': en,
      'ar-SA': ar,
    };
    i18n.use(initReactI18next).init({
      compatibilityJSON: 'v3',
      resources,
      lng: 'en-US',
      fallbackLng: 'en-US',
      interpolation: {
        escapeValue: false,
      },
    });
  }
};

initializeI18n();

export {i18n};
export default i18n;
