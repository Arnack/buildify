import {
  apiService,
  setApiToken,
  unifiedApi,
  api,
  retryApiCall,
} from '../services/index';
import {useDispatch} from 'react-redux';
import {useEffect, useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as yup from 'yup';
import YupPassword from 'yup-password';
import {handleErrorResponse} from '../services/utils';
import {login} from '../actions/auth';
import {useTranslation} from 'react-i18next';
import i18n from '../lang/i18n';
import {resetAllOnboardingProgress} from '../utils/onboardingProgress';
YupPassword(yup);

export function useRegistration(selectedRole = null) {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const {t} = useTranslation();

  // Роль должна быть передана из онбординга
  // 1 = заказчик (step 1), 0 = исполнитель (step 2)
  // Если роль не передана, по умолчанию заказчик
  const initialStep = !selectedRole || parseInt(selectedRole, 10) === 1 ? 1 : 2;
  const initialType = parseInt(selectedRole || '1', 10); // По умолчанию заказчик

  const [formData, setFormData] = useState({
    type: initialType,
    email: '',
    name: '',
    code: '',
    password: '',
    confirmed_password: '',
    license: '',
    phone: '',
    promo_code: '',
    work_types: [],
    partner_id: '', // Для партнерской программы
    referral_source: '', // Источник привлечения
  });
  const [errors, setErrors] = useState([]);
  const [step, setStep] = useState(initialStep);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); // Дополнительная защита от двойных нажатий
  const [licenseFile, setLicenseFile] = useState(null);
  const [workDirections, setWorkDirections] = useState([]);
  const [workTypes, setWorkTypes] = useState({});
  const [workTypesLoading, setWorkTypesLoading] = useState(false);
  const [selectedDirections, setSelectedDirections] = useState([]);
  const handleInputChange = (target, value) => {
    setFormData({...formData, [target]: value});
  };

  const handleLicenseFileSelect = file => {
    setLicenseFile(file);
    // Очищаем ошибки лицензии при выборе файла
    if (file) {
      setErrors(prev => prev.filter(error => error.path !== 'license'));
    }
  };

  // Проверка partner_id из AsyncStorage (deep link)
  useEffect(() => {
    const checkPartnerLink = async () => {
      try {
        const partnerId = await AsyncStorage.getItem('pending_partner_id');
        if (partnerId) {
          console.log('Found partner_id from deep link:', partnerId);
          setFormData(prev => ({
            ...prev,
            partner_id: partnerId,
            referral_source: 'mobile_app',
          }));
        }
      } catch (error) {
        console.error('Error checking partner link:', error);
      }
    };

    checkPartnerLink();
  }, []);

  // Функция для загрузки типов работ
  const loadWorkTypes = async () => {
    setWorkTypesLoading(true);
    try {
      const response = await retryApiCall(() => api.user.getAppSettings());

      if (response.success && response.result) {
        const result = response.result;

        if (result.direction_work) {
          setWorkDirections(result.direction_work);
        }

        if (result.types_work) {
          setWorkTypes(result.types_work);
        }
      }
    } catch (error) {
      console.error('Ошибка при загрузке типов работ:', error);
    } finally {
      setWorkTypesLoading(false);
    }
  };

  // Функция для переключения направления работы
  const toggleWorkDirection = directionKey => {
    const isSelected = selectedDirections.includes(directionKey);

    let newDirections;
    if (isSelected) {
      newDirections = selectedDirections.filter(dir => dir !== directionKey);
      // Убираем все типы работ из этого направления
      const typesToRemove = workTypes[directionKey] || [];
      const newWorkTypes = formData.work_types.filter(
        type => !typesToRemove.some(t => t.key === type),
      );
      handleInputChange('work_types', newWorkTypes);
    } else {
      newDirections = [...selectedDirections, directionKey];
    }

    setSelectedDirections(newDirections);
  };

  // Функция для переключения типа работы
  const toggleWorkType = typeKey => {
    const currentWorkTypes = formData.work_types || [];
    const isSelected = currentWorkTypes.includes(typeKey);

    let newWorkTypes;
    if (isSelected) {
      newWorkTypes = currentWorkTypes.filter(type => type !== typeKey);
    } else {
      newWorkTypes = [...currentWorkTypes, typeKey];
    }

    handleInputChange('work_types', newWorkTypes);

    // Очищаем ошибки при выборе типов работ
    if (newWorkTypes.length > 0) {
      setErrors(prev => prev.filter(error => error.path !== 'work_types'));
    }
  };

  useEffect(() => {
    setErrors([]);
    // Тип роли уже установлен при инициализации, не меняем его
  }, [step]);

  // Загружаем типы работ для исполнителей
  useEffect(() => {
    if (formData.type === 0) {
      loadWorkTypes();
    }
  }, [formData.type]);

  const validate = async () => {
    let userSchema;
    switch (step) {
      case 1:
        userSchema = yup.object({
          email: yup
            .string()
            .email(t('Email is not valid'))
            .required(t('Email is required')),
          name: yup.string().required(t('Name is required')),
          phone: yup.string().required(t('Phone number is required')),
          password: yup
            .string()
            .min(8, t('Password must be at list 8 characters long'))
            .matches(/^[\x21-\x7E]+$/, t('Use Latin letters only'))
            .matches(/^\S*$/, t('Password must not to contain blank spaces')),
          confirmed_password: yup
            .string()
            .oneOf([yup.ref('password'), null], t('Passwords must match')),
        });
        return await userSchema.validate(formData, {abortEarly: false});
      case 2:
        userSchema = yup.object({
          email: yup
            .string()
            .email(t('Email is not valid'))
            .required(t('Email is required')),
          name: yup.string().required(t('Company name is required')),
          phone: yup.string().required(t('Phone number is required')),
          // ✅ ИСПРАВЛЕНО: work_types необязательны при регистрации
          // Пользователь сможет выбрать их позже в профиле или при загрузке лицензии
          // work_types: yup
          //   .array()
          //   .min(1, t('Please select at least one work type')),
          // Валидация файла лицензии будет выполнена отдельно
          password: yup
            .string()
            .min(8, t('Password must be at list 8 characters long'))
            .matches(/^[\x21-\x7E]+$/, t('Use Latin letters only'))
            .matches(/^\S*$/, t('Password must not to contain blank spaces')),
          confirmed_password: yup
            .string()
            .oneOf([yup.ref('password'), null], t('Passwords must match')),
        });
        return await userSchema.validate(formData, {abortEarly: false});
      case 3:
        userSchema = yup.object({
          code: yup
            .string()
            .required(t('Code is required'))
            .matches(/^[0-9]+$/, t('Code must contain only digits'))
            .min(4, t('Code must be exactly 6 digits')),
        });
        return await userSchema.validate(formData, {abortEarly: false});
      default:
        return true;
    }
  };

  // Функция для подготовки данных перед отправкой
  const prepareFormData = data => {
    const preparedData = {
      ...data,
      email: data.email.toLowerCase(),
    };

    // Удаляем work_types - они не используются при регистрации
    delete preparedData.work_types;

    return preparedData;
  };

  const handleSubmit = () => {
    // 🛡️ ЗАЩИТА ОТ ДВОЙНЫХ НАЖАТИЙ
    if (isSubmitting || loading) {
      console.log('⚠️ Submit already in progress, ignoring duplicate request');
      return;
    }

    console.log('✅ Starting registration submit for step:', step);
    setErrors([]);
    setLoading(true);
    setIsSubmitting(true); // Блокируем повторные нажатия

    // ✅ ИСПРАВЛЕНО: Файл лицензии больше не обязателен при регистрации
    // Пользователь сможет загрузить его позже в профиле или при прохождении онбординга
    // if (step === 2 && formData.type === '0' && !licenseFile) {
    //   setErrors([{path: 'license', message: t('License file is required')}]);
    //   setLoading(false);
    //   setIsSubmitting(false);
    //   return;
    // }

    validate()
      .then(() => {
        switch (step) {
          case 1:
            // ✅ Приводим email к нижнему регистру перед отправкой
            const preparedData1 = prepareFormData(formData);
            console.log('LOG Отправляемые данные case 1:', preparedData1);
            // 🔄 Используем retryApiCall для устойчивости к сетевым ошибкам
            return retryApiCall(() =>
              unifiedApi.registration.registrationStart(preparedData1),
            )
              .then(response => {
                console.log('📥 Registration step 1 response:', response);
                if (response.success) {
                  console.log('✅ Step 1 successful, moving to step 3');
                  setStep(3);
                  setLoading(false);
                  setIsSubmitting(false);
                } else if (response.success === false) {
                  console.log('❌ Step 1 failed:', response);
                  // Обработка ошибки от API - показываем уведомление пользователю
                  handleErrorResponse(response, setErrors, {
                    showNotification: true,
                  });
                  setLoading(false);
                  setIsSubmitting(false);
                }
              })
              .catch(e => {
                console.error('🔥 Step 1 exception:', e);
                handleErrorResponse(e, setErrors, {
                  showNotification: true,
                });
                setLoading(false);
                setIsSubmitting(false);
              });
          case 2:
            // ✅ Приводим email к нижнему регистру перед отправкой
            const preparedData2 = prepareFormData(formData);
            console.log('LOG Отправляемые данные case 2:', preparedData2);
            // 🔄 Используем retryApiCall для устойчивости к сетевым ошибкам
            return retryApiCall(() =>
              unifiedApi.registration.registrationStart(preparedData2),
            )
              .then(response => {
                console.log('📥 Registration step 2 response:', response);
                if (response.success) {
                  console.log('✅ Step 2 successful, moving to step 3');
                  setStep(3);
                  setLoading(false);
                  setIsSubmitting(false);
                } else if (response.success === false) {
                  console.log('❌ Step 2 failed:', response);
                  // Обработка ошибки от API - показываем уведомление пользователю
                  handleErrorResponse(response, setErrors, {
                    showNotification: true,
                  });
                  setLoading(false);
                  setIsSubmitting(false);
                }
              })
              .catch(e => {
                console.error('🔥 Step 2 exception:', e);
                handleErrorResponse(e, setErrors, {
                  showNotification: true,
                });
                setLoading(false);
                setIsSubmitting(false);
              });
          case 3:
            // ✅ Приводим email к нижнему регистру перед отправкой
            const preparedData3 = prepareFormData(formData);
            console.log('LOG Отправляемые данные case 3:', preparedData3);
            // 🔄 Используем retryApiCall для устойчивости к сетевым ошибкам (критичный шаг!)
            return retryApiCall(() =>
              unifiedApi.registration.registrationEnd({
                ...preparedData3,
                step: 'confirm',
              }),
            )
              .then(async response => {
                console.log('📥 Registration step 3 (final) response:', response);
                if (response.success) {
                  console.log('✅ Registration completed successfully!');
                  const token = response.token;
                  setApiToken(token);
                  dispatch(login({token: token, userData: response.user}));
                  
                  // 🔧 КРИТИЧЕСКИ ВАЖНО: Даем Redux Persist время сохранить токен
                  // Redux persist работает асинхронно, и если мы сразу перейдем на Loading,
                  // токен может не успеть сохраниться в AsyncStorage
                  console.log('⏳ Waiting for Redux persist to save token...');
                  await new Promise(resolve => setTimeout(resolve, 500));
                  console.log('✅ Redux persist delay completed');

                  // 🧹 ОЧИЩАЕМ СТАРЫЕ ДАННЫЕ ОНБОРДИНГА ДЛЯ НОВОГО ПОЛЬЗОВАТЕЛЯ
                  // Это гарантирует, что новый пользователь начнет с чистого листа
                  // Статус онбординга будет определяться динамически на основе реальных данных:
                  // - verification_status (лицензия)
                  // - portfolio_count (портфолио)
                  // - subscription (активная подписка)
                  // - first_response (первый отклик)
                  console.log('🧹 Clearing old onboarding data for new user...');
                  await resetAllOnboardingProgress();
                  console.log('✅ Onboarding data cleared - status will be determined from real data');

                  // Очищаем partner_id из AsyncStorage после успешной регистрации
                  if (formData.partner_id) {
                    await AsyncStorage.removeItem('pending_partner_id');
                    console.log('Partner ID processed and cleared from storage');
                  }

                  // Загружаем файл лицензии для исполнителей
                  if (formData.type === 0 && licenseFile) {
                    try {
                      const licenseFormData = new FormData();
                      licenseFormData.append('license_file', {
                        uri: licenseFile.fileCopyUri || licenseFile.uri,
                        type: licenseFile.type,
                        name: licenseFile.name,
                      });

                      const licenseResponse = await retryApiCall(() =>
                        api.user.uploadLicense(licenseFormData),
                      );

                      if (licenseResponse.success) {
                        console.log(
                          'License uploaded successfully during registration',
                        );
                      } else {
                        console.error(
                          'Failed to upload license during registration:',
                          licenseResponse.message,
                        );
                        // Не останавливаем регистрацию из-за ошибки загрузки лицензии
                        // Пользователь сможет загрузить ее позже в профиле
                      }
                    } catch (error) {
                      console.error(
                        'Error uploading license during registration:',
                        error,
                      );
                      // Не останавливаем регистрацию из-за ошибки загрузки лицензии
                    }
                  }

                  // Отправляем язык пользователя на сервер
                  try {
                    const currentLanguage = i18n.language || 'en-US';
                    const languageResponse = await retryApiCall(() =>
                      unifiedApi.user.apiUserSettingsUpdateCorrect({
                        localization: currentLanguage,
                      }),
                    );

                    if (languageResponse.success) {
                      console.log(
                        'User language preference saved:',
                        currentLanguage,
                      );
                    } else {
                      console.error(
                        'Failed to save language preference:',
                        languageResponse.message,
                      );
                    }
                  } catch (error) {
                    console.error('Error saving language preference:', error);
                    // Не останавливаем регистрацию из-за ошибки сохранения языка
                  }

                  // Переходим на Loading, который проверит токен и перенаправит на нужный экран
                  setLoading(false);
                  setIsSubmitting(false);
                  console.log('🎯 Navigating to Loading for proper redirect');
                  return navigation.reset({
                    index: 0,
                    routes: [{name: 'Loading'}],
                  });
                } else if (response.success === false) {
                  console.log('❌ Registration step 3 failed:', response);
                  // Обработка ошибки от API - показываем уведомление пользователю
                  handleErrorResponse(response, setErrors, {
                    showNotification: true,
                  });
                  setLoading(false);
                  setIsSubmitting(false);
                }
              })
              .catch(e => {
                console.error('🔥 Registration step 3 exception:', e);
                handleErrorResponse(e, setErrors, {
                  showNotification: true,
                });
                setLoading(false);
                setIsSubmitting(false);
              });
          default:
            return;
        }
      })
      .catch(e => {
        console.error('❌ Validation error:', e);
        console.error('❌ Validation failed fields:', e.inner?.map(err => ({
          field: err.path,
          message: err.message,
        })));
        console.error('❌ Current formData:', {
          type: formData.type,
          email: formData.email ? '✓' : '✗',
          name: formData.name ? '✓' : '✗',
          phone: formData.phone ? '✓' : '✗',
          password: formData.password ? '✓' : '✗',
          confirmed_password: formData.confirmed_password ? '✓' : '✗',
          birthDate: formData.birthDate ? '✓' : '✗',
          work_types: formData.work_types?.length || 0,
        });
        
        // ✅ ИСПРАВЛЕНО: Показываем уведомление пользователю о первой ошибке валидации
        if (e.inner && e.inner.length > 0) {
          const firstError = e.inner[0];
          handleErrorResponse(
            {
              success: false,
              message: firstError.message,
              errors: e.inner,
            },
            () => {}, // Не используем setErrors здесь, чтобы не перезаписать
            {showNotification: true}
          );
        }
        
        setErrors(innerToArray(e.inner));
        setLoading(false);
        setIsSubmitting(false);
      });
  };

  return {
    step,
    setStep,
    formData,
    errors,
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
  };
}

export const innerToArray = inner => {
  return inner.map(e => ({path: e.path, message: e.message}));
};
