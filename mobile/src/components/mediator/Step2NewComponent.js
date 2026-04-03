import React, {useState, useEffect, useMemo, useRef} from 'react';
import {View, TouchableOpacity, ScrollView, ActivityIndicator, Linking, Platform, Animated, TextInput} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Text from '../Text';
import StandardInput from '../StandardInput';
import StandardButton from '../StandardButton';
import styles from '../../styles';
import {formatPrice} from '../../utils/orderUtils';
import DocumentPicker from 'react-native-document-picker';
import {api, retryApiCall, AuthManager} from '../../services';
import {notifyError, notifySuccess} from '../../services/notify';
import OrderDetailsModal from './OrderDetailsModal';
import SelectExecutorModal from './SelectExecutorModal';
import FileViewer from 'react-native-file-viewer';
import RNFS from 'react-native-fs';
import config from '../../config';
import {
  PremiumCard,
  CardContent,
  SectionDivider,
  PremiumAlertDialog,
  PremiumConfirmDialog,
} from '../premium';

export default function Step2Component({orderData, stepData, updateStepData, t, onNextStep, openModal, currentStep, activeTab, navigation}) {
  const dealId = orderData?.id;
  const [executors, setExecutors] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualCompany, setManualCompany] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [localValues, setLocalValues] = useState({}); // { [id]: { estimate_amount: string, estimate_link: string, selected_file_name?: string } }
  const [estimateMode, setEstimateMode] = useState({}); // { [id]: 'file' | 'link' }
  const [commissionPercent, setCommissionPercent] = useState(() => {
    const saved = stepData?.[2]?.commissionPercent || '';
    console.log('Step2: Initializing commission from stepData:', saved);
    return saved;
  });
  const [margin, setMargin] = useState(0);
  const [notes, setNotes] = useState(() => stepData?.[2]?.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [savedStatus, setSavedStatus] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const savedTimeoutRef = useRef(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [showSelectExecutor, setShowSelectExecutor] = useState(false);
  // Убраны состояния для автосохранения комиссии - теперь сохранение только при Next Step
  const [isEstimateSaving, setIsEstimateSaving] = useState({}); // { [executorId]: boolean }
  const [estimateSavedStatus, setEstimateSavedStatus] = useState({}); // { [executorId]: boolean }
  const estimateTimeoutRef = useRef({}); // { [executorId]: timeout }
  const estimateSaveTimeoutRef = useRef({}); // { [executorId]: timeout }
  const [localFiles, setLocalFiles] = useState(() => stepData?.[2]?.localFiles || {}); // { [executorId]: { uri: string, name: string, type: string } }
  
  // Premium dialogs state
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  
  // Premium animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Определяем, заблокирована ли кнопка Next Step
  const isStepCompleted = currentStep > activeTab;
  const isButtonDisabled = isStepCompleted;

  const getFileNameFromUrl = url => {
    if (!url) return '';
    try {
      const parts = url.split('?')[0].split('/');
      return decodeURIComponent(parts[parts.length - 1] || '');
    } catch {
      return url;
    }
  };

  const guessMimeFromName = name => {
    if (!name) return undefined;
    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf':
        return 'application/pdf';
      case 'xls':
        return 'application/vnd.ms-excel';
      case 'xlsx':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'csv':
        return 'text/csv';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'png':
        return 'image/png';
      case 'webp':
        return 'image/webp';
      default:
        return undefined;
    }
  };

  // Автоматический расчет маржи - из выбранного исполнителя
  useEffect(() => {
    const selected = executors.find(e => e.id === selectedId);
    const budget = selected ? parseFloat(selected.estimate_amount || 0) : 0;
    const commission = parseFloat(commissionPercent) || 0;
    const calculatedMargin = budget * (commission / 100);
    setMargin(calculatedMargin);
  }, [commissionPercent, selectedId, executors]);

  const loadExecutors = async () => {
    const res = await retryApiCall(() => api.mediatorDeals.getExecutors(dealId));
    if (res.success) {
      const list = res.result?.executors || res.data?.executors || [];
      setExecutors(list);
      const selected = list.find(e => e.is_selected);
      if (selected) setSelectedId(selected.id);
      const nextLocal = {};
      const nextMode = {};
      list.forEach(e => {
        nextLocal[e.id] = {
          estimate_amount: (e.estimate_amount ?? '').toString(),
          estimate_link: e.estimate_link || '',
          selected_file_name: getFileNameFromUrl(e.estimate_file_url),
        };
        // Определяем режим: если есть файл или ссылка, ставим соответствующий
        nextMode[e.id] = e.estimate_file_url ? 'file' : e.estimate_link ? 'link' : 'file';
      });
      setLocalValues(nextLocal);
      setEstimateMode(nextMode);
    }
  };

  const loadMargin = async () => {
    // Если уже есть локальное значение комиссии (не пустое), не загружаем с сервера
    if (commissionPercent && commissionPercent.trim() !== '') {
      console.log('Commission already set locally:', commissionPercent);
      return;
    }
    
    const res = await retryApiCall(() => api.mediatorDeals.getMargin(dealId));
    if (res.success && res.result?.margin) {
      const marginData = res.result.margin || res.data?.margin;
      if (marginData && marginData.commission_percent) {
        const serverCommission = marginData.commission_percent?.toString() || '';
        console.log('Loading commission from server:', serverCommission);
        setCommissionPercent(serverCommission);
        // Сохраняем в stepData для следующих открытий
        updateStepData(2, { commissionPercent: serverCommission });
      }
    }
  };

  // Синхронизация commissionPercent, notes и localFiles с stepData при изменении
  useEffect(() => {
    if (stepData?.[2]?.commissionPercent && stepData[2].commissionPercent !== commissionPercent) {
      console.log('Step2: Updating commission from stepData:', stepData[2].commissionPercent);
      setCommissionPercent(stepData[2].commissionPercent);
    }
    if (stepData?.[2]?.notes && stepData[2].notes !== notes) {
      console.log('Step2: Updating notes from stepData');
      setNotes(stepData[2].notes);
    }
    if (stepData?.[2]?.localFiles) {
      console.log('Step2: Updating localFiles from stepData:', stepData[2].localFiles);
      setLocalFiles(stepData[2].localFiles);
      
      // Также обновляем localValues для отображения имен файлов
      const newLocalValues = {...localValues};
      Object.keys(stepData[2].localFiles).forEach(executorId => {
        const file = stepData[2].localFiles[executorId];
        if (file && file.name) {
          newLocalValues[executorId] = {
            ...(newLocalValues[executorId] || {}),
            selected_file_name: file.name,
          };
        }
      });
      setLocalValues(newLocalValues);
    }
  }, [stepData]);

  useEffect(() => {
    if (dealId) {
      loadExecutors();
      loadMargin();
    }
  }, [dealId]);

  const addManualExecutor = () => setShowAddForm(true);

  const saveManualExecutor = async () => {
    const company = (manualCompany || '').trim();
    const phone = (manualPhone || '').trim();
    if (!company || !phone) {
      setErrorMessage(t('Fill company and phone'));
      setShowErrorDialog(true);
      return;
    }
    const res = await retryApiCall(() =>
      api.mediatorDeals.addExecutor(dealId, {company_name: company, phone}),
    );
    if (res.success) {
      setManualCompany('');
      setManualPhone('');
      setShowAddForm(false);
      await loadExecutors();
    }
  };

  const handleSelectFromRegistered = async executor => {
    // Add executor from registered users to the deal
    console.log('Selected executor from modal:', executor);
    
    // Определяем user_id из различных возможных полей
    const userId = executor.user_id || executor.id;
    
    const payload = {
      user_id: userId,
      company_name: executor.name || executor.company_name,
      phone: executor.phone,
    };
    
    console.log('Sending payload to addExecutor:', payload);
    
    const res = await retryApiCall(() =>
      api.mediatorDeals.addExecutor(dealId, payload),
    );
    
    console.log('addExecutor response:', res);
    
    if (res.success) {
      notifySuccess(t('Success'), t('Executor added successfully'));
      await loadExecutors();
    } else {
      console.error('Failed to add executor:', res.message);
      notifyError(t('Error'), res.message || t('Failed to add executor'));
    }
  };

  const pickAndUploadEstimate = async executor => {
    try {
      const doc = await DocumentPicker.pickSingle({
        type: [
          DocumentPicker.types.pdf,
          DocumentPicker.types.images,
        ],
        copyTo: 'cachesDirectory',
      });
      
      // Определяем MIME-тип по расширению файла
      const mime = guessMimeFromName(doc.name) || doc.type;
      const fileName = doc.name || `estimate_${Date.now()}.pdf`;
      
      // Используем fileCopyUri если доступен (после copyTo)
      const fileUri = doc.fileCopyUri || doc.uri;
      
      console.log('File selected locally:', {
        uri: fileUri,
        type: mime,
        name: fileName,
      });
      
      // Сохраняем файл локально
      const newLocalFiles = {
        ...localFiles,
        [executor.id]: {
          uri: fileUri,
          type: mime,
          name: fileName,
        },
      };
      setLocalFiles(newLocalFiles);
      
      // Сохраняем информацию о файле в stepData
      updateStepData(2, { localFiles: newLocalFiles });
      
      // Обновляем локальные значения для отображения
      setLocalValues(prev => ({
        ...prev,
        [executor.id]: {
          ...(prev[executor.id] || {}),
          selected_file_name: fileName,
        },
      }));
      
      notifySuccess(t('Success'), t('File selected successfully. It will be uploaded when you proceed to the next step.'));
    } catch (e) {
      if (!DocumentPicker.isCancel(e)) {
        console.error('File selection error:', e);
        setErrorMessage(t('Failed to select file'));
        setShowErrorDialog(true);
      }
    }
  };

  const applyLocalPatch = (id, patch) => {
    setLocalValues(prev => {
      const newValues = {
        ...prev,
        [id]: {
          ...(prev[id] || {}),
          ...patch,
        },
      };

      // Автосохранение с задержкой 1.5 секунды
      if (estimateSaveTimeoutRef.current[id]) {
        clearTimeout(estimateSaveTimeoutRef.current[id]);
      }
      
      // Запускаем автосохранение только если есть изменения в estimate_amount или estimate_link
      if (patch.estimate_amount !== undefined || patch.estimate_link !== undefined) {
        estimateSaveTimeoutRef.current[id] = setTimeout(() => {
          const executorValues = newValues[id] || {};
          autoSaveExecutorEstimate(id, executorValues.estimate_amount, executorValues.estimate_link);
        }, 1500);
      }

      return newValues;
    });
  };

  const isValidUrl = url => {
    if (!url || url.trim() === '') return true; // пустое поле валидно
    try {
      const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i;
      return urlPattern.test(url.trim());
    } catch {
      return false;
    }
  };

  const persistExecutor = async executor => {
    const draft = localValues[executor.id] || {};
    const amountNum = parseFloat(draft.estimate_amount || '0');
    const link = (draft.estimate_link || '').trim();

    // Валидация суммы
    if (isNaN(amountNum) || amountNum < 0.01) {
      notifyError(t('Error'), t('Estimate amount must be at least 0.01'));
      return;
    }

    // Валидация ссылки
    if (link && !isValidUrl(link)) {
      notifyError(t('Error'), t('Please enter a valid URL (e.g., https://example.com)'));
      return;
    }

    const patch = {
      estimate_amount: amountNum,
      estimate_link: link || null,
    };

    try {
      const res = await retryApiCall(() =>
        api.mediatorDeals.updateExecutor(dealId, executor.id, patch),
      );
      if (res.success) {
        setExecutors(prev =>
          prev.map(e => (e.id === executor.id ? {...e, ...patch} : e)),
        );
        notifySuccess(t('Success'), t('Executor data saved'));
      } else {
        notifyError(t('Error'), res.message || t('Failed to save executor data'));
      }
    } catch (error) {
      const errorMsg = error?.response?.data?.message || error?.message || t('Failed to save executor data');
      notifyError(t('Error'), errorMsg);
    }
  };

  const selectExecutor = async executor => {
    const res = await retryApiCall(() =>
      api.mediatorDeals.selectExecutor(dealId, executor.id),
    );
    if (res.success) {
      setSelectedId(executor.id);
      await loadExecutors();
    }
  };

  const unselectExecutor = () => {
    setConfirmMessage(t('Are you sure you want to unselect this executor?'));
    const action = async () => {
      try {
        const res = await retryApiCall(() =>
          api.mediatorDeals.unselectExecutor(dealId, selectedId),
        );
        if (res.success) {
          setSelectedId(null);
          await loadExecutors();
          notifySuccess(t('Success'), t('Executor unselected'));
        } else {
          notifyError(t('Error'), res.message || t('Failed to unselect executor'));
        }
      } catch (error) {
        notifyError(t('Error'), t('Failed to unselect executor'));
      }
    };
    setConfirmAction(() => action);
    setShowConfirmDialog(true);
  };

  const handleSaveNotes = async () => {
    setIsSaving(true);
    setSavedStatus(false);
    
    try {
      const success = await updateStepData(2, {notes});
      
      if (success) {
        setSavedStatus(true);
        setHasUnsavedChanges(false);
        notifySuccess(t('Success'), t('Comment saved successfully'));
        
        if (savedTimeoutRef.current) {
          clearTimeout(savedTimeoutRef.current);
        }
        savedTimeoutRef.current = setTimeout(() => {
          setSavedStatus(false);
        }, 3000);
      } else {
        notifyError(t('Error'), t('Failed to save comment'));
      }
    } catch (error) {
      console.error('Step2Component: Error saving notes:', error);
      notifyError(t('Error'), t('Failed to save comment'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleNotesChange = text => {
    setNotes(text);
    setHasUnsavedChanges(true);
    setSavedStatus(false);
  };

  const handleCommissionChange = v => {
    const num = parseFloat(v);
    if (v === '' || (!isNaN(num) && num >= 0 && num <= 100)) {
      console.log('Commission changed to:', v);
      setCommissionPercent(v);
      // Сохраняем значение локально в stepData
      updateStepData(2, { commissionPercent: v });
      console.log('Commission saved to stepData');
    }
  };

  // Функция автосохранения удалена - комиссия теперь сохраняется только при нажатии Next Step

  const autoSaveExecutorEstimate = async (executorId, estimateAmount, estimateLink) => {
    if (!dealId || !executorId) return;
    
    setIsEstimateSaving(prev => ({...prev, [executorId]: true}));
    try {
      const patch = {
        estimate_amount: parseFloat(estimateAmount) || 0,
        estimate_link: estimateLink || null,
      };

      const res = await retryApiCall(() =>
        api.mediatorDeals.updateExecutor(dealId, executorId, patch),
      );
      
      if (res.success) {
        setEstimateSavedStatus(prev => ({...prev, [executorId]: true}));
        
        // Обновляем локальное состояние исполнителей
        setExecutors(prev =>
          prev.map(e => (e.id === executorId ? {...e, ...patch} : e)),
        );
        
        // Скрываем индикатор "saved" через 2 секунды
        if (estimateTimeoutRef.current[executorId]) {
          clearTimeout(estimateTimeoutRef.current[executorId]);
        }
        estimateTimeoutRef.current[executorId] = setTimeout(() => {
          setEstimateSavedStatus(prev => ({...prev, [executorId]: false}));
        }, 2000);
      }
    } catch (error) {
      console.error('Error auto-saving executor estimate:', error);
    } finally {
      setIsEstimateSaving(prev => ({...prev, [executorId]: false}));
    }
  };

  useEffect(() => {
    return () => {
      if (savedTimeoutRef.current) {
        clearTimeout(savedTimeoutRef.current);
      }
      // Таймауты для комиссии удалены - автосохранение отключено
      // Очищаем все таймауты для исполнителей
      Object.values(estimateTimeoutRef.current).forEach(timeout => {
        if (timeout) clearTimeout(timeout);
      });
      Object.values(estimateSaveTimeoutRef.current).forEach(timeout => {
        if (timeout) clearTimeout(timeout);
      });
    };
  }, []);

  const validateBeforeNext = () => {
    // 1. Минимум один исполнитель
    if (!executors.length) {
      notifyError(t('Error'), t('Add at least one executor'));
      return false;
    }

    // 2. Выбран один утверждённый исполнитель
    if (!selectedId) {
      notifyError(t('Error'), t('Please select an approved executor'));
      return false;
    }

    // 3. Проверяем только выбранного исполнителя
    const selectedExecutor = executors.find(e => e.id === selectedId);
    if (selectedExecutor) {
      const amount = parseFloat(selectedExecutor.estimate_amount || 0);
      const hasServerFile = !!selectedExecutor.estimate_file_url;
      const hasLocalFile = !!localFiles[selectedExecutor.id];
      const hasFile = hasServerFile || hasLocalFile;
      const hasLink = !!(selectedExecutor.estimate_link && selectedExecutor.estimate_link.trim().length > 0);

      if (amount <= 0) {
        notifyError(
          t('Error'),
          `${t('Executor')} "${selectedExecutor.company_name}": ${t('Estimate amount must be greater than 0')}`,
        );
        return false;
      }

      if (!hasFile && !hasLink) {
        notifyError(
          t('Error'),
          `${t('Executor')} "${selectedExecutor.company_name}": ${t('Upload estimate file or provide link')}`,
        );
        return false;
      }
    }

    // 4. Процент комиссии обязателен и в диапазоне 0-100%
    const commission = parseFloat(commissionPercent);
    if (!commissionPercent.trim()) {
      notifyError(t('Error'), t('Commission percent is required'));
      return false;
    }
    if (isNaN(commission)) {
      notifyError(t('Error'), t('Please enter valid commission percent'));
      return false;
    }
    if (commission < 0 || commission > 100) {
      notifyError(t('Error'), t('Commission percent must be between 0 and 100'));
      return false;
    }

    return true;
  };

  const saveMarginData = async () => {
    const res = await retryApiCall(() =>
      api.mediatorDeals.saveMargin(dealId, parseFloat(commissionPercent)),
    );
    if (res.success) {
      // Уведомление удалено - общее уведомление о завершении шага показывается в validateAndNext
      return true;
    }
    return false;
  };

  const uploadLocalFiles = async () => {
    const uploadPromises = [];
    
    for (const [executorId, localFile] of Object.entries(localFiles)) {
      if (localFile) {
        uploadPromises.push(
          retryApiCall(() =>
            api.mediatorDeals.uploadEstimate(dealId, parseInt(executorId), localFile)
          ).then(res => {
            if (res.success) {
              console.log(`File uploaded successfully for executor ${executorId}`);
              return { executorId, success: true };
            } else {
              console.error(`Failed to upload file for executor ${executorId}:`, res.message);
              return { executorId, success: false, error: res.message };
            }
          }).catch(error => {
            console.error(`Error uploading file for executor ${executorId}:`, error);
            return { executorId, success: false, error: error.message };
          })
        );
      }
    }
    
    if (uploadPromises.length > 0) {
      const results = await Promise.all(uploadPromises);
      const failedUploads = results.filter(r => !r.success);
      
      if (failedUploads.length > 0) {
        const errorMessages = failedUploads.map(f => `Executor ${f.executorId}: ${f.error}`).join('\n');
        notifyError(t('Error'), t('Failed to upload some files') + ':\n' + errorMessages);
        return false;
      }
    }
    
    return true;
  };

  const validateAndNext = async () => {
    if (!validateBeforeNext()) return;
    
    // Загружаем локальные файлы на сервер
    const filesUploaded = await uploadLocalFiles();
    if (!filesUploaded) return;
    
    const saved = await saveMarginData();
    if (saved) {
      notifySuccess(t('Success'), t('Step 2 completed'));
      if (onNextStep) {
        // Передаём пустой объект, т.к. данные уже сохранены через API
        onNextStep();
      }
    }
  };

  const getFileTypeFromUrl = url => {
    const extension = url.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      txt: 'text/plain',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      csv: 'text/csv',
    };
    return {
      mimeType: mimeTypes[extension] || 'application/octet-stream',
      ext: mimeTypes[extension] ? extension : 'file',
    };
  };

  const viewEstimateFile = async (fileUrl, fileName, executorId = null) => {
    try {
      // Если executorId не передан, используем selectedExecutor
      const targetExecutorId = executorId || selectedExecutor?.id;
      
      if (!targetExecutorId) {
        setErrorMessage(t('No executor specified'));
        setShowErrorDialog(true);
        return;
      }

      console.log('viewEstimateFile called with:', {fileUrl, fileName, executorId: targetExecutorId});

      // Проверяем, есть ли локальный файл
      const localFile = localFiles[targetExecutorId];
      if (localFile) {
        console.log('Opening local file:', localFile);
        await FileViewer.open(localFile.uri, {
          displayName: localFile.name,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
        });
        return;
      }

      // Если нет локального файла, пытаемся скачать с сервера
      if (!fileUrl) {
        setErrorMessage(t('No file to view'));
        setShowErrorDialog(true);
        return;
      }

      console.log('Downloading file from server...');

      // Используем API endpoint для скачивания файла
      const downloadUrl = `${config.baseUrl}/mediator/deals/${dealId}/executors/${targetExecutorId}/estimate/download`;
      
      console.log('Download URL:', downloadUrl);

      const tempDir = RNFS.TemporaryDirectoryPath;
      const fileExtension = getFileTypeFromUrl(fileUrl).ext;
      const timestamp = new Date().getTime();
      const tempFileName = `estimate_${timestamp}.${fileExtension}`;
      const tempFilePath = `${tempDir}/${tempFileName}`;

      console.log('Downloading file to:', tempFilePath);

      const downloadResult = await RNFS.downloadFile({
        fromUrl: downloadUrl,
        toFile: tempFilePath,
        headers: {
          'Authorization': `Bearer ${AuthManager.getToken()}`,
        },
      }).promise;

      console.log('Download result:', downloadResult);

      if (downloadResult.statusCode === 200) {
        await FileViewer.open(tempFilePath, {
          displayName: fileName || `estimate.${fileExtension}`,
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
      } else {
        console.error('Download failed with status:', downloadResult.statusCode);
        setErrorMessage(t('Failed to download file'));
        setShowErrorDialog(true);
      }
    } catch (error) {
      console.error('File viewing error:', error);
      setErrorMessage(t('Cannot open file. Please try again.'));
      setShowErrorDialog(true);
    }
  };

  const selectedExecutor = executors.find(e => e.id === selectedId);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: fadeAnim,
        transform: [{scale: scaleAnim}, {translateY: slideAnim}],
      }}>
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}>
        
        {/* Подсказка пользователя - желтый баннер */}
        <View
          style={{
            backgroundColor: '#FEF3C7',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 12,
            marginBottom: 20,
            borderLeftWidth: 4,
            borderLeftColor: '#F59E0B',
          }}>
          <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 10}}>
            <Ionicons name="bulb" size={20} color="#D97706" />
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                color: '#92400E',
                lineHeight: 18,
              }}>
              💡 {t('Select executors, negotiate prices, and calculate your margin. Everything is saved automatically')}
            </Text>
          </View>
        </View>

        {/* Кнопка просмотра полной информации о заказе - Premium */}
        <TouchableOpacity
          onPress={() => setShowOrderDetails(true)}
          style={{
            position: 'relative',
            overflow: 'hidden',
            marginBottom: 20,
          }}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 12,
              paddingHorizontal: 20,
              borderRadius: 12,
              gap: 8,
              shadowColor: '#3B82F6',
              shadowOffset: {width: 0, height: 4},
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            }}>
            <Ionicons name="eye-outline" size={20} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 15,
                fontWeight: '700',
                color: '#FFFFFF',
                letterSpacing: 0.3,
              }}>
              {t('View Order Details')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Order Details - Compact Premium Card */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent style={{padding: 12}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 8,
                gap: 8,
              }}>
              <Ionicons name="cash-outline" size={16} color="#3B82F6" />
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: '#3B82F6',
                  lineHeight: 20,
                }}>
                {t('Budget')}: {formatPrice(orderData.max_amount)}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}>
              <Ionicons name="person" size={16} color="#6B7280" />
              <Text
                style={{
                  fontSize: 13,
                  color: '#6B7280',
                  lineHeight: 18,
                }}>
                {t('Customer')}: {orderData.customer?.name}
              </Text>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Executor Buttons - Premium Gradients */}
        <View style={{marginBottom: 20, gap: 12}}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '700',
              color: '#111827',
              marginBottom: 4,
            }}>
            {t('Executors')}
          </Text>
          
          <TouchableOpacity
            onPress={addManualExecutor}
            style={{position: 'relative', overflow: 'hidden'}}>
            <LinearGradient
              colors={['#10B981', '#059669']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 12,
                paddingHorizontal: 20,
                borderRadius: 12,
                gap: 8,
                shadowColor: '#10B981',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
              }}>
              <Ionicons name="person-add" size={20} color="#FFFFFF" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: '#FFFFFF',
                  letterSpacing: 0.3,
                }}>
                {t('+ Add manual executor')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowSelectExecutor(true)}
            style={{position: 'relative', overflow: 'hidden'}}>
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 12,
                paddingHorizontal: 20,
                borderRadius: 12,
                gap: 8,
                shadowColor: '#3B82F6',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
              }}>
              <Ionicons name="search" size={20} color="#FFFFFF" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: '#FFFFFF',
                  letterSpacing: 0.3,
                }}>
                {t('+ Add executor')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        {showAddForm && (
          <View style={localStyles.card}>
          <StandardInput
              label={t('Company name')}
              placeholder={t('Enter company name')}
              value={manualCompany}
              onChange={setManualCompany}
            />
            <StandardInput
              label={t('Phone')}
              placeholder={t('Enter phone number')}
              value={manualPhone}
              onChange={setManualPhone}
              keyboardType="phone-pad"
            />
            <View style={localStyles.buttonColumn}>
              <StandardButton title={t('Save')} action={saveManualExecutor} />
              <StandardButton title={t('Cancel')} action={() => setShowAddForm(false)} />
            </View>
          </View>
        )}

        {/* Selected Executor - Premium Enterprise 2025 */}
        {selectedExecutor && (
          <View style={{marginBottom: 16}}>
            <PremiumCard
              style={{
                borderWidth: 2,
                borderColor: '#10B981',
                backgroundColor: '#ECFDF5',
                shadowColor: '#10B981',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.15,
                shadowRadius: 12,
                elevation: 6,
              }}>
              <CardContent style={{padding: 14}}>
                {/* Selected Badge + Company Name + Close */}
                <View style={{flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12}}>
                  <View style={{flex: 1}}>
                    {/* Selected Badge */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: '#D1FAE5',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 8,
                        alignSelf: 'flex-start',
                        marginBottom: 8,
                        borderWidth: 1,
                        borderColor: '#6EE7B7',
                      }}>
                      <MaterialIcons name="check-circle" size={16} color="#059669" />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: '#065F46',
                          letterSpacing: 0.3,
                        }}>
                        {t('Selected')}
                      </Text>
                    </View>

                    {/* Company Name */}
                    <Text
                      style={{
                        fontSize: 17,
                        fontWeight: '700',
                        color: '#065F46',
                        lineHeight: 24,
                        marginBottom: 4,
                      }}
                      numberOfLines={2}>
                      {selectedExecutor.company_name}
                    </Text>

                    {/* Phone */}
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`tel:${selectedExecutor.phone}`)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}>
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: '#FFFFFF',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <Ionicons name="call" size={14} color="#059669" />
                      </View>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: '#047857',
                          textDecorationLine: 'underline',
                        }}>
                        {selectedExecutor.phone}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Unselect Button */}
                  <TouchableOpacity
                    onPress={unselectExecutor}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: '#FFFFFF',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderWidth: 1.5,
                      borderColor: '#FCA5A5',
                      shadowColor: '#EF4444',
                      shadowOffset: {width: 0, height: 2},
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 2,
                    }}>
                    <Ionicons name="close" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>

                <SectionDivider style={{marginVertical: 12}} />

                {/* Stats Row: Rating + Orders */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 16,
                    marginBottom: 12,
                  }}>
                  {/* Rating */}
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#FFFFFF',
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 8,
                      gap: 6,
                      shadowColor: '#000',
                      shadowOffset: {width: 0, height: 1},
                      shadowOpacity: 0.05,
                      shadowRadius: 2,
                      elevation: 1,
                    }}>
                    <Ionicons name="star" size={16} color="#F59E0B" />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '700',
                        color: '#111827',
                      }}>
                      {(selectedExecutor.average_rating || selectedExecutor.executor_rating || 0).toFixed(1)}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: '#6B7280',
                      }}>
                      ({selectedExecutor.reviews_count || 0})
                    </Text>
                  </View>

                  {/* Orders Count */}
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#FFFFFF',
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 8,
                      gap: 6,
                      shadowColor: '#000',
                      shadowOffset: {width: 0, height: 1},
                      shadowOpacity: 0.05,
                      shadowRadius: 2,
                      elevation: 1,
                    }}>
                    <Ionicons name="checkmark-done-circle" size={16} color="#10B981" />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '700',
                        color: '#111827',
                      }}>
                      {selectedExecutor.orders_count || 0}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: '#6B7280',
                        flex: 1,
                      }}
                      numberOfLines={1}>
                      {t('orders')}
                    </Text>
                  </View>
                </View>

                {/* Estimate Amount - Premium Display */}
                <View
                  style={{
                    backgroundColor: '#FFFFFF',
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderRadius: 10,
                    marginBottom: 12,
                    borderWidth: 1.5,
                    borderColor: '#D1FAE5',
                    shadowColor: '#10B981',
                    shadowOffset: {width: 0, height: 2},
                    shadowOpacity: 0.08,
                    shadowRadius: 4,
                    elevation: 2,
                  }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                      <Ionicons name="document-text-outline" size={18} color="#059669" />
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '600',
                          color: '#6B7280',
                        }}>
                        {t('Estimate')}:
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 20,
                        fontWeight: '800',
                        color: '#059669',
                        letterSpacing: 0.3,
                      }}>
                      {(() => {
                        const val = localValues[selectedExecutor.id]?.estimate_amount ?? selectedExecutor.estimate_amount ?? '';
                        if (val === 0 || val === '0' || val === '0.00' || val === '') {
                          return formatPrice(0).replace('~', '');
                        }
                        return formatPrice(parseFloat(val)).replace('~', '');
                      })()}
                    </Text>
                  </View>
                </View>

                {/* Action Buttons Row */}
                <View style={{flexDirection: 'row', gap: 8}}>
                  {/* View Profile Button */}
                  <TouchableOpacity
                    onPress={() => {
                      if (selectedExecutor.user_id) {
                        navigation.navigate('WorkerProfile', {executorId: selectedExecutor.user_id});
                      }
                    }}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: '#FFFFFF',
                      paddingVertical: 10,
                      borderRadius: 8,
                      borderWidth: 1.5,
                      borderColor: '#DBEAFE',
                      shadowColor: '#3B82F6',
                      shadowOffset: {width: 0, height: 2},
                      shadowOpacity: 0.1,
                      shadowRadius: 3,
                      elevation: 2,
                    }}>
                    <Ionicons name="person-circle-outline" size={18} color="#3B82F6" />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: '#3B82F6',
                      }}>
                      {t('View Profile')}
                    </Text>
                  </TouchableOpacity>

                  {/* View File/Link Button */}
                  {estimateMode[selectedExecutor.id] === 'link' ? (
                    localValues[selectedExecutor.id]?.estimate_link || selectedExecutor.estimate_link ? (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(localValues[selectedExecutor.id]?.estimate_link || selectedExecutor.estimate_link)}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          backgroundColor: '#FFFFFF',
                          paddingVertical: 10,
                          borderRadius: 8,
                          borderWidth: 1.5,
                          borderColor: '#DBEAFE',
                          shadowColor: '#3B82F6',
                          shadowOffset: {width: 0, height: 2},
                          shadowOpacity: 0.1,
                          shadowRadius: 3,
                          elevation: 2,
                        }}>
                        <Ionicons name="link" size={18} color="#3B82F6" />
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: '#3B82F6',
                          }}>
                          {t('View link')}
                        </Text>
                      </TouchableOpacity>
                    ) : null
                  ) : (
                    localFiles[selectedExecutor.id] || selectedExecutor.estimate_file_url ? (
                      <TouchableOpacity
                        onPress={() => viewEstimateFile(
                          selectedExecutor.estimate_file_url,
                          localFiles[selectedExecutor.id]?.name || 
                          localValues[selectedExecutor.id]?.selected_file_name ||
                          getFileNameFromUrl(selectedExecutor.estimate_file_url),
                          selectedExecutor.id
                        )}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          backgroundColor: '#FFFFFF',
                          paddingVertical: 10,
                          borderRadius: 8,
                          borderWidth: 1.5,
                          borderColor: '#DBEAFE',
                          shadowColor: '#3B82F6',
                          shadowOffset: {width: 0, height: 2},
                          shadowOpacity: 0.1,
                          shadowRadius: 3,
                          elevation: 2,
                        }}>
                        <Ionicons name="document-text-outline" size={18} color="#3B82F6" />
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: '#3B82F6',
                          }}>
                          {t('View file')}
                        </Text>
                      </TouchableOpacity>
                    ) : null
                  )}
                </View>
              </CardContent>
            </PremiumCard>
          </View>
        )}

        {/* Margin Calculator - Compact */}
        <View style={{marginBottom: 12}}>
          <PremiumCard>
            <View style={{padding: 10}}>
              {/* Project Budget - Compact */}
              {selectedId ? (
                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8}}>
                  <Text style={{fontSize: 12, fontWeight: '600', color: '#6B7280'}}>
                    {t('Project Budget')}:
                  </Text>
                  <Text style={{fontSize: 16, fontWeight: '700', color: '#111827'}}>
                    {formatPrice(parseFloat(executors.find(e => e.id === selectedId)?.estimate_amount || 0))}
                  </Text>
                </View>
              ) : (
                <Text style={{fontSize: 12, color: '#9CA3AF', fontStyle: 'italic', textAlign: 'center', marginBottom: 8}}>
                  {t('Select an executor to see budget')}
                </Text>
              )}

              {/* Commission Input - Compact */}
              <View style={{marginBottom: 8}}>
                <Text style={{fontSize: 11, fontWeight: '600', color: '#374151', marginBottom: 4}}>
                  {t('Commission Percent')} *
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#F9FAFB',
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderColor: commissionPercent ? '#3B82F6' : '#E5E7EB',
                    paddingHorizontal: 10,
                    paddingVertical: 1,
                  }}>
                  <TextInput
                    style={{flex: 1, fontSize: 14, color: '#111827', paddingVertical: 8}}
                    placeholder="0-100"
                    placeholderTextColor="#9CA3AF"
                    value={commissionPercent}
                    onChangeText={handleCommissionChange}
                    keyboardType="numeric"
                  />
                  {commissionPercent ? (
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  ) : null}
                </View>
              </View>

              {/* Calculation - Ultra Compact */}
              {selectedId && commissionPercent ? (
                <View
                  style={{
                    backgroundColor: '#F0F9FF',
                    paddingHorizontal: 8,
                    paddingVertical: 6,
                    borderRadius: 8,
                    marginBottom: 8,
                  }}>
                  <Text style={{fontSize: 10, fontWeight: '700', color: '#3B82F6', marginBottom: 2}}>
                    {formatPrice(parseFloat(executors.find(e => e.id === selectedId)?.estimate_amount || 0))} × {commissionPercent}% ÷ 100
                  </Text>
                </View>
              ) : null}

              {/* Your Margin - Compact */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: margin < 0 ? '#FEE2E2' : '#D1FAE5',
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 8,
                  borderWidth: 1.5,
                  borderColor: margin < 0 ? '#FCA5A5' : '#6EE7B7',
                }}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                  <Ionicons
                    name={margin < 0 ? 'alert-circle' : 'cash'}
                    size={16}
                    color={margin < 0 ? '#EF4444' : '#10B981'}
                  />
                  <Text style={{fontSize: 13, fontWeight: '700', color: margin < 0 ? '#991B1B' : '#065F46'}}>
                    {t('Your Margin')}:
                  </Text>
                </View>
                <Text style={{fontSize: 18, fontWeight: '800', color: margin < 0 ? '#DC2626' : '#059669'}}>
                  {formatPrice(margin)}
                </Text>
              </View>
            </View>
          </PremiumCard>
        </View>

      {/* Список исполнителей на рассмотрении (не выбранные) */}
      {executors.filter(e => e.id !== selectedId).length > 0 && (
        <View style={localStyles.section}>
          <Text style={localStyles.sectionTitle}>{t('Executors Under Consideration')}</Text>
          {executors.filter(e => e.id !== selectedId).map(executor => (
            <View key={executor.id} style={localStyles.executorListCard}>
              <View style={localStyles.rowBetween}>
                <View style={{flex: 1}}>
                  <Text style={localStyles.cardTitle}>{executor.company_name}</Text>
                  <Text style={localStyles.subtleText}>{executor.phone}</Text>
                  {!executor.is_manual && (
                    <Text style={localStyles.autoTag}>{t('From responses')}</Text>
                  )}
                </View>
                <TouchableOpacity
                  style={localStyles.selectButton}
                  onPress={() => selectExecutor(executor)}>
                  <Text style={localStyles.selectButtonText}>{t('Select')}</Text>
                </TouchableOpacity>
              </View>

              {/* Компактная форма сметы */}
              <View style={localStyles.compactEstimateSection}>
                <Text style={localStyles.compactSectionLabel}>{t('Estimate')}:</Text>
                <View style={localStyles.compactEstimateRow}>
                  <View style={localStyles.compactAmountField}>
                    <StandardInput
                      placeholder=""
                      value={(() => {
                        const val = localValues[executor.id]?.estimate_amount ?? executor.estimate_amount ?? '';
                        return val === 0 || val === '0' || val === '0.00' ? '' : val.toString();
                      })()}
                      keyboardType="numeric"
                      onChange={v => applyLocalPatch(executor.id, {estimate_amount: v})}
                      style={localStyles.compactInput}
                    />
                  </View>
                  {(isEstimateSaving[executor.id] || estimateSavedStatus[executor.id]) && (
                    <View style={localStyles.compactSaveIndicator}>
                      {isEstimateSaving[executor.id] ? (
                        <ActivityIndicator size="small" color={styles.colors.primary} />
                      ) : (
                        <MaterialIcons name="check-circle" size={16} color={styles.colors.green} />
                      )}
                    </View>
                  )}
                </View>

                {/* Компактный переключатель файл/ссылка */}
                <View style={localStyles.compactToggleRow}>
                  <TouchableOpacity
                    style={[
                      localStyles.compactToggleBtn,
                      estimateMode[executor.id] !== 'link' && localStyles.compactToggleBtnActive,
                    ]}
                    onPress={() => setEstimateMode(prev => ({...prev, [executor.id]: 'file'}))}>
                    <Ionicons 
                      name="document-attach" 
                      size={14} 
                      color={estimateMode[executor.id] !== 'link' ? '#fff' : styles.colors.textSecondary} 
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      localStyles.compactToggleBtn,
                      estimateMode[executor.id] === 'link' && localStyles.compactToggleBtnActive,
                    ]}
                    onPress={() => setEstimateMode(prev => ({...prev, [executor.id]: 'link'}))}>
                    <Ionicons 
                      name="link" 
                      size={14} 
                      color={estimateMode[executor.id] === 'link' ? '#fff' : styles.colors.textSecondary} 
                    />
                  </TouchableOpacity>
                </View>

                {/* Поле для файла или ссылки */}
                {estimateMode[executor.id] === 'link' ? (
                  <View style={localStyles.compactLinkFieldWrapper}>
                    <View style={localStyles.compactLinkInputContainer}>
                      <StandardInput
                        placeholder={t('Estimate link')}
                        value={(localValues[executor.id]?.estimate_link ?? executor.estimate_link ?? '').toString()}
                        onChange={v => applyLocalPatch(executor.id, {estimate_link: v})}
                        style={localStyles.compactInput}
                      />
                    </View>
                    {localValues[executor.id]?.estimate_link && (
                      <TouchableOpacity
                        style={localStyles.compactLinkIcon}
                        onPress={() => Linking.openURL(localValues[executor.id].estimate_link)}>
                        <Ionicons name="open-outline" size={18} color={styles.colors.primary} />
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <TouchableOpacity
                    style={localStyles.compactFileButton}
                    onPress={() => pickAndUploadEstimate(executor)}>
                    <Ionicons 
                      name={localFiles[executor.id] || executor.estimate_file_url ? "document-text" : "cloud-upload-outline"} 
                      size={16} 
                      color={styles.colors.primary} 
                    />
                    <Text style={localStyles.compactFileText} numberOfLines={1}>
                      {localFiles[executor.id]?.name || 
                       localValues[executor.id]?.selected_file_name || 
                       (executor.estimate_file_url ? getFileNameFromUrl(executor.estimate_file_url) : t('Upload file'))}
                    </Text>
                    {(localFiles[executor.id] || executor.estimate_file_url) && (
                      <TouchableOpacity
                        style={localStyles.compactViewIcon}
                        onPress={() => viewEstimateFile(
                          executor.estimate_file_url,
                          localFiles[executor.id]?.name || 
                          localValues[executor.id]?.selected_file_name ||
                          getFileNameFromUrl(executor.estimate_file_url),
                          executor.id
                        )}>
                        <Ionicons name="eye-outline" size={16} color={styles.colors.primary} />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

        {/* Action Buttons - Premium */}
        <View style={{marginTop: 8, marginBottom: 20}}>
          {/* Return to App & Archive - Row */}
          <View
            style={{
              flexDirection: 'row',
              gap: 12,
              marginBottom: 14,
            }}>
            {/* Return to App Button */}
            <TouchableOpacity
              onPress={() => openModal('returnToApp')}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 14,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: '#3B82F6',
                backgroundColor: '#FFFFFF',
                shadowColor: '#3B82F6',
                shadowOffset: {width: 0, height: 2},
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
              }}>
              <Ionicons name="arrow-back-circle" size={20} color="#3B82F6" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: '#3B82F6',
                }}>
                {t('Return to App')}
              </Text>
            </TouchableOpacity>

            {/* Archive Button */}
            <TouchableOpacity
              onPress={() => openModal('archive')}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 14,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: '#EF4444',
                backgroundColor: '#FFFFFF',
                shadowColor: '#EF4444',
                shadowOffset: {width: 0, height: 2},
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
              }}>
              <Ionicons name="archive" size={20} color="#EF4444" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: '#EF4444',
                }}>
                {t('Archive')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Next Step / Step Completed Button */}
          <TouchableOpacity
            onPress={() => {
              if (!isButtonDisabled) {
                validateAndNext();
              }
            }}
            disabled={isButtonDisabled}
            style={{
              opacity: isButtonDisabled ? 0.6 : 1,
            }}>
            <LinearGradient
              colors={isStepCompleted ? ['#10B981', '#059669'] : ['#3B82F6', '#2563EB']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: 16,
                borderRadius: 12,
                shadowColor: isStepCompleted ? '#10B981' : '#3B82F6',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 6,
                elevation: 4,
              }}>
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons
                    name={isStepCompleted ? 'checkmark-circle' : 'arrow-forward'}
                    size={24}
                    color="#FFFFFF"
                  />
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: '700',
                      color: '#FFFFFF',
                      letterSpacing: 0.5,
                    }}>
                    {isStepCompleted ? t('Step Completed') : t('Next Step')}
                  </Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* Модальные окна */}
      <OrderDetailsModal
        visible={showOrderDetails}
        onClose={() => setShowOrderDetails(false)}
        orderData={orderData}
        t={t}
      />

      <SelectExecutorModal
        visible={showSelectExecutor}
        onClose={() => setShowSelectExecutor(false)}
        onSelectExecutor={handleSelectFromRegistered}
        navigation={navigation}
        t={t}
      />

      {/* Premium Dialogs */}
      <PremiumAlertDialog
        visible={showErrorDialog}
        title={t('Error')}
        message={errorMessage}
        onDismiss={() => setShowErrorDialog(false)}
      />

      <PremiumConfirmDialog
        visible={showConfirmDialog}
        title={t('Confirmation')}
        message={confirmMessage}
        onConfirm={async () => {
          if (confirmAction) await confirmAction();
          setShowConfirmDialog(false);
        }}
        onCancel={() => setShowConfirmDialog(false)}
        confirmText={t('Confirm')}
        cancelText={t('Cancel')}
      />
    </Animated.View>
  );
}

// localStyles удалены - все стили теперь inline для премиум дизайна

const localStyles = {
  // Только необходимые стили для сохранения совместимости
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  buttonColumn: {
    gap: 8,
    marginTop: 8,
  },
  section: {
    marginBottom: 24,
  },
  executorListCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedCard: {
    borderWidth: 2,
    borderColor: '#10B981',
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  selectedBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
  },
  unselectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  unselectButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EF4444',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  subtleText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  autoTag: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 4,
    fontStyle: 'italic',
  },
  selectButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  selectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  marginCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  marginRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  marginDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  marginTotalLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  marginTotalValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#10B981',
  },
  negativeMargin: {
    color: '#EF4444',
  },
  budgetHint: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 4,
  },
  noSelectionText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 12,
  },
  calculationVisualization: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  calculationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  calculationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  calculationText: {
    fontSize: 14,
    color: '#111827',
  },
  calculationPercent: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  actionsSection: {
    gap: 16,
    marginTop: 24,
    marginBottom: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  returnButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#3B82F6',
  },
  returnButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  archiveButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EF4444',
  },
  archiveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
  nextButton: {
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  compactEstimateSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 10,
  },
  estimateRowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactSectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  compactEstimateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactAmountField: {
    flex: 1,
  },
  compactInput: {
    minHeight: 36,
  },
  compactSaveIndicator: {
    marginLeft: 4,
  },
  compactToggleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  compactToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  compactToggleBtnActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  compactLinkFieldWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compactLinkInputContainer: {
    flex: 1,
    minWidth: 0,
  },
  compactLinkIcon: {
    padding: 6,
    flexShrink: 0,
  },
  compactFileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  compactFileText: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  compactViewIcon: {
    padding: 4,
  },
  estimateValueText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3B82F6',
    letterSpacing: 0.3,
  },
  compactEmptyText: {
    fontSize: 13,
    color: '#9CA3AF',
    fontStyle: 'italic',
    paddingVertical: 8,
  },
};
