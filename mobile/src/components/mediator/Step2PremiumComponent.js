import React, {useState, useEffect, useMemo, useRef, useCallback} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {View, TouchableOpacity, ScrollView, ActivityIndicator, Linking, Platform, Animated} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import DocumentPicker from 'react-native-document-picker';
import FileViewer from 'react-native-file-viewer';
import RNFS from 'react-native-fs';
import Text from '../Text';
import config from '../../config';
import {api, retryApiCall} from '../../services';
import {notifyError, notifySuccess, notifyInfo} from '../../services/notify';
// Импортируем компоненты напрямую, чтобы избежать проблем с index.js
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';
import ContextBanner from '../premium/ContextBanner';
import PremiumInput from '../premium/PremiumInput';
import StickyActionBar from '../premium/StickyActionBar';
import ActionButton from '../premium/ActionButton';
import EmptyState from '../premium/EmptyState';
import StatusAlert from '../premium/StatusAlert';
import PremiumAlertDialog from '../premium/PremiumAlertDialog';
import PremiumConfirmDialog from '../premium/PremiumConfirmDialog';
import SelectedExecutorCard from './SelectedExecutorCard';
import ExecutorCompactCard from './ExecutorCompactCard';
import MarginCalculatorCard from './MarginCalculatorCard';
// OrderDetailsModal удален - используется новый экран MediatorOrderDetails
// SelectExecutorModal удален - используется новый экран MediatorExecutorSelection

// Local formatPrice function to avoid import issues
const formatPrice = (amount) => {
  if (!amount || amount === 0) return '0 AED';
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return '0 AED';
  return `${new Intl.NumberFormat('en-US').format(numericAmount)} AED`;
};

/**
 * Step2PremiumComponent - Премиум редизайн второго шага медиатора
 * Enterprise уровня 2025 с максимальным UX
 */
export default function Step2PremiumComponent({
  orderData,
  stepData,
  updateStepData,
  t,
  onNextStep,
  openModal,
  currentStep,
  activeTab,
  navigation,
}) {
  const dealId = orderData?.id;
  
  // === STATE ===
  const [executors, setExecutors] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualCompany, setManualCompany] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [localValues, setLocalValues] = useState({});
  const [estimateMode, setEstimateMode] = useState({});
  const [commissionPercent, setCommissionPercent] = useState(() => stepData?.[2]?.commissionPercent || '');
  const [margin, setMargin] = useState(0);
  const [notes, setNotes] = useState(() => stepData?.[2]?.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isCommissionSaving, setIsCommissionSaving] = useState(false);
  const [commissionSaved, setCommissionSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  // showOrderDetails удален - используется навигация на MediatorOrderDetails
  // showSelectExecutor удален - используется навигация на MediatorExecutorSelection
  const [isEstimateSaving, setIsEstimateSaving] = useState({});
  const [estimateSavedStatus, setEstimateSavedStatus] = useState({});
  const [localFiles, setLocalFiles] = useState(() => stepData?.[2]?.localFiles || {});
  
  // Premium dialogs
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  
  // Refs
  const estimateTimeoutRef = useRef({});
  const estimateSaveTimeoutRef = useRef({});
  const autoSaveCommissionTimerRef = useRef(null);
  
  // Анимации
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // === COMPUTED ===
  const isStepCompleted = currentStep > activeTab;
  const isButtonDisabled = isStepCompleted;
  const selectedExecutor = executors.find(e => e.id === selectedId);
  const otherExecutors = executors.filter(e => e.id !== selectedId);
  
  // Debug: Track executors changes
  useEffect(() => {
    console.log('Executors state changed:', executors.length, 'executors IDs:', executors.map(e => e.id));
  }, [executors]);

  // === EFFECTS ===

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

  // Расчет маржи
  useEffect(() => {
    const budget = selectedExecutor ? parseFloat(selectedExecutor.estimate_amount || 0) : 0;
    const commission = parseFloat(commissionPercent) || 0;
    const calculatedMargin = budget * (commission / 100);
    setMargin(calculatedMargin);
  }, [commissionPercent, selectedId, executors]);

  // Синхронизация с stepData
  useEffect(() => {
    if (stepData?.[2]?.commissionPercent && stepData[2].commissionPercent !== commissionPercent) {
      setCommissionPercent(stepData[2].commissionPercent);
    }
    if (stepData?.[2]?.notes && stepData[2].notes !== notes) {
      setNotes(stepData[2].notes);
    }
    if (stepData?.[2]?.localFiles) {
      setLocalFiles(stepData[2].localFiles);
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

  // Загрузка данных
  useEffect(() => {
    if (dealId) {
      Promise.all([
        loadExecutors(),
        loadMargin(),
      ]).finally(() => {
        setIsLoading(false);
      });
    }
  }, [dealId]);

  // Обновление данных при возврате на экран (например, после добавления исполнителя)
  useFocusEffect(
    useCallback(() => {
      if (dealId && !isLoading) {
        console.log('[Step2] Screen focused, reloading executors...');
        loadExecutors();
      }
    }, [dealId, isLoading]),
  );

  // Cleanup
  useEffect(() => {
    return () => {
      Object.values(estimateTimeoutRef.current).forEach(timeout => {
        if (timeout) clearTimeout(timeout);
      });
      Object.values(estimateSaveTimeoutRef.current).forEach(timeout => {
        if (timeout) clearTimeout(timeout);
      });
    };
  }, []);

  // === API FUNCTIONS ===

  const loadExecutors = async () => {
    console.log('loadExecutors called');
    const res = await retryApiCall(() => api.mediatorDeals.getExecutors(dealId));
    console.log('loadExecutors response:', res);
    if (res.success) {
      const list = res.result?.executors || res.data?.executors || [];
      console.log('Executors loaded, count:', list.length, 'executors:', list.map(e => e.id));
      // Создаем новый массив чтобы React точно заметил изменение
      setExecutors([...list]);
      const selected = list.find(e => e.is_selected);
      if (selected) {
        setSelectedId(selected.id);
      } else {
        setSelectedId(null);
      }
      const nextLocal = {};
      const nextMode = {};
      list.forEach(e => {
        nextLocal[e.id] = {
          estimate_amount: (e.estimate_amount ?? '').toString(),
          estimate_link: e.estimate_link || '',
          selected_file_name: getFileNameFromUrl(e.estimate_file_url),
        };
        nextMode[e.id] = e.estimate_file_url ? 'file' : e.estimate_link ? 'link' : 'file';
      });
      setLocalValues({...nextLocal});
      setEstimateMode({...nextMode});
    }
  };

  const loadMargin = async () => {
    if (commissionPercent && commissionPercent.trim() !== '') {
      return;
    }
    const res = await retryApiCall(() => api.mediatorDeals.getMargin(dealId));
    if (res.success && res.result?.margin) {
      const marginData = res.result.margin || res.data?.margin;
      if (marginData && marginData.commission_percent) {
        const serverCommission = marginData.commission_percent?.toString() || '';
        setCommissionPercent(serverCommission);
        updateStepData(2, {commissionPercent: serverCommission});
      }
    }
  };

  const addManualExecutor = async () => {
    // Закрываем предыдущую ошибку если была
    setShowErrorDialog(false);
    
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
      notifySuccess(t('Success'), t('Executor added'));
    } else {
      setErrorMessage(res.message || t('Failed to add executor'));
      setShowErrorDialog(true);
    }
  };

  const handleSelectFromRegistered = async executor => {
    console.log('[handleSelectFromRegistered] Executor data:', JSON.stringify(executor, null, 2));
    
    const userId = executor.user_id || executor.id;
    const payload = {
      user_id: userId,
      company_name: executor.name || executor.company_name,
      phone: executor.phone,
    };
    
    console.log('[handleSelectFromRegistered] Payload:', JSON.stringify(payload, null, 2));
    
    const res = await retryApiCall(() =>
      api.mediatorDeals.addExecutor(dealId, payload),
    );
    
    console.log('[handleSelectFromRegistered] API Response:', JSON.stringify(res, null, 2));
    
    if (res.success) {
      notifySuccess(t('Success'), t('Executor added successfully'));
      await loadExecutors();
    } else {
      console.error('[handleSelectFromRegistered] Error:', res.error);
      notifyError(t('Error'), res.message || res.error?.message || t('Failed to add executor'));
    }
  };

  const selectExecutor = async executor => {
    const res = await retryApiCall(() =>
      api.mediatorDeals.selectExecutor(dealId, executor.id),
    );
    if (res.success) {
      setSelectedId(executor.id);
      await loadExecutors();
      notifySuccess(t('Success'), t('Executor selected'));
    }
  };

  const deleteExecutor = executorId => {
    console.log('deleteExecutor called for executorId:', executorId);
    setConfirmMessage(t('Are you sure you want to delete this executor?'));
    const action = async () => {
      console.log('Delete action executing for executorId:', executorId);
      try {
        const res = await retryApiCall(() =>
          api.mediatorDeals.deleteExecutor(dealId, executorId),
        );
        console.log('Delete API response:', res);
        if (res.success) {
          console.log('Delete successful, reloading executors...');
          await loadExecutors();
          console.log('Executors reloaded after delete');
          notifySuccess(t('Success'), t('Executor deleted'));
        } else {
          console.log('Delete failed:', res.message);
          notifyError(t('Error'), res.message || t('Failed to delete executor'));
        }
      } catch (error) {
        console.error('Delete error:', error);
        notifyError(t('Error'), t('Failed to delete executor'));
      }
    };
    setConfirmAction(() => action);
    setShowConfirmDialog(true);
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

  const pickAndUploadEstimate = async executor => {
    try {
      const doc = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.pdf, DocumentPicker.types.images],
        copyTo: 'cachesDirectory',
      });
      const mime = guessMimeFromName(doc.name) || doc.type;
      const fileName = doc.name || `estimate_${Date.now()}.pdf`;
      const fileUri = doc.fileCopyUri || doc.uri;
      
      const newLocalFiles = {
        ...localFiles,
        [executor.id]: {uri: fileUri, type: mime, name: fileName},
      };
      setLocalFiles(newLocalFiles);
      updateStepData(2, {localFiles: newLocalFiles});
      
      setLocalValues(prev => ({
        ...prev,
        [executor.id]: {
          ...(prev[executor.id] || {}),
          selected_file_name: fileName,
        },
      }));
      
      notifyInfo(t('File selected'), t('It will be uploaded when you proceed to the next step'));
    } catch (e) {
      if (!DocumentPicker.isCancel(e)) {
        setErrorMessage(t('Failed to select file'));
        setShowErrorDialog(true);
      }
    }
  };

  const applyLocalPatch = (id, patch) => {
    setLocalValues(prev => {
      const newValues = {
        ...prev,
        [id]: {...(prev[id] || {}), ...patch},
      };
      if (estimateSaveTimeoutRef.current[id]) {
        clearTimeout(estimateSaveTimeoutRef.current[id]);
      }
      if (patch.estimate_amount !== undefined || patch.estimate_link !== undefined) {
        estimateSaveTimeoutRef.current[id] = setTimeout(() => {
          const executorValues = newValues[id] || {};
          autoSaveExecutorEstimate(id, executorValues.estimate_amount, executorValues.estimate_link);
        }, 1500);
      }
      return newValues;
    });
  };

  // Функция для форматирования URL
  const formatUrl = (url) => {
    if (!url || !url.trim()) return null;
    const trimmed = url.trim();
    // Если URL не начинается с http:// или https://, добавляем https://
    if (!/^https?:\/\//i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return trimmed;
  };

  const autoSaveExecutorEstimate = async (executorId, estimateAmount, estimateLink) => {
    if (!dealId || !executorId) return;
    setIsEstimateSaving(prev => ({...prev, [executorId]: true}));
    try {
      const patch = {};
      
      // Отправляем estimate_amount только если значение > 0
      const amount = parseFloat(estimateAmount);
      if (!isNaN(amount) && amount > 0) {
        patch.estimate_amount = amount;
      }
      
      // Отправляем estimate_link только если есть значение
      const link = formatUrl(estimateLink);
      if (link) {
        patch.estimate_link = link;
      }
      
      // Если нечего обновлять, выходим
      if (Object.keys(patch).length === 0) {
        setIsEstimateSaving(prev => ({...prev, [executorId]: false}));
        return;
      }
      
      const res = await retryApiCall(() =>
        api.mediatorDeals.updateExecutor(dealId, executorId, patch),
      );
      if (res.success) {
        setEstimateSavedStatus(prev => ({...prev, [executorId]: true}));
        setExecutors(prev =>
          prev.map(e => (e.id === executorId ? {...e, ...patch} : e)),
        );
        if (estimateTimeoutRef.current[executorId]) {
          clearTimeout(estimateTimeoutRef.current[executorId]);
        }
        estimateTimeoutRef.current[executorId] = setTimeout(() => {
          setEstimateSavedStatus(prev => ({...prev, [executorId]: false}));
        }, 2000);
      } else {
        // Показываем ошибку валидации
        const errorMsg = res.message || t('Failed to save estimate');
        notifyError(t('Error'), errorMsg);
      }
    } catch (error) {
      console.error('Error auto-saving executor estimate:', error);
      notifyError(t('Error'), t('Failed to save estimate'));
    } finally {
      setIsEstimateSaving(prev => ({...prev, [executorId]: false}));
    }
  };

  const handleCommissionChange = v => {
    const num = parseFloat(v);
    if (v === '' || (!isNaN(num) && num >= 0 && num <= 100)) {
      setCommissionPercent(v);
      updateStepData(2, {commissionPercent: v});
      
      // Автосохранение комиссии (дебаунс 1 сек)
      if (autoSaveCommissionTimerRef.current) {
        clearTimeout(autoSaveCommissionTimerRef.current);
      }
      
      autoSaveCommissionTimerRef.current = setTimeout(async () => {
        if (num > 0) {
          await autoSaveCommission(num);
        }
      }, 1000);
    }
  };
  
  const autoSaveCommission = async (percent) => {
    if (!selectedId) return; // Комиссия сохраняется только если выбран исполнитель
    
    try {
      setIsCommissionSaving(true);
      const res = await retryApiCall(() =>
        api.mediatorDeals.updateMarginPercent(dealId, percent),
      );
      
      if (res.success) {
        setCommissionSaved(true);
        setTimeout(() => setCommissionSaved(false), 2000);
      } else {
        notifyError(t('Error'), res.message || t('Failed to save commission'));
      }
    } catch (error) {
      console.error('Error auto-saving commission:', error);
    } finally {
      setIsCommissionSaving(false);
    }
  };

  const viewEstimateFile = async (fileUrl, fileName, executorId) => {
    try {
      const localFile = localFiles[executorId];
      if (localFile) {
        await FileViewer.open(localFile.uri, {
          displayName: localFile.name,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
        });
        return;
      }
      if (!fileUrl) {
        setErrorMessage(t('No file to view'));
        setShowErrorDialog(true);
        return;
      }
      const downloadUrl = `${config.baseUrl}/mediator/deals/${dealId}/executors/${executorId}/estimate/download`;
      const tempDir = RNFS.TemporaryDirectoryPath;
      const fileExtension = getFileTypeFromUrl(fileUrl).ext;
      const timestamp = new Date().getTime();
      const tempFileName = `estimate_${timestamp}.${fileExtension}`;
      const tempFilePath = `${tempDir}/${tempFileName}`;
      const downloadResult = await RNFS.downloadFile({
        fromUrl: downloadUrl,
        toFile: tempFilePath,
        headers: {'Authorization': `Bearer ${require('../../services/AuthManager').default.getToken()}`},
      }).promise;
      if (downloadResult.statusCode === 200) {
        await FileViewer.open(tempFilePath, {
          displayName: fileName || `estimate.${fileExtension}`,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
        });
      } else {
        setErrorMessage(t('Failed to download file'));
        setShowErrorDialog(true);
      }
    } catch (error) {
      setErrorMessage(t('Cannot open file. Please try again.'));
      setShowErrorDialog(true);
    }
  };

  const validateBeforeNext = () => {
    if (!executors.length) {
      notifyError(t('Error'), t('Add at least one executor'));
      return false;
    }
    if (!selectedId) {
      notifyError(t('Error'), t('Please select an approved executor'));
      return false;
    }
    const selectedExecutor = executors.find(e => e.id === selectedId);
    if (selectedExecutor) {
      const amount = parseFloat(selectedExecutor.estimate_amount || 0);
      if (amount <= 0) {
        notifyError(t('Error'), `${t('Executor')} "${selectedExecutor.company_name}": ${t('Estimate amount must be greater than 0')}`);
        return false;
      }
      // Файл и ссылка НЕ обязательны - могут быть лиды без сметы
    }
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
    return res.success;
  };

  const uploadLocalFiles = async () => {
    const uploadPromises = [];
    for (const [executorId, localFile] of Object.entries(localFiles)) {
      if (localFile) {
        uploadPromises.push(
          retryApiCall(() =>
            api.mediatorDeals.uploadEstimate(dealId, parseInt(executorId), localFile)
          ).then(res => ({executorId, success: res.success, error: res.message}))
          .catch(error => ({executorId, success: false, error: error.message}))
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
    setIsSaving(true);
    const filesUploaded = await uploadLocalFiles();
    if (!filesUploaded) {
      setIsSaving(false);
      return;
    }
    const saved = await saveMarginData();
    setIsSaving(false);
    if (saved) {
      notifySuccess(t('Success'), t('Step 2 completed'));
      if (onNextStep) onNextStep();
    }
  };

  // === UTILS ===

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
    const types = {
      pdf: 'application/pdf',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      csv: 'text/csv',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    };
    return types[ext];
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

  const getAvatarUrl = avatar => {
    if (!avatar) return null;
    if (avatar.startsWith('http')) return avatar;
    return `${config.baseUrl}${avatar}`;
  };

  // === RENDER ===

  // Loading State
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>
          {t('Loading Step 2 data...')}
        </Text>
        <Text style={styles.loadingHint}>
          {t('This may take a few seconds')}
        </Text>
      </View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{scale: scaleAnim}, {translateY: slideAnim}],
        },
      ]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        
        {/* Context Banner */}
        <ContextBanner
          type="tip"
          message={t('Select executors, negotiate prices, and calculate your margin. Everything is saved automatically')}
          style={styles.banner}
        />

        {/* Order Info - Compact */}
        <PremiumCard style={styles.orderCard}>
          <CardContent style={styles.orderContent}>
            <View style={styles.orderRow}>
              <Ionicons name="cash-outline" size={16} color="#3B82F6" />
              <Text style={styles.orderLabel}>
                {t('Budget')}: <Text style={styles.orderValue}>{formatPrice(orderData.max_amount)}</Text>
              </Text>
            </View>
            <View style={styles.orderRow}>
              <Ionicons name="person" size={16} color="#6B7280" />
              <Text style={styles.orderLabel}>
                {t('Customer')}: <Text style={styles.orderValue}>{orderData.customer?.name}</Text>
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('MediatorOrderDetails', {
                orderId: orderData.id,
                isAvailable: false, // Это активный заказ
              })}
              style={styles.viewDetailsButton}>
              <Ionicons name="eye-outline" size={16} color="#3B82F6" />
              <Text style={styles.viewDetailsText}>
                {t('View Full Details')}
              </Text>
            </TouchableOpacity>
          </CardContent>
        </PremiumCard>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <ActionButton
            title={t('+ Add Manual')}
            icon="person-add"
            variant="success"
            size="large"
            onPress={() => setShowAddForm(true)}
            fullWidth
          />
          <ActionButton
            title={t('+ Search')}
            icon="search"
            variant="primary"
            size="large"
            onPress={() => navigation.navigate('MediatorExecutorSelection', {
              dealId: dealId, // Передаем dealId вместо функции
            })}
            fullWidth
          />
        </View>

        {/* Add Form */}
        {showAddForm && (
          <PremiumCard style={styles.addFormCard}>
            <CardContent style={styles.addFormContent}>
              <Text style={styles.addFormTitle}>
                {t('Add Executor Manually')}
              </Text>
              <PremiumInput
                label={t('Company Name')}
                icon="business-outline"
                value={manualCompany}
                onChange={(val) => {
                  setManualCompany(val);
                  // Автоматически закрываем ошибку при вводе
                  if (showErrorDialog) setShowErrorDialog(false);
                }}
                placeholder={t('Enter company name')}
                required
              />
              <PremiumInput
                label={t('Phone')}
                icon="call-outline"
                value={manualPhone}
                onChange={(val) => {
                  setManualPhone(val);
                  // Автоматически закрываем ошибку при вводе
                  if (showErrorDialog) setShowErrorDialog(false);
                }}
                placeholder="+971 XX XXX XXXX"
                keyboardType="phone-pad"
                required
              />
              <View style={styles.addFormButtons}>
                <ActionButton
                  title={t('Cancel')}
                  variant="secondary"
                  onPress={() => setShowAddForm(false)}
                  flex={1}
                />
                <ActionButton
                  title={t('Save')}
                  icon="checkmark"
                  variant="primary"
                  onPress={addManualExecutor}
                  flex={1}
                />
              </View>
            </CardContent>
          </PremiumCard>
        )}

        {/* No Executors - Empty State */}
        {executors.length === 0 && !showAddForm && (
          <EmptyState
            icon="people-outline"
            iconSize={80}
            iconColor="#D1D5DB"
            title={t('No executors yet')}
            message={t('Add your first executor to start negotiations')}
            actionText={t('Add Executor')}
            actionIcon="add-circle"
            onActionPress={() => setShowAddForm(true)}
            style={styles.emptyState}
          />
        )}

        {/* Executors Added - None Selected */}
        {executors.length > 0 && !selectedId && (
          <StatusAlert
            type="info"
            message={t('Select an executor to proceed to the next step')}
            style={styles.statusAlert}
          />
        )}

        {/* Selected Executor */}
        {selectedExecutor && (
          <SelectedExecutorCard
            executor={selectedExecutor}
            localValues={localValues[selectedExecutor.id]}
            estimateMode={estimateMode[selectedExecutor.id]}
            localFile={localFiles[selectedExecutor.id]}
            onUnselect={unselectExecutor}
            onViewProfile={() => {
              if (selectedExecutor.user_id) {
                navigation.navigate('WorkerProfile', {executorId: selectedExecutor.user_id});
              }
            }}
            onViewEstimate={(type) => {
              if (type === 'link') {
                // Открываем ссылку в браузере
                const link = selectedExecutor.estimate_link;
                if (link) {
                  Linking.openURL(link).catch(err => {
                    notifyError(t('Error'), t('Could not open link'));
                  });
                }
              } else {
                // Открываем файл
                viewEstimateFile(
                  selectedExecutor.estimate_file_url,
                  localFiles[selectedExecutor.id]?.name || localValues[selectedExecutor.id]?.selected_file_name,
                  selectedExecutor.id
                );
              }
            }}
            onCall={() => Linking.openURL(`tel:${selectedExecutor.phone}`)}
            getAvatarUrl={getAvatarUrl}
            t={t}
          />
        )}

        {/* Margin Calculator - показывается только если выбран исполнитель */}
        {selectedId && (
          <MarginCalculatorCard
            projectBudget={parseFloat(selectedExecutor?.estimate_amount || 0)}
            commissionPercent={commissionPercent}
            onCommissionChange={handleCommissionChange}
            calculatedMargin={margin}
            autoSaving={isCommissionSaving}
            saved={commissionSaved}
            t={t}
          />
        )}

        {/* Other Executors */}
        {otherExecutors.length > 0 && (
          <View style={styles.otherExecutorsSection}>
            <Text style={styles.sectionTitle}>
              {t('Executors Under Consideration')}
            </Text>
            {otherExecutors.map((executor, index) => (
              <ExecutorCompactCard
                key={executor.id}
                executor={executor}
                localValues={localValues[executor.id]}
                estimateMode={estimateMode[executor.id]}
                localFile={localFiles[executor.id]}
                autoSaving={isEstimateSaving[executor.id]}
                saved={estimateSavedStatus[executor.id]}
                onSelect={() => selectExecutor(executor)}
                onDelete={() => deleteExecutor(executor.id)}
                onAmountChange={v => applyLocalPatch(executor.id, {estimate_amount: v})}
                onLinkChange={v => applyLocalPatch(executor.id, {estimate_link: v})}
                onFilePick={() => pickAndUploadEstimate(executor)}
                onFileView={() => viewEstimateFile(
                  executor.estimate_file_url,
                  localFiles[executor.id]?.name || localValues[executor.id]?.selected_file_name,
                  executor.id
                )}
                onToggleMode={mode => setEstimateMode({...estimateMode, [executor.id]: mode})}
                getAvatarUrl={getAvatarUrl}
                t={t}
                index={index}
              />
            ))}
          </View>
        )}

        {/* Notes Section - УБРАНО, так как есть чат с комментариями
        <PremiumCard style={styles.notesCard}>
          <CardContent style={styles.notesContent}>
            <PremiumInput
              label={t('Notes')}
              value={notes}
              onChange={text => {
                setNotes(text);
                updateStepData(2, {notes: text});
              }}
              placeholder={t('Add notes about negotiations...')}
              multiline
              numberOfLines={3}
            />
          </CardContent>
        </PremiumCard>
        */}

        {/* Spacer for sticky action bar */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Sticky Action Bar */}
      <StickyActionBar>
        <View style={styles.secondaryActions}>
          <ActionButton
            title={t('Return to App')}
            icon="arrow-back-circle"
            variant="secondary"
            size="large"
            onPress={() => openModal('returnToApp')}
            fullWidth
          />
          <ActionButton
            title={t('Archive')}
            icon="archive"
            variant="danger"
            size="large"
            onPress={() => openModal('archive')}
            fullWidth
          />
        </View>

        <ActionButton
          title={isStepCompleted ? t('Step Completed') : t('Next Step')}
          icon={isStepCompleted ? 'checkmark-circle' : 'arrow-forward'}
          variant={isStepCompleted ? 'success' : 'primary'}
          size="large"
          fullWidth
          loading={isSaving}
          disabled={isButtonDisabled}
          onPress={validateAndNext}
        />
      </StickyActionBar>

      {/* Modals */}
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
          console.log('Confirm button pressed, confirmAction exists:', !!confirmAction);
          if (confirmAction) {
            await confirmAction();
          }
          console.log('Action completed, closing dialog');
          setShowConfirmDialog(false);
        }}
        onCancel={() => {
          console.log('Cancel button pressed');
          setShowConfirmDialog(false);
        }}
        confirmText={t('Confirm')}
        cancelText={t('Cancel')}
      />
    </Animated.View>
  );
}

const styles = {
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  loadingHint: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  banner: {
    marginBottom: 16,
  },
  orderCard: {
    marginBottom: 16,
  },
  orderContent: {
    padding: 12,
    gap: 8,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  orderValue: {
    fontWeight: '600',
    color: '#111827',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B82F6',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  addFormCard: {
    marginBottom: 16,
  },
  addFormContent: {
    padding: 16,
  },
  addFormTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  addFormButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  emptyState: {
    marginVertical: 32,
  },
  statusAlert: {
    marginBottom: 16,
  },
  otherExecutorsSection: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  notesCard: {
    marginTop: 16,
  },
  notesContent: {
    padding: 16,
  },
  bottomSpacer: {
    height: 70,
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
};

