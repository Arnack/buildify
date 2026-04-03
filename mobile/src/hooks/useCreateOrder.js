import {useState, useEffect, useCallback} from 'react';
import {Alert, Platform, PermissionsAndroid} from 'react-native';
import {notifyError, notifySuccess, showConfirm} from '../services/notify';
import DocumentPicker from 'react-native-document-picker';
import {api, retryApiCall} from '../services/index';
import {useTranslation} from 'react-i18next';
import {handleErrorResponse} from '../services/utils';
import config from '../config';
import FileViewer from 'react-native-file-viewer';
import RNFS from 'react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import {launchImageLibrary} from 'react-native-image-picker';
import {useDispatch} from 'react-redux';
import {setUnreadCount} from '../redux/reducers/notifications';

export const useCreateOrder = (navigation, route) => {
  const {t} = useTranslation();
  const dispatch = useDispatch();

  // Получаем начальные данные из route параметров
  const initialData = route?.params || {};
  const {initialDescription, initialAttachments, designData, preselectedCategoryId} = initialData;
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1); // Начинаем сразу с выбора категории (стандартный флоу)
  const [formData, setFormData] = useState({
    // Шаг 1-2: Категория и подкатегория
    category: null,
    subcategory: null,
    
    // Шаг 3: Основная информация
    name: '',
    city: '',
    address: '',
    housing_type: null,
    total_area: '',
    ceiling_height: '',
    latitude: 25.2048, // Dubai coordinates as default
    longitude: 55.2708,
    
    // Шаг 4: Детали и финализация
    work_date: '',
    description: initialDescription || '',
    maximum_price: '',
    attachment_ids: [],
    
    // Автоматически устанавливаемые
    date_type: 'single',
    
    // Убранные поля (не используем)
    // full_address, housing_condition, housing_preparation_level, bathroom_type,
    // work_time, start_date, start_time, end_date, end_time
  });
  const [errors, setErrors] = useState([]);
  const [attachments, setAttachments] = useState([]);

  const [isGalleryModalVisible, setIsGalleryModalVisible] = useState(false);
  const [selectedGalleryFiles, setSelectedGalleryFiles] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]); // Файлы из галереи устройства

  // Инициализация attachments из designData
  useEffect(() => {
    const initializeDesignAttachments = async () => {
      if (initialAttachments && initialAttachments.length > 0) {
        try {
          setLoading(true);
          console.log('Uploading design images to server...');

          // Преобразуем изображения дизайна в формат attachments
          const designAttachments = initialAttachments.map((image, index) => ({
            id: `design_${index}`,
            name: `design_image_${index + 1}.jpg`,
            uri: image.url,
            type: 'image/jpeg',
            size: null,
            isDesignImage: true, // Маркер что это изображение из дизайна
          }));

          setAttachments(designAttachments);

          // Загружаем изображения на сервер и получаем их ID
          const uploadedIds = [];
          for (let i = 0; i < designAttachments.length; i++) {
            try {
              const attachment = designAttachments[i];

              // Если это URL изображения, сначала скачиваем его
              let localFile = attachment;
              if (attachment.uri.startsWith('http')) {
                const timestamp = new Date().getTime();
                const fileName = `design_temp_${timestamp}_${i}.jpg`;
                const localPath = `${RNFS.TemporaryDirectoryPath}/${fileName}`;

                const downloadResult = await RNFS.downloadFile({
                  fromUrl: attachment.uri,
                  toFile: localPath,
                }).promise;

                if (downloadResult.statusCode === 200) {
                  localFile = {
                    ...attachment,
                    uri: `file://${localPath}`,
                  };
                } else {
                  throw new Error('Failed to download image');
                }
              }

              const fileId = await uploadFile(localFile);
              if (fileId) {
                uploadedIds.push(fileId);
              }

              // Удаляем временный файл если он был создан
              if (
                localFile.uri !== attachment.uri &&
                localFile.uri.startsWith('file://')
              ) {
                try {
                  await RNFS.unlink(localFile.uri.replace('file://', ''));
                } catch (unlinkError) {
                  console.log('Could not delete temp file:', unlinkError);
                }
              }
            } catch (error) {
              console.error(`Failed to upload design image ${i + 1}:`, error);
            }
          }

          // Обновляем formData с ID загруженных файлов
          setFormData(prev => ({
            ...prev,
            attachment_ids: uploadedIds,
          }));

          console.log(
            `Successfully uploaded ${uploadedIds.length} design images to server`,
          );
          console.log('Uploaded image IDs:', uploadedIds);
        } catch (error) {
          console.error('Error initializing design attachments:', error);
          notifyError(t('Error'), t('Failed to upload design images'));
        } finally {
          setLoading(false);
        }
      }
    };

    initializeDesignAttachments();
  }, [initialAttachments]);

  // Загрузка категорий при монтировании компонента
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await retryApiCall(() => api.user.getAppSettings());

        if (response.success && response.result) {
          const result = response.result;
          console.log(
            'App settings response:',
            JSON.stringify(result, null, 2),
          );

          if (result.direction_work) {
            const mappedCategories = result.direction_work.map(dir => ({
              id: dir.key,  // ✅ Используем dir.key для строковых ID
              dbId: dir.id,  // Сохраняем числовой ID для связи с подкатегориями
              name: dir.name,
              icon: dir.icon,
            }));
            console.log('📦 Mapped categories:', mappedCategories);
            setCategories(mappedCategories);
          }

          if (result.types_work) {
            const subcategoriesByCategory = {};

            Object.keys(result.types_work).forEach(categoryKey => {
              const categoryTypes = result.types_work[categoryKey];
              if (Array.isArray(categoryTypes)) {
                subcategoriesByCategory[categoryKey] = categoryTypes.map(
                  type => {
                    // Используем или type.key, или type.id, или генерируем уникальный ID
                    const typeId = type.key || type.id || `${categoryKey}_${type.name}`;
                    return {
                      id: typeId,
                      name: type.name,
                      categoryId: categoryKey,
                    };
                  },
                );
              } else {
                console.warn(
                  `types_work[${categoryKey}] is not an array:`,
                  categoryTypes,
                );
                subcategoriesByCategory[categoryKey] = [];
              }
            });
            setSubcategories(subcategoriesByCategory);
          }
        }
      } catch (error) {
        console.error('Ошибка при загрузке категорий:', error);
        notifyError(
          t('Error'),
          t('Failed to load categories. Please try again later.'),
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, [t]);

  // Автоматический выбор категории, если передан preselectedCategoryId
  useEffect(() => {
    if (preselectedCategoryId && categories.length > 0) {
      const selectedCategory = categories.find(cat => cat.id === preselectedCategoryId);
      if (selectedCategory) {
        console.log('Auto-selecting category:', selectedCategory);
        setFormData(prev => ({
          ...prev,
          category: selectedCategory,
        }));
        // Сразу переходим на шаг 2 (выбор подкатегории)
        setStep(2);
      }
    }
  }, [preselectedCategoryId, categories]);

  // Получить подкатегории для текущей выбранной категории
  const getSubcategoriesForSelectedCategory = () => {
    if (!formData.category || !formData.category.id) {return [];}
    console.log('🔎 Looking for subcategories with key:', formData.category.id);
    console.log('🔎 Looking for subcategories with dbId:', formData.category.dbId);
    console.log('🔎 Available subcategory keys:', Object.keys(subcategories));
    // Пробуем искать по строковому ID и числовому dbId
    const result = subcategories[formData.category.id] || subcategories[formData.category.dbId] || [];
    console.log('🔎 Found subcategories:', result.length);
    return result;
  };

  // Функция для загрузки изображений из галереи устройства
  const loadGalleryImages = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1920,
      selectionLimit: 10, // Позволяем выбрать до 10 фото
    };

    launchImageLibrary(options, response => {
      if (response.didCancel || response.errorCode) {
        return;
      }

      if (response.assets && response.assets.length > 0) {
        const deviceGalleryFiles = response.assets.map(asset => ({
          id: `gallery_${Date.now()}_${Math.random()}`,
          uri: asset.uri,
          name: asset.fileName || `photo_${Date.now()}.jpg`,
          type: asset.type || 'image/jpeg',
          fileSize: asset.fileSize,
        }));

        setGalleryFiles(deviceGalleryFiles);
        // Автоматически выбираем все загруженные файлы
        setSelectedGalleryFiles(deviceGalleryFiles);
        
        // Даем React время на обновление состояния перед открытием модалки
        setTimeout(() => {
          setIsGalleryModalVisible(true);
        }, 100);
      }
    });
  };

  // Функция для загрузки документов из устройства
  const loadDocumentsFromDevice = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [
          DocumentPicker.types.pdf,
          DocumentPicker.types.doc,
          DocumentPicker.types.docx,
          DocumentPicker.types.xls,
          DocumentPicker.types.xlsx,
          DocumentPicker.types.ppt,
          DocumentPicker.types.pptx,
          DocumentPicker.types.plainText,
          DocumentPicker.types.zip,
        ],
        allowMultiSelection: true,
        copyTo: 'documentDirectory',
      });

      if (result && result.length > 0) {
        const deviceDocuments = result.map(doc => ({
          id: `doc_${Date.now()}_${Math.random()}`,
          uri: doc.uri,
          name: doc.name,
          type: doc.type,
          fileSize: doc.size,
        }));

        // Добавляем документы к существующим файлам галереи
        setGalleryFiles(prev => [...prev, ...deviceDocuments]);
        // Автоматически выбираем все добавленные документы
        setSelectedGalleryFiles(prev => [...prev, ...deviceDocuments]);
        
        // Даем React время на обновление состояния перед открытием модалки
        setTimeout(() => {
          setIsGalleryModalVisible(true);
        }, 100);
      }
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        return; // Пользователь отменил выбор
      }
      console.error('Error picking documents:', err);
      notifyError(t('Error'), t('Failed to select documents'));
    }
  };

  // Универсальная функция для выбора файлов из галереи и документов
  const loadGalleryAndDocuments = () => {
    Alert.alert(t('Select Files'), t('Choose what you want to add'), [
      {
        text: t('Images from Gallery'),
        onPress: loadGalleryImages,
      },
      {
        text: t('Documents'),
        onPress: loadDocumentsFromDevice,
      },
      {
        text: t('Cancel'),
        style: 'cancel',
      },
    ]);
  };

  // Функции для управления галереей
  const closeGalleryModal = () => {
    setIsGalleryModalVisible(false);
    setSelectedGalleryFiles([]);
    setGalleryFiles([]); // Очищаем загруженные из галереи файлы
  };

  const toggleGalleryFile = file => {
    setSelectedGalleryFiles(prev => {
      const isSelected = prev.some(f => f.id === file.id);
      if (isSelected) {
        return prev.filter(f => f.id !== file.id);
      } else {
        return [...prev, file];
      }
    });
  };

  // Проверка является ли файл изображением
  const isImageFile = file => {
    if (file.type && file.type.startsWith('image/')) {return true;}
    if (file.uri) {
      return file.uri.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i);
    }
    if (file.name) {
      return file.name.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i);
    }
    return false;
  };

  // Проверка является ли файл документом
  const isDocumentFile = file => {
    if (file.type) {
      return (
        file.type.includes('pdf') ||
        file.type.includes('document') ||
        file.type.includes('word') ||
        file.type.includes('excel') ||
        file.type.includes('sheet')
      );
    }
    if (file.uri) {
      return file.uri.match(/\.(pdf|doc|docx|xlsx|xls)$/i);
    }
    if (file.name) {
      return file.name.match(/\.(pdf|doc|docx|xlsx|xls)$/i);
    }
    return false;
  };

  // Проверка что среди выбранных файлов есть хотя бы один файл любого типа
  const hasRequiredFileTypes = files => {
    // Разрешаем выбрать только изображения, только документы, или и то и другое
    return files.length > 0;
  };

  const selectGalleryFiles = async () => {
    // Проверяем что выбран хотя бы один файл
    if (selectedGalleryFiles.length === 0) {
      Alert.alert(
        t('No Files Selected'),
        t('Please select at least one file to continue.'),
        [{text: t('OK')}],
      );
      return;
    }

    try {
      setLoading(true);

      // Загружаем каждый выбранный файл на сервер
      const uploadedFiles = [];
      const uploadedIds = [];

      for (const file of selectedGalleryFiles) {
        try {
          const fileId = await uploadFile(file);
          if (fileId) {
            uploadedIds.push(fileId);
            uploadedFiles.push({
              ...file,
              id: fileId,
            });
          }
        } catch (error) {
          console.error(`Failed to upload file ${file.name}:`, error);
          notifyError(t('Error'), t(`Failed to upload ${file.name}`));
        }
      }

      if (uploadedIds.length > 0) {
        // Добавляем загруженные файлы в attachment_ids для формы
        setFormData(prev => ({
          ...prev,
          attachment_ids: [...prev.attachment_ids, ...uploadedIds],
        }));

        // Добавляем файлы в attachments для отображения
        setAttachments(prev => [...prev, ...uploadedFiles]);

        notifySuccess(
          t('Success'),
          t(`${uploadedIds.length} files uploaded successfully`),
        );
      }

      setIsGalleryModalVisible(false);
      setSelectedGalleryFiles([]);
      setGalleryFiles([]);

      // Не меняем шаг - остаемся на текущем (шаг 4)
    } catch (error) {
      console.error('Error uploading gallery files:', error);
      notifyError(t('Error'), t('Failed to upload files. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = useCallback((target, value) => {
    // Если меняется категория, то сбрасываем подкатегорию
    setFormData(prev => {
      if (target === 'category' && prev.subcategory) {
        return {...prev, [target]: value, subcategory: null};
      } else {
        return {...prev, [target]: value};
      }
    });
  }, []);

  // Специальный мемоизированный обработчик для description
  const handleDescriptionChange = useCallback((text) => {
    setFormData(prev => ({...prev, description: text}));
  }, []);

  const stepBack = () => {
    switch (step) {
      case 1:
        navigation.goBack();
        return;
      case 2:
        setStep(1);
        handleInputChange('category', null);
        return;
      case 3:
        setStep(2);
        handleInputChange('subcategory', null);
        return;
      case 4:
        setStep(3);
        return;
      default:
        return;
    }
  };

  const titleByStep = step => {
    switch (step) {
      case 1:
        return t('Select category');
      case 2:
        return t('Select service type');
      case 3:
        return t('Basic information');
      case 4:
        return t('Details and budget');
      default:
        return t('New order');
    }
  };

  // ✅ ЭТАП 1: Загрузка файла на сервер
  // API: POST /api/files/store с multipart/form-data
  // Возвращает: { "success": true, "result": { "file_id": 123 } }
  const uploadFile = async file => {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.type,
        name: file.name,
      });

      const response = await retryApiCall(() =>
        api.files.storeCreate(formData),
      );

      if (response.success && response.result && response.result.file_id) {
        // API возвращает { "result": { "file_id": 123 } }
        return response.result.file_id;
      } else {
        throw new Error(response.message || 'Не удалось загрузить файл');
      }
    } catch (error) {
      console.error('Ошибка при загрузке файла:', error);
      notifyError(t('Error'), t('Failed to upload file. Please try again.'));
      throw error;
    }
  };

  // Обработка выбора файлов
  const pickFile = async () => {
    try {
      setLoading(true);
      const res = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
      });
      const file = {
        uri: res[0].uri,
        name: res[0].name,
        type: res[0].type,
      };
      // Реальная загрузка на сервер
      const fileId = await uploadFile(file);

      // Добавляем файл в attachments
      setAttachments(prev => [...prev, {id: fileId, ...file}]);

      // Добавляем ID в formData.attachment_ids
      setFormData(prev => ({
        ...prev,
        attachment_ids: [...prev.attachment_ids, fileId],
      }));
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        // Пользователь отменил выбор
      } else {
        console.error('Ошибка выбора файла:', err);
        notifyError(t('Error'), t('Failed to select or upload file'));
      }
    } finally {
      setLoading(false);
    }
  };

  // Удаление файла
  const removeFile = fileId => {
    setAttachments(prev => prev.filter(file => file.id !== fileId));
    setFormData(prev => ({
      ...prev,
      attachment_ids: prev.attachment_ids.filter(id => id !== fileId),
    }));
  };

  // Сброс формы к начальному состоянию
  const resetForm = () => {
    setFormData({
      category: null,
      subcategory: null,
      name: '',
      city: '',
      address: '',
      housing_type: null,
      total_area: '',
      ceiling_height: '',
      latitude: 25.2048,
      longitude: 55.2708,
      work_date: '',
      description: '',
      maximum_price: '',
      attachment_ids: [],
      date_type: 'single',
    });
    setAttachments([]);
    setErrors([]);
    setStep(1);
  };

  // Безопасное преобразование даты из формата ДД.ММ.ГГГГ в ISO формат
  const parseDate = dateString => {
    if (!dateString) {return '';}

    try {
      if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dateString)) {
        return '';
      }

      const [day, month, year] = dateString.split('.').map(Number);

      if (
        day < 1 ||
        day > 31 ||
        month < 1 ||
        month > 12 ||
        year < 2000 ||
        year > 2111
      ) {
        return '';
      }

      const date = new Date(year, month - 1, day);

      if (isNaN(date.getTime())) {
        return '';
      }

      return date.toISOString().split('T')[0];
    } catch (error) {
      console.error('Ошибка при парсинге даты:', error, dateString);
      return '';
    }
  };

  // ✅ ЭТАП 2: Создание заказа с файлами (упрощенная версия)
  // API: POST /api/orders с application/json
  // В поле attachments передается массив file_id из этапа 1
  const handleCreateOrder = async () => {
    try {
      setSubmitting(true);
      setErrors([]);

      // Проверка обязательных полей
      // total_area и ceiling_height - необязательные
      const requiredFields = [
        'name',
        'category',
        'subcategory',
        'city',
        'address',
        'housing_type',
        'work_date',
        'description',
        'maximum_price',
      ];
      const newErrors = [];

      requiredFields.forEach(field => {
        if (
          !formData[field] ||
          (field === 'category' && !formData.category?.id) ||
          (field === 'subcategory' && !formData.subcategory?.id)
        ) {
          newErrors.push({path: field, message: t('This field is required')});
        }
      });

      if (newErrors.length > 0) {
        setErrors(newErrors);
        Alert.alert(t('Error'), t('Please fill in all required fields'));
        return;
      }

      // Подготовка данных для отправки (упрощенная версия)
      const orderData = {
        title: formData.name,
        work_direction: formData.category?.dbId || null,  // Используем dbId (числовой ID) вместо id (строковый ключ)
        work_type: formData.subcategory?.id ? parseInt(formData.subcategory.id, 10) : null,  // Преобразуем в число
        description: formData.description || '',
        
        city: formData.city || '',
        address: formData.address || '',
        
        housing_type: formData.housing_type || null,
        total_area: formData.total_area || null,
        ceiling_height: formData.ceiling_height || null,
        
        latitude: formData.latitude || null,
        longitude: formData.longitude || null,
        
        date_type: 'single',
        work_date: formData.work_date || '',
        
        max_amount: parseFloat(formData.maximum_price) || 0,
      };

      // Добавляем файлы если есть
      if (formData.attachment_ids && formData.attachment_ids.length > 0) {
        orderData.attachments = formData.attachment_ids
          .map(id => parseInt(id, 10))
          .filter(id => !isNaN(id));
      }

      // Отправка на сервер
      const response = await retryApiCall(() =>
        api.orders.ordersCreate(orderData),
      );

      if (response.success) {
        // Сброс формы
        resetForm();
        
        // Показ уведомления
        notifySuccess(t('Success'), t('Order created successfully'));

        // Обновление счетчика уведомлений
        try {
          const notificationsCountResponse = await retryApiCall(() =>
            api.notification.getCountNotifications(),
          );
          if (notificationsCountResponse.success) {
            const count =
              typeof notificationsCountResponse.result === 'number'
                ? notificationsCountResponse.result
                : notificationsCountResponse.result?.count || 0;
            dispatch(setUnreadCount(count));
          }
        } catch (error) {
          console.error('Error updating notifications count:', error);
        }

        // Навигация на главную страницу заказчика через TabStack
        navigation.navigate('MainStack', {screen: 'Home'});
      } else {
        // Обработка ошибок
        handleErrorResponse(response, setErrors, {
          showNotification: false,
        });
        return;
      }
    } catch (error) {
      console.error('Error creating order:', error);
      handleErrorResponse(error, setErrors, {
        showNotification: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Функции просмотра и скачивания - копируем из useDesignGeneration
  const getFileTypeFromUrl = url => {
    const extension = url.split('.').pop().toLowerCase().split('?')[0];
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      bmp: 'image/bmp',
      svg: 'image/svg+xml',
    };
    return {
      mimeType: mimeTypes[extension] || 'image/jpeg',
      ext: mimeTypes[extension] ? extension : 'jpg',
    };
  };

  const requestStoragePermission = async () => {
    if (Platform.OS !== 'android') {return true;}
    try {
      if (Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
          {
            title: t('Storage Permission'),
            message: t('App needs access to save images'),
            buttonNeutral: t('Ask Me Later'),
            buttonNegative: t('Cancel'),
            buttonPositive: t('OK'),
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: t('Storage Permission'),
            message: t('App needs access to save images'),
            buttonNeutral: t('Ask Me Later'),
            buttonNegative: t('Cancel'),
            buttonPositive: t('OK'),
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (err) {
      console.warn('Permission request error:', err);
      return false;
    }
  };

  const viewFile = async (fileUri, fileName, mimeType) => {
    try {
      if (fileUri.startsWith('file://') || !fileUri.startsWith('http')) {
        await FileViewer.open(fileUri, {
          displayName: fileName,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
        });
        return;
      }

      const tempDir = RNFS.TemporaryDirectoryPath;
      const fileExtension = getFileTypeFromUrl(fileUri).ext;
      const timestamp = new Date().getTime();
      const tempFileName = `temp_${timestamp}.${fileExtension}`;
      const tempFilePath = `${tempDir}/${tempFileName}`;

      const downloadResult = await RNFS.downloadFile({
        fromUrl: fileUri,
        toFile: tempFilePath,
      }).promise;

      if (downloadResult.statusCode === 200) {
        await FileViewer.open(tempFilePath, {
          displayName: fileName || `file.${fileExtension}`,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
          onDismiss: async () => {
            try {
              await RNFS.unlink(tempFilePath);
            } catch (error) {
              console.log('Error deleting temporary file:', error);
            }
          },
        });
      }
    } catch (error) {
      console.error('File viewing error:', error);
      Alert.alert(t('Cannot Open File'), t('Failed to open file'));
    }
  };

  const downloadFile = async (fileUrl, fileName) => {
    try {
      if (Platform.OS === 'ios') {
        Alert.alert(
          t('Save Image'),
          t('Where would you like to save the image?'),
          [
            {text: t('Cancel'), style: 'cancel'},
            {
              text: t('Photo Library'),
              onPress: () => saveToPhotoLibrary(fileUrl, fileName),
            },
            {
              text: t('Files App'),
              onPress: () => saveToDocuments(fileUrl, fileName),
            },
          ],
        );
      } else {
        await saveToDocuments(fileUrl, fileName);
      }
    } catch (error) {
      Alert.alert(
        t('Download Failed'),
        error.message || t('Failed to download file. Please try again.'),
      );
    }
  };

  const saveToPhotoLibrary = async (fileUrl, fileName) => {
    try {
      // ✅ Исправлено: Используем правильный способ запроса разрешений для iOS
      if (Platform.OS === 'ios') {
        // Для iOS просто пробуем сохранить, CameraRoll.save сам запросит разрешение
        // если оно не предоставлено
      }

      const timestamp = new Date().getTime();
      const fileExtension = getFileTypeFromUrl(fileUrl).ext;
      const tempPath = `${RNFS.TemporaryDirectoryPath}/${timestamp}_${fileName}`;

      const downloadResult = await RNFS.downloadFile({
        fromUrl: fileUrl,
        toFile: tempPath,
      }).promise;

      if (downloadResult.statusCode === 200) {
        await CameraRoll.save(tempPath, {type: 'photo'});
        await RNFS.unlink(tempPath);
        notifySuccess(t('Success'), t('Image saved to Photo Library'));
      }
    } catch (error) {
      console.error('Save to photo library error:', error);
      notifyError(
        t('Save Failed'),
        error.message || t('Failed to save image to gallery'),
      );
    }
  };

  const saveToDocuments = async (fileUrl, fileName) => {
    try {
      if (Platform.OS === 'android') {
        const hasPermission = await requestStoragePermission();
        if (!hasPermission) {
          notifyError(
            t('Permission Required'),
            t('Storage permission is required to download files'),
          );
          return;
        }
      }

      const downloadDir =
        Platform.OS === 'ios'
          ? RNFS.DocumentDirectoryPath
          : RNFS.DownloadDirectoryPath;
      const timestamp = new Date().getTime();
      const fileExtension = getFileTypeFromUrl(fileUrl).ext;
      const baseFileName = fileName.replace(/\.[^/.]+$/, '');
      const finalFileName = `${baseFileName}_${timestamp}.${fileExtension}`;
      const filePath = `${downloadDir}/${finalFileName}`;

      const downloadResult = await RNFS.downloadFile({
        fromUrl: fileUrl,
        toFile: filePath,
      }).promise;

      if (downloadResult.statusCode === 200) {
        notifySuccess(
          t('Download Complete'),
          Platform.OS === 'ios'
            ? t('File saved to Files app (Documents)')
            : t('File saved to Downloads folder'),
        );
      }
    } catch (error) {
      notifyError(t('Save Failed'), error.message || t('Failed to save file'));
    }
  };

  return {
    categories,
    subcategories: getSubcategoriesForSelectedCategory(),
    loading,
    submitting,
    step,
    setStep,
    formData,
    errors,
    attachments,

    isGalleryModalVisible,
    selectedGalleryFiles,
    galleryFiles, // Добавляем файлы из галереи устройства
    closeGalleryModal,
    toggleGalleryFile,
    selectGalleryFiles,
    handleInputChange,
    handleDescriptionChange,
    stepBack,
    titleByStep,
    pickFile,
    removeFile,
    resetForm,
    handleCreateOrder,
    viewFile,
    downloadFile,
    isImageFile,
    isDocumentFile,
    hasRequiredFileTypes,
    loadGalleryImages,
    loadDocumentsFromDevice,
    loadGalleryAndDocuments,
  };
};

export default useCreateOrder;
