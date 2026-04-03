import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Image,
  Dimensions,
  Alert,
  Animated,
  PanResponder,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';
import DocumentPicker from 'react-native-document-picker';
import {launchImageLibrary} from 'react-native-image-picker';
import {unifiedApi} from '../../../services/unified-api';
import {getWorkDirectionName} from '../../../utils/workTranslations';
import DirectionCard from './DirectionCard';
import {useSelector, useDispatch} from 'react-redux';
import {store} from '../../../redux/store/dev';
import {api, retryApiCall} from '../../../services';
import config from '../../../config';
import ImageViewerModal from '../../../components/premium/ImageViewerModal';

const {width: screenWidth} = Dimensions.get('window');

/**
 * Шторка для загрузки лицензии
 */
const LicenseUploadSheet = ({
  visible, 
  onClose, 
  onSubmit, 
  onDirectionChanged, 
  licenseStatus: propLicenseStatus, 
  hasWorkDirection: propHasWorkDirection,
  userData: propUserData // ✅ Принимаем userData из props
}) => {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const reduxUserData = useSelector(state => state.auth.userData);
  const dispatch = useDispatch();
  const scrollViewRef = React.useRef(null); // Добавляем ref для ScrollView
  const fileInfoRef = React.useRef(null); // ✅ Ref для секции с загруженным файлом
  
  // 🎨 Анимация для плавного открытия/закрытия шторки
  const modalTranslateY = useRef(new Animated.Value(0)).current;

  // 🎨 PanResponder для свайпа вниз (как у менеджера)
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Определяем что это вертикальный свайп
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        // Двигаем шторку вниз с эффектом сопротивления
        if (gestureState.dy > 0) {
          const resistance = 1 - Math.min(gestureState.dy / 1000, 0.5);
          modalTranslateY.setValue(gestureState.dy * resistance);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const {dy, vy} = gestureState;
        // Закрываем если свайп > 80px или быстрый свайп > 40px
        const shouldClose = dy > 80 || (dy > 40 && vy > 0.5);
        
        if (shouldClose) {
          // Плавное закрытие с учетом скорости свайпа
          const velocity = Math.max(vy, 1);
          const duration = Math.min(300 / velocity, 250);
          
          Animated.timing(modalTranslateY, {
            toValue: 800,
            duration: duration,
            useNativeDriver: true,
            easing: (t) => t * (2 - t), // easeOut
          }).start(() => {
            modalTranslateY.setValue(0);
            handleClose();
          });
        } else {
          // Возвращаем шторку на место с bounce эффектом
          Animated.spring(modalTranslateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
            velocity: -vy,
          }).start();
        }
      },
    })
  ).current;

  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedDirection, setSelectedDirection] = useState(null);
  const [currentDirection, setCurrentDirection] = useState(null); // Текущее направление пользователя
  const [isEditingDirection, setIsEditingDirection] = useState(false); // Режим редактирования
  const [directions, setDirections] = useState([]);
  const [directionsLoading, setDirectionsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showFileOptions, setShowFileOptions] = useState(false); // Показывать ли опции выбора файла
  const [imageViewerVisible, setImageViewerVisible] = useState(false); // ✅ Для ImageViewer

  // ✅ Используем userData из props (актуальные из useWorkerMainScreen) или fallback на Redux
  const userData = propUserData || reduxUserData;
  
  // 🔍 DEBUG: Логируем props и userData для отладки
  useEffect(() => {
    if (visible) {
      console.log('📥 [LicenseUploadSheet] Props updated:', {
        propLicenseStatus,
        propHasWorkDirection,
        propUserData_license_file_path: propUserData?.license_file_path,
        reduxUserData_license_file_path: reduxUserData?.license_file_path,
        final_license_file_path: userData?.license_file_path,
      });
    }
  }, [visible, propUserData?.license_file_path, reduxUserData?.license_file_path, propLicenseStatus]);
  
  // ✅ Используем переданный статус из props (из useWorkerMainScreen) вместо Redux
  const hasUploadedLicense = userData?.license_file_path;
  const verificationStatus = propLicenseStatus !== undefined ? propLicenseStatus : userData?.verification_status;
  // 0 = Pending, 1 = Approved, 2 = Rejected, 3 = NotRequired, 4 = NotUploaded
  const isLicensePending = verificationStatus === 0;
  const isLicenseVerified = verificationStatus === 1;
  
  // Проверяем, изменилось ли направление
  // Если направление изменилось или в режиме редактирования, лицензия больше не актуальна
  const isDirectionChanged = isEditingDirection || (selectedDirection && selectedDirection !== currentDirection);
  
  // Показываем блок с загруженной лицензией (Pending) только если:
  // 1. Лицензия загружена
  // 2. Лицензия в статусе Pending
  // 3. Направление НЕ изменилось
  const shouldShowUploadedLicense = hasUploadedLicense && isLicensePending && !isDirectionChanged;
  
  // Показываем блок с верифицированной лицензией только если:
  // 1. Лицензия загружена
  // 2. Лицензия верифицирована (статус = 1)
  // 3. Направление НЕ изменилось
  const shouldShowVerifiedLicense = hasUploadedLicense && isLicenseVerified && !isDirectionChanged;
  
  // ✅ Логируем для отладки
  console.log('🔍 LicenseUploadSheet license check:', {
    hasUploadedLicense: !!hasUploadedLicense,
    license_file_path: userData?.license_file_path,
    verificationStatus,
    propLicenseStatus,
    isLicensePending,
    isDirectionChanged,
    shouldShowUploadedLicense,
    currentDirection,
    selectedDirection,
    isEditingDirection,
  });
  
  // Извлекаем имя файла из пути
  const getFileName = (filePath) => {
    if (!filePath) return '';
    const parts = filePath.split('/');
    return parts[parts.length - 1];
  };

  // Функция для просмотра файла лицензии
  const handleViewLicense = () => {
    console.log('🔍 handleViewLicense called');
    console.log('📁 license_file_path:', userData?.license_file_path);
    if (userData?.license_file_path) {
      // Добавляем /api/ перед путем к файлу если его нет
      const filePath = userData.license_file_path.startsWith('api/') 
        ? userData.license_file_path 
        : `api/${userData.license_file_path}`;
      const fullUrl = `${config.siteUrl.replace(/\/$/, '')}/${filePath}`;
      console.log('✅ Opening ImageViewer with URL:', fullUrl);
      // ✅ Открываем ImageViewer вместо браузера
      setImageViewerVisible(true);
    } else {
      console.log('❌ No license file path');
    }
  };

  // Загружаем направления при открытии шторки
  useEffect(() => {
    console.log('🔍 LicenseUploadSheet: Visible changed:', visible);
    if (visible) {
      loadDirections();
      loadCurrentDirection();
    } else {
      // Сбрасываем состояние при закрытии
      setIsEditingDirection(false);
      setSelectedFile(null);
      setShowFileOptions(false);
    }
  }, [visible]);

  // ✅ Логируем изменения verification_status для отладки (только если visible = true)
  useEffect(() => {
    if (visible) {
      console.log('🔍 LicenseUploadSheet: Verification status changed:', {
        license_file_path: userData?.license_file_path,
        verification_status: userData?.verification_status,
      });
    }
  }, [userData?.license_file_path, userData?.verification_status, visible]);

  // ✅ Автоскролл к секции с загруженным файлом
  useEffect(() => {
    if (visible && hasUploadedLicense && isLicensePending && fileInfoRef.current) {
      // Небольшая задержка чтобы контент успел отрендериться
      setTimeout(() => {
        fileInfoRef.current?.measureLayout(
          scrollViewRef.current?.getInnerViewNode(),
          (x, y) => {
            scrollViewRef.current?.scrollTo({y: y - 20, animated: true});
          },
          () => {
            console.warn('Failed to measure file info section');
          }
        );
      }, 300);
    }
  }, [visible, hasUploadedLicense, isLicensePending]);

  // Debug: логируем состояние
  console.log('🔍 LicenseUploadSheet render:', {
    visible,
    directionsCount: directions.length,
    directionsLoading,
    selectedDirection,
    selectedFile: !!selectedFile,
  });

  // Маппинг направлений с иконками (как на главном экране заказчика)
  const directionsWithIcons = [
    {
      key: 'repair_and_construction',
      icon: require('../../../images/categories/01_repair_construction_FINAL.png'),
      nameKey: 'category_repair_construction',
    },
    {
      key: 'handyman_services',
      icon: require('../../../images/categories/02_handyman_services.png'),
      nameKey: 'category_handyman',
    },
    {
      key: 'air_conditioning',
      icon: require('../../../images/categories/03_air_conditioning.png'),
      nameKey: 'category_air_conditioning',
    },
    {
      key: 'painting_and_finishing',
      icon: require('../../../images/categories/04_painting_finishing.png'),
      nameKey: 'category_painting',
    },
    {
      key: 'electrical',
      icon: require('../../../images/categories/05_electrical.png'),
      nameKey: 'category_electrical',
    },
    {
      key: 'plumbing',
      icon: require('../../../images/categories/06_plumbing.png'),
      nameKey: 'category_plumbing',
    },
    {
      key: 'cleaning',
      icon: require('../../../images/categories/07_cleaning.png'),
      nameKey: 'category_cleaning',
    },
    {
      key: 'custom_furniture',
      icon: require('../../../images/categories/08_custom_furniture.png'),
      nameKey: 'category_furniture',
    },
    {
      key: 'interior_design',
      icon: require('../../../images/categories/09_interior_design.png'),
      nameKey: 'category_interior_design',
    },
    {
      key: 'landscape_design',
      icon: require('../../../images/categories/10_landscape_design.png'),
      nameKey: 'category_landscape',
    },
    {
      key: 'roofing_and_facade',
      icon: require('../../../images/categories/11_roofing_facade.png'),
      nameKey: 'category_roofing',
    },
    {
      key: 'building_construction',
      icon: require('../../../images/categories/12_building_construction.png'),
      nameKey: 'category_building',
    },
  ];

  const loadDirections = async () => {
    console.log('🔍 LicenseUploadSheet: Loading directions...');
    setDirectionsLoading(true);
    try {
      // Используем предопределенные направления с иконками
      const formattedDirections = directionsWithIcons.map(dir => ({
        ...dir,
        name: t(dir.nameKey),
      }));
      console.log('🔍 LicenseUploadSheet: Loaded directions:', formattedDirections.length);
      setDirections(formattedDirections);
    } catch (error) {
      console.error('❌ LicenseUploadSheet: Error loading directions:', error);
    } finally {
      setDirectionsLoading(false);
    }
  };

  // Загружаем текущее направление пользователя
  const loadCurrentDirection = async () => {
    try {
      console.log('🔍 LicenseUploadSheet: Loading current direction...');
      const response = await unifiedApi.user.getWorkSettings();
      
      if (response.success && response.result && response.result.length > 0) {
        const currentDir = response.result[0].direction;
        console.log('✅ Current direction:', currentDir);
        setCurrentDirection(currentDir);
        setSelectedDirection(currentDir);
        // Не включаем режим редактирования по умолчанию
        setIsEditingDirection(false);
      } else {
        // Нет направления - включаем режим редактирования
        console.log('⚠️ No current direction found, enabling edit mode');
        setIsEditingDirection(true);
      }
    } catch (error) {
      console.error('❌ Error loading current direction:', error);
      // При ошибке включаем режим редактирования
      setIsEditingDirection(true);
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.images, DocumentPicker.types.pdf],
      });
      
      setSelectedFile({
        uri: result[0].uri,
        name: result[0].name,
        type: result[0].type,
      });
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        console.error('Document picker error:', err);
      }
    }
  };

  const handlePickImage = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 2000,
        maxHeight: 2000,
      },
      response => {
        if (response.didCancel) return;
        if (response.errorCode) {
          console.error('Image picker error:', response.errorMessage);
          return;
        }

        const asset = response.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.fileName || 'license.jpg',
          type: asset.type || 'image/jpeg',
        });
      },
    );
  };

  const handleSubmit = async () => {
    if (!selectedFile || !selectedDirection) return;

    setUploading(true);
    try {
      await onSubmit({
        file: selectedFile,
        direction: selectedDirection,
      });
      
      // ✅ НЕ закрываем шторку, а прокручиваем к секции с загруженным файлом
      setSelectedFile(null);
      setSelectedDirection(null);
      setShowFileOptions(false);
      
      // Обновляем текущее направление
      setCurrentDirection(selectedDirection);
      
      // Прокручиваем к секции с загруженным файлом
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({animated: true});
      }, 500); // Даем время на обновление Redux и перерендер
      
      // НЕ вызываем onClose() - оставляем шторку открытой
    } catch (error) {
      console.error('Upload error:', error);
      const errorMsg = error?.message || error?.toString() || 'Upload failed';
      Alert.alert(
        'Upload Error',
        errorMsg,
        [{text: 'OK'}]
      );
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setSelectedDirection(null);
    setShowFileOptions(false);
    onClose();
  };

  const handleSelectFileClick = () => {
    if (!selectedDirection) return;
    setShowFileOptions(true);
  };

  // Сохранение направления без загрузки лицензии
  const handleSaveDirection = async () => {
    if (!selectedDirection) return;

    setUploading(true);
    try {
      console.log('💾 Saving work direction:', selectedDirection);
      
      const response = await unifiedApi.user.setWorkSettings({
        'work-settings': [
          {
            direction: selectedDirection,
            types: [], // Типы работ необязательны
          },
        ],
      });

      console.log('📥 setWorkSettings response:', response);

      if (response.success) {
        console.log('✅ Direction saved successfully');
        
        // 🔄 КРИТИЧНО: Обновляем userData в Redux после смены направления
        // Бэкенд автоматически сбрасывает verification_status и license_file_path
        console.log('🔄 Refreshing userData from server...');
        
        try {
          const userDataResponse = await unifiedApi.user.apiUserMe();
          console.log('📥 User data response:', JSON.stringify(userDataResponse, null, 2));
          
          if (userDataResponse.success) {
            // ✅ ИСПРАВЛЕНИЕ: Правильно извлекаем user data из вложенных структур
            let freshUserData = null;
            
            // Приоритет: сначала ищем вложенный user объект, потом плоские данные
            if (userDataResponse.data?.user) {
              freshUserData = userDataResponse.data.user;
            } else if (userDataResponse.result?.user) {
              freshUserData = userDataResponse.result.user;
            } else if (userDataResponse.user) {
              freshUserData = userDataResponse.user;
            } else if (userDataResponse.data) {
              freshUserData = userDataResponse.data;
            } else if (userDataResponse.result) {
              freshUserData = userDataResponse.result;
            }
            
            console.log('📥 Fresh user data keys:', Object.keys(freshUserData || {}));
            
            if (freshUserData && freshUserData.id) {
              console.log('✅ Updated user data after direction change');
              console.log('🔍 New verification_status:', freshUserData.verification_status);
              console.log('🔍 New license_file_path:', freshUserData.license_file_path);
              console.log('🔍 New work_settings:', freshUserData.work_settings);
              
              dispatch({type: 'SET_USERDATA', payload: freshUserData});
              
              // 🔄 FALLBACK: Если WebSocket не сработает за 1 секунду, обновим еще раз
              setTimeout(async () => {
                console.log('🔄 Fallback: Checking if Redux was updated...');
                const currentUserData = store.getState().auth.userData;
                console.log('🔍 Current Redux verification_status:', currentUserData?.verification_status);
                
                // Если Redux все еще показывает старое состояние - обновим снова
                if (currentUserData?.verification_status === 0 || currentUserData?.license_file_path) {
                  console.log('⚠️ Redux not updated! Forcing refresh...');
                  const retryResponse = await unifiedApi.user.apiUserMe();
                  if (retryResponse.success) {
                    // ✅ ИСПРАВЛЕНИЕ: Правильно извлекаем user data при retry
                    let retryData = null;
                    // Приоритет: сначала ищем вложенный user объект, потом плоские данные
                    if (retryResponse.data?.user) {
                      retryData = retryResponse.data.user;
                    } else if (retryResponse.result?.user) {
                      retryData = retryResponse.result.user;
                    } else if (retryResponse.user) {
                      retryData = retryResponse.user;
                    } else if (retryResponse.data) {
                      retryData = retryResponse.data;
                    } else if (retryResponse.result) {
                      retryData = retryResponse.result;
                    }
                    
                    if (retryData && retryData.id) {
                      dispatch({type: 'SET_USERDATA', payload: retryData});
                      console.log('✅ Forced Redux update complete');
                    }
                  }
                } else {
                  console.log('✅ Redux is up to date');
                }
              }, 1000);
            } else {
              console.warn('⚠️ No valid user data in response');
            }
          } else {
            console.warn('⚠️ User data fetch unsuccessful:', userDataResponse);
          }
        } catch (error) {
          console.error('❌ Error refreshing user data:', error);
          console.error('Error details:', error.message, error.stack);
        }
        
        // ✅ Уведомляем родительский компонент об изменении направления
        if (onDirectionChanged) {
          onDirectionChanged();
        }
        
        // Обновляем текущее направление
        setCurrentDirection(selectedDirection);
        // Выходим из режима редактирования
        setIsEditingDirection(false);
        // Очищаем выбранный файл если был
        setSelectedFile(null);
        setShowFileOptions(false);
        
        // ✅ Прокручиваем вниз к секции загрузки файла вместо закрытия шторки
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({animated: true});
        }, 300);
      } else {
        console.error('❌ Failed to save direction:', response);
        const errorMsg = response.message || 'Failed to save direction. Please try again.';
        alert(errorMsg);
      }
    } catch (error) {
      console.error('❌ Error saving direction:', error);
      alert('Failed to save direction. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const canSubmit = selectedFile && selectedDirection;
  const canSaveDirection = 
    isEditingDirection && 
    selectedDirection && 
    selectedDirection !== currentDirection && 
    !uploading;

  if (!visible) return null;

  return (
    <>
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
        {/* Overlay для закрытия при клике вне шторки */}
        <TouchableOpacity
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
          activeOpacity={1}
          onPress={handleClose}
        />
        
        {/* Анимированная шторка */}
        <Animated.View
          style={{
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            height: '90%',
            paddingTop: 8,
            paddingBottom: insets.bottom + 24,
            transform: [{translateY: modalTranslateY}],
          }}>
          
          {/* Ручка для свайпа */}
          <View {...panResponder.panHandlers}>
            <View
              style={{
                width: 36,
                height: 4,
                backgroundColor: '#E5E7EB',
                borderRadius: 2,
                alignSelf: 'center',
                marginTop: 8,
                marginBottom: 16,
              }}
            />
          </View>
          
          {/* Заголовок */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 24,
              marginBottom: 20,
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#D1FAE5',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 12,
                }}>
                <Ionicons name="document-text" size={22} color="#10B981" />
              </View>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: '#111827',
                }}>
                {t('worker_onboarding_step2_title')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: '#F3F4F6',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Ionicons name="close" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={{flex: 1, paddingHorizontal: 24}}
            contentContainerStyle={{paddingBottom: 20}}
            showsVerticalScrollIndicator={false}>
            {/* Информационный блок */}
            <View
              style={{
                backgroundColor: '#F0FDF4',
                borderWidth: 2,
                borderColor: '#10B981',
                borderRadius: 16,
                padding: 20,
                marginBottom: 24,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  marginBottom: 12,
                }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: '#10B981',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 12,
                  }}>
                  <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
                </View>
                <View style={{flex: 1}}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: '700',
                      color: '#065F46',
                      marginBottom: 6,
                    }}>
                    {t('license_info_title')}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '400',
                      color: '#047857',
                      lineHeight: 20,
                    }}>
                    {t('license_info_desc')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Выбор направления работ */}
            <View style={{marginBottom: 24}}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: '#111827',
                  }}>
                  {t('license_select_direction')} <Text style={{color: '#EF4444'}}>*</Text>
                </Text>

                {/* Кнопка редактирования (показывается только если направление уже выбрано) */}
                {currentDirection && !isEditingDirection && (
                  <TouchableOpacity
                    onPress={() => setIsEditingDirection(true)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#EBF5FF',
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}>
                    <Ionicons name="create-outline" size={16} color="#3B82F6" />
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: '#3B82F6',
                        marginLeft: 6,
                      }}>
                      {t('Edit')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Предупреждение о смене направления */}
              {currentDirection && isEditingDirection && (
                <View
                  style={{
                    backgroundColor: '#FEF3C7',
                    borderLeftWidth: 3,
                    borderLeftColor: '#F59E0B',
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 16,
                  }}>
                  <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                    <Ionicons
                      name="warning"
                      size={18}
                      color="#D97706"
                      style={{marginRight: 8, marginTop: 2}}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        fontWeight: '500',
                        color: '#92400E',
                        lineHeight: 18,
                      }}>
                      {t('Changing work direction will reset your license verification. You will need to upload a new license.')}
                    </Text>
                  </View>
                </View>
              )}

              {directionsLoading ? (
                <View
                  style={{
                    padding: 24,
                    alignItems: 'center',
                  }}>
                  <ActivityIndicator size="small" color="#10B981" />
                </View>
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    marginHorizontal: -6,
                  }}>
                  {directions.map((direction, index) => {
                    const cardWidth = (screenWidth - 48 - 36) / 2; // 48 padding + 36 gaps
                    return (
                      <View
                        key={direction.key}
                        style={{
                          paddingHorizontal: 6,
                          paddingVertical: 6,
                          width: '50%',
                          opacity: !isEditingDirection && selectedDirection !== direction.key ? 0.4 : 1,
                        }}>
                        <DirectionCard
                          direction={direction}
                          isSelected={selectedDirection === direction.key}
                          onPress={() => {
                            // Разрешаем выбор только в режиме редактирования
                            if (isEditingDirection) {
                              setSelectedDirection(direction.key);
                            }
                          }}
                        />
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Область загрузки */}
            {shouldShowVerifiedLicense ? (
              /* Информация о верифицированной лицензии (когда статус = Verified) */
              <View style={{marginBottom: 24}}>
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: '#10B981',
                    padding: 20,
                    marginBottom: 16,
                  }}>
                  {/* Иконка и заголовок */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginBottom: 16,
                    }}>
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: '#10B981',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginRight: 12,
                      }}>
                      <Ionicons name="checkmark-circle" size={28} color="#FFFFFF" />
                    </View>
                    <View style={{flex: 1}}>
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: '700',
                          color: '#065F46',
                          marginBottom: 4,
                        }}>
                        {t('license_verified_title')}
                      </Text>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '400',
                          color: '#059669',
                        }}>
                        {t('license_verified_success')}
                      </Text>
                    </View>
                  </View>

                  {/* Информация о файле */}
                  <View
                    style={{
                      backgroundColor: '#D1FAE5',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 12,
                    }}>
                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8}}>
                      <Ionicons
                        name="document-text"
                        size={20}
                        color="#059669"
                        style={{marginRight: 8}}
                      />
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '600',
                          color: '#065F46',
                        }}>
                        {t('license_file_name')}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '400',
                        color: '#047857',
                        marginLeft: 28,
                      }}
                      numberOfLines={2}>
                      {getFileName(userData.license_file_path)}
                    </Text>
                  </View>

                  {/* Кнопка просмотра файла */}
                  <TouchableOpacity
                    onPress={handleViewLicense}
                    style={{
                      backgroundColor: '#10B981',
                      borderRadius: 12,
                      padding: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Ionicons
                      name="eye-outline"
                      size={20}
                      color="#FFFFFF"
                      style={{marginRight: 8}}
                    />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '600',
                        color: '#FFFFFF',
                      }}>
                      {t('license_view_file')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Зеленый дисклеймер */}
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderLeftWidth: 3,
                    borderLeftColor: '#10B981',
                    borderRadius: 12,
                    padding: 12,
                  }}>
                  <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                    <Ionicons
                      name="shield-checkmark"
                      size={18}
                      color="#059669"
                      style={{marginRight: 8, marginTop: 2}}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '500',
                        color: '#065F46',
                        lineHeight: 18,
                      }}>
                      {t('license_verified_desc')}
                    </Text>
                  </View>
                </View>
              </View>
            ) : shouldShowUploadedLicense ? (
              /* Информация о загруженном файле (когда лицензия в статусе Pending) */
              <View ref={fileInfoRef} style={{marginBottom: 24}}>
                <View
                  style={{
                    backgroundColor: '#FEF3C7',
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: '#F59E0B',
                    padding: 20,
                    marginBottom: 16,
                  }}>
                  {/* Иконка и заголовок */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginBottom: 16,
                    }}>
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: '#FCD34D',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginRight: 12,
                      }}>
                      <Ionicons name="hourglass-outline" size={24} color="#92400E" />
                    </View>
                    <View style={{flex: 1}}>
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: '700',
                          color: '#92400E',
                          marginBottom: 4,
                        }}>
                        {t('license_uploaded_title')}
                      </Text>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '400',
                          color: '#D97706',
                        }}>
                        {t('license_verification_pending')}
                      </Text>
                    </View>
                  </View>

                  {/* Информация о файле */}
                  <View
                    style={{
                      backgroundColor: '#FFFBEB',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 12,
                    }}>
                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8}}>
                      <Ionicons
                        name="document-text"
                        size={20}
                        color="#D97706"
                        style={{marginRight: 8}}
                      />
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '600',
                          color: '#92400E',
                        }}>
                        {t('license_file_name')}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '400',
                        color: '#78350F',
                        marginLeft: 28,
                      }}
                      numberOfLines={2}>
                      {getFileName(userData.license_file_path)}
                    </Text>
                  </View>

                  {/* Время верификации */}
                  <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                    <Ionicons
                      name="time-outline"
                      size={18}
                      color="#D97706"
                      style={{marginRight: 8, marginTop: 2}}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        fontWeight: '500',
                        color: '#92400E',
                        lineHeight: 18,
                      }}>
                      {t('license_verification_time')}
                    </Text>
                  </View>
                </View>

                {/* Дополнительное описание */}
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderLeftWidth: 3,
                    borderLeftColor: '#10B981',
                    borderRadius: 12,
                    padding: 12,
                  }}>
                  <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#059669"
                      style={{marginRight: 8, marginTop: 2}}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '500',
                        color: '#065F46',
                        lineHeight: 18,
                      }}>
                      {t('license_uploaded_desc')}
                    </Text>
                  </View>
                </View>
              </View>
            ) : !showFileOptions && !selectedFile ? (
              /* Кнопка "Выбрать файл" */
              <TouchableOpacity
                onPress={handleSelectFileClick}
                disabled={!selectedDirection}
                style={{
                  backgroundColor: !selectedDirection ? '#F3F4F6' : '#FFFFFF',
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: !selectedDirection ? '#E5E7EB' : '#10B981',
                  padding: 20,
                  alignItems: 'center',
                  marginBottom: 24,
                }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: !selectedDirection ? '#E5E7EB' : '#D1FAE5',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}>
                  <Ionicons
                    name="cloud-upload-outline"
                    size={28}
                    color={!selectedDirection ? '#9CA3AF' : '#10B981'}
                  />
                </View>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: !selectedDirection ? '#9CA3AF' : '#111827',
                    marginBottom: 4,
                  }}>
                  {t('license_upload_select')}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '400',
                    color: '#6B7280',
                    textAlign: 'center',
                  }}>
                  {!selectedDirection
                    ? t('license_select_direction_first')
                    : t('license_upload_click_to_select')}
                </Text>
              </TouchableOpacity>
            ) : showFileOptions && !selectedFile ? (
              /* Опции выбора файла */
              <View style={{marginBottom: 24}}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: '#111827',
                    marginBottom: 12,
                  }}>
                  {t('license_upload_select')}
                </Text>

                {/* Опция 1: Сфотографировать */}
                <TouchableOpacity
                  onPress={handlePickImage}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderWidth: 2,
                    borderColor: '#10B981',
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: '#D1FAE5',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginRight: 16,
                    }}>
                    <Ionicons name="camera" size={24} color="#10B981" />
                  </View>
                  <View style={{flex: 1}}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: 4,
                      }}>
                      {t('license_upload_photo')}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '400',
                        color: '#6B7280',
                      }}>
                      {t('license_upload_photo_desc')}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
                </TouchableOpacity>

                {/* Опция 2: Выбрать файл */}
                <TouchableOpacity
                  onPress={handlePickDocument}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderWidth: 2,
                    borderColor: '#E5E7EB',
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: '#EBF5FF',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginRight: 16,
                    }}>
                    <Ionicons name="document" size={24} color="#3B82F6" />
                  </View>
                  <View style={{flex: 1}}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: 4,
                      }}>
                      {t('license_upload_document')}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '400',
                        color: '#6B7280',
                      }}>
                      {t('license_upload_document_desc')}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
                </TouchableOpacity>

                {/* Кнопка назад */}
                <TouchableOpacity
                  onPress={() => setShowFileOptions(false)}
                  style={{
                    alignItems: 'center',
                    paddingVertical: 12,
                  }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: '#6B7280',
                    }}>
                    {t('Back')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : selectedFile ? (
              /* Превью выбранного файла */
              <View style={{marginBottom: 24}}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: '#111827',
                    marginBottom: 12,
                  }}>
                  {t('license_upload_selected')}
                </Text>

                <View
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 2,
                    borderColor: '#10B981',
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 12,
                  }}>
                  {selectedFile.type?.startsWith('image/') ? (
                    <Image
                      source={{uri: selectedFile.uri}}
                      style={{
                        width: '100%',
                        height: 200,
                        borderRadius: 12,
                        marginBottom: 12,
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: '100%',
                        height: 120,
                        borderRadius: 12,
                        backgroundColor: '#EBF5FF',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginBottom: 12,
                      }}>
                      <Ionicons name="document" size={48} color="#3B82F6" />
                    </View>
                  )}

                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#10B981"
                      style={{marginRight: 8}}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 14,
                        fontWeight: '500',
                        color: '#111827',
                      }}
                      numberOfLines={1}>
                      {selectedFile.name}
                    </Text>
                  </View>
                </View>

                {/* Кнопка изменить */}
                <TouchableOpacity
                  onPress={() => {
                    setSelectedFile(null);
                    setShowFileOptions(true);
                  }}
                  style={{
                    backgroundColor: '#F3F4F6',
                    borderRadius: 12,
                    padding: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons
                    name="repeat"
                    size={18}
                    color="#6B7280"
                    style={{marginRight: 8}}
                  />
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: '#6B7280',
                    }}>
                    {t('license_upload_change')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </ScrollView>

          {/* Кнопка "Сохранить" (плавающая поверх контента) */}
          {canSaveDirection && (
            <View
              style={{
                position: 'absolute',
                bottom: insets.bottom + 100, // Над кнопкой Upload License
                left: 24,
                right: 24,
                zIndex: 10,
              }}>
              <TouchableOpacity
                onPress={handleSaveDirection}
                disabled={uploading}
                style={{
                  backgroundColor: '#3B82F6',
                  borderRadius: 16,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.25,
                  shadowRadius: 16,
                  elevation: 8,
                }}>
                {uploading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color="#FFFFFF"
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: '#FFFFFF',
                        textTransform: 'capitalize',
                      }}>
                      Save
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Кнопка отправки */}
          {/* Показываем кнопку только если лицензия НЕ загружена, НЕ в статусе Pending и НЕ верифицирована */}
          {!shouldShowUploadedLicense && !shouldShowVerifiedLicense && (
            <View style={{paddingHorizontal: 24, marginTop: 8}}>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={!canSubmit || uploading}
                style={{
                  backgroundColor:
                    !canSubmit || uploading ? '#D1D5DB' : '#10B981',
                  borderRadius: 16,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {uploading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: '#FFFFFF',
                        marginRight: 8,
                      }}>
                      {t('license_upload_submit')}
                    </Text>
                    <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>

              {/* Дисклеймер про время проверки */}
              <View
                style={{
                  marginTop: 16,
                  backgroundColor: '#FEF3C7',
                  borderLeftWidth: 3,
                  borderLeftColor: '#F59E0B',
                  borderRadius: 12,
                  padding: 12,
                }}>
                <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                  <Ionicons
                    name="time-outline"
                    size={18}
                    color="#D97706"
                    style={{marginRight: 8, marginTop: 2}}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 12,
                      fontWeight: '500',
                      color: '#92400E',
                      lineHeight: 18,
                    }}>
                    {t('license_verification_disclaimer')}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>

    {/* ImageViewer для просмотра лицензии */}
    {userData?.license_file_path && (
      <ImageViewerModal
        visible={imageViewerVisible}
        images={[{
          url: `${config.siteUrl.replace(/\/$/, '')}/${
            userData.license_file_path.startsWith('api/') 
              ? userData.license_file_path 
              : `api/${userData.license_file_path}`
          }`
        }]}
        initialIndex={0}
        getImageUrl={(item) => item.url}
        onClose={() => setImageViewerVisible(false)}
      />
    )}
  </>
  );
};

export default LicenseUploadSheet;

