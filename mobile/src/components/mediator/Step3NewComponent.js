import React, {useState, useEffect, useCallback, useRef} from 'react';
import {View, TouchableOpacity, Alert, Linking, Platform, ActivityIndicator, ScrollView, StyleSheet} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import styles from '../../styles';
import Text from '../Text';
import TextArea from '../TextArea';
import StandardButton from '../StandardButton';
import DatePickerInput from '../DatePickerInput';
import {formatPrice} from '../../services/utils';
import {notifySuccess, notifyError} from '../../services/notify';
import {api, retryApiCall, AuthManager} from '../../services';
import config from '../../config';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// OrderDetailsModal удален - используется новый экран MediatorOrderDetails

// Premium Components
import ContextBanner from '../premium/ContextBanner';
import DealProgressTimeline from './DealProgressTimeline';
import FinancialSummaryCard from './FinancialSummaryCard';
import DealSummaryCard from './DealSummaryCard';
import InvoiceStatusCard from './InvoiceStatusCard';
import CommissionStatusCard from './CommissionStatusCard';
import DealActionBar from './DealActionBar';

// Функция для форматирования цены с валютой
const formatPriceWithCurrency = (amount) => {
  if (!amount || amount === 0) return '0 AED';
  const formatted = formatPrice(amount);
  return `${formatted} AED`;
};

export default function Step3Component({
  orderData,
  stepData,
  updateStepData,
  onCompleteSuccess,
  onCompleteRejection,
  openModal,
  dealId,
  t,
  currentStep,
  activeTab,
  navigation,
}) {
  const [loading, setLoading] = useState(false);
  const [dealData, setDealData] = useState(null);
  const [actualDealId, setActualDealId] = useState(dealId); // Реальный ID сделки после создания
  const [marginData, setMarginData] = useState(null); // Данные маржи из Step 2
  // showOrderDetails удален - используется навигация на MediatorOrderDetails

  // Определяем, заблокирована ли кнопка Complete
  const isStepCompleted = currentStep > activeTab;
  const isButtonDisabled = isStepCompleted;
  const [selectedExecutor, setSelectedExecutor] = useState(null); // Выбранный исполнитель из Step 2
  const [commissionReceivedDate, setCommissionReceivedDate] = useState(() => {
    // Восстанавливаем дату из stepData если она есть
    if (stepData[3]?.commission_received_date) {
      return stepData[3].commission_received_date;
    }
    return null;
  });
  const [notes, setNotes] = useState(() => stepData[3]?.notes || '');
  const [closeReason, setCloseReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedStatus, setSavedStatus] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const savedTimeoutRef = useRef(null);

  useEffect(() => {
    if (dealId) {
      fetchDealData();
      fetchMarginData(); // Загружаем данные маржи из Step 2
      fetchExecutorsData(); // Загружаем исполнителей из Step 2
    }
  }, [dealId]);

  // Обновляем данные при возврате на экран (например, после генерации инвойса)
  useFocusEffect(
    useCallback(() => {
      if (dealId) {
        console.log('[Step3] Screen focused, refreshing deal data');
        fetchDealData();
      }
    }, [dealId])
  );

  useEffect(() => {
    if (stepData[3]?.notes && stepData[3].notes !== notes) {
      setNotes(stepData[3].notes);
    }
    // Синхронизируем дату комиссии из stepData
    if (stepData[3]?.commission_received_date && stepData[3].commission_received_date !== commissionReceivedDate) {
      setCommissionReceivedDate(stepData[3].commission_received_date);
    }
  }, [stepData]);

  const fetchMarginData = async () => {
    try {
      const response = await retryApiCall(() =>
        api.mediatorDeals.getMargin(dealId),
      );

      if (response.success) {
        const margin = response.result?.margin || response.data?.margin;
        setMarginData(margin);
        console.log('Margin data loaded:', margin);
      }
    } catch (error) {
      console.error('Error fetching margin data:', error);
    }
  };

  const fetchExecutorsData = async () => {
    try {
      const response = await retryApiCall(() =>
        api.mediatorDeals.getExecutors(dealId),
      );

      if (response.success) {
        const executors = response.result?.executors || response.data?.executors || [];
        const selected = executors.find(e => e.is_selected);
        if (selected) {
          setSelectedExecutor(selected);
          console.log('Selected executor loaded:', selected);
        }
      }
    } catch (error) {
      console.error('Error fetching executors data:', error);
    }
  };

  const fetchDealData = async () => {
    try {
      setLoading(true);
      const response = await retryApiCall(() =>
        api.mediatorDeals.getStep3Data(dealId),
      );

      if (response.success) {
        const data = response.result || response.data;
        setDealData(data);
        
        // Сохраняем реальный ID сделки (может отличаться от order_id)
        if (data.deal?.id) {
          setActualDealId(data.deal.id);
          console.log('Deal ID updated:', data.deal.id);
        }
        
        // Устанавливаем дату комиссии из deal (независимо от инвойса)
        if (data.deal?.commission_date) {
          const receivedDate = new Date(data.deal.commission_date);
          // Форматируем в DD.MM.YYYY для DatePickerInput
          const formattedDate = receivedDate.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });
          setCommissionReceivedDate(formattedDate);
          console.log('Commission date loaded from deal:', formattedDate);
        } else if (stepData[3]?.commission_received_date) {
          // Если дата не сохранена на сервере, но есть в stepData, восстанавливаем её
          setCommissionReceivedDate(stepData[3].commission_received_date);
          console.log('Commission date restored from stepData:', stepData[3].commission_received_date);
        }
      } else {
        // Обработка ошибки
        const errorMessage = typeof response.error === 'string' 
          ? response.error 
          : response.error?.message || t('Failed to load deal data');
        
        console.error('Failed to load deal data:', response);
        notifyError(t('Error'), errorMessage);
        
        // Если сделка не найдена, показываем fallback данные из orderData
        if (response.status === 404 || response.status === 500) {
          console.log('Deal not found, using fallback data from orderData');
          setDealData({
            deal: {
              id: dealId,
              order_id: orderData.id,
              project_budget: orderData.max_amount,
              commission_percent: 0,
              commission_amount: orderData.mediator_margin || 0,
              status: 'in_progress',
            },
            order: orderData,
            executor: orderData.executor || {name: orderData.executor_contact_name},
            invoice: null,
            can_close_successfully: false,
            can_close_unsuccessfully: true,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching deal data:', error);
      const errorMessage = error?.message || t('Network error');
      notifyError(t('Error'), errorMessage);
      
      // Fallback данные
      setDealData({
        deal: {
          id: dealId,
          order_id: orderData.id,
          project_budget: orderData.max_amount,
          commission_percent: 0,
          commission_amount: orderData.mediator_margin || 0,
          status: 'in_progress',
        },
        order: orderData,
        executor: orderData.executor || {name: orderData.executor_contact_name},
        invoice: null,
        can_close_successfully: false,
        can_close_unsuccessfully: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = useCallback(async () => {
    setIsSaving(true);
    setSavedStatus(false);

    try {
      const success = await updateStepData(3, {
        notes: notes,
      });

      if (success) {
        setSavedStatus(true);
        setHasUnsavedChanges(false);
        notifySuccess(t('Success'), t('Comment saved successfully'));
        
        // Скрываем индикатор "Сохранено" через 3 секунды
        if (savedTimeoutRef.current) {
          clearTimeout(savedTimeoutRef.current);
        }
        savedTimeoutRef.current = setTimeout(() => {
          setSavedStatus(false);
        }, 3000);
      } else {
        notifyError(t('Error'), t('Failed to save comment'));
      }
      
      setIsSaving(false);
      return success;
    } catch (error) {
      console.error('Step3Component: Error saving notes:', error);
      notifyError(t('Error'), t('Failed to save comment'));
      setIsSaving(false);
      return false;
    }
  }, [notes, updateStepData, t]);

  const handleNotesChange = text => {
    setNotes(text);
    setHasUnsavedChanges(true);
    setSavedStatus(false);
  };

  // Очистка таймера при unmount
  useEffect(() => {
    return () => {
      if (savedTimeoutRef.current) {
        clearTimeout(savedTimeoutRef.current);
      }
    };
  }, []);

  const generateInvoice = () => {
    // Открываем экран формы инвойса с данными
    navigation.navigate('InvoiceForm', {
      orderData,
      dealId: actualDealId,
      marginData,
      selectedExecutor,
    });
  };

  const sendInvoice = async () => {
    try {
      setLoading(true);
      const response = await retryApiCall(() =>
        api.mediatorDeals.sendInvoice(actualDealId),
      );

      if (response.success) {
        notifySuccess(t('Success'), t('Invoice sent successfully'));
        await fetchDealData();
      } else {
        const errorMessage = typeof response.error === 'string' 
          ? response.error 
          : response.error?.message || t('Failed to send invoice');
        notifyError(t('Error'), errorMessage);
      }
    } catch (error) {
      console.error('Error sending invoice:', error);
      notifyError(t('Error'), t('Network error'));
    } finally {
      setLoading(false);
    }
  };

  const downloadInvoice = async () => {
    try {
      setLoading(true);
      
      // Получаем токен для авторизации
      const token = AuthManager.getToken();
      const downloadUrl = `${config.baseUrl}/mediator/deals/${actualDealId}/invoice/download`;
      
      // Создаем путь для сохранения файла
      const fileName = `invoice_${dealData?.invoice?.invoice_number || actualDealId}.pdf`;
      
      // Используем временную директорию вместо DownloadDirectory (может быть null)
      const tempDir = RNFS.TemporaryDirectoryPath || RNFS.DocumentDirectoryPath;
      const downloadPath = `${tempDir}/${fileName}`;
      
      console.log('Downloading invoice to:', downloadPath);
      
      // Скачиваем файл
      const downloadResult = await RNFS.downloadFile({
        fromUrl: downloadUrl,
        toFile: downloadPath,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/pdf',
        },
      }).promise;
      
      console.log('Download result:', downloadResult);
      
      if (downloadResult.statusCode === 200) {
        // Открываем файл для просмотра
        try {
          await FileViewer.open(downloadPath, {
            displayName: fileName,
            showOpenWithDialog: Platform.OS === 'android',
            showAppsSuggestions: Platform.OS === 'android',
          });
          notifySuccess(t('Success'), t('Invoice opened successfully'));
        } catch (viewError) {
          console.log('Cannot open file viewer:', viewError);
          notifyError(t('Error'), t('Cannot open PDF viewer'));
        }
      } else {
        throw new Error(`Download failed with status: ${downloadResult.statusCode}`);
      }
    } catch (error) {
      console.error('Error downloading invoice:', error);
      notifyError(t('Error'), t('Failed to download invoice: ') + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Обработчик изменения даты комиссии - сохраняет в stepData и на сервер
  const handleCommissionDateChange = useCallback(async (date) => {
    setCommissionReceivedDate(date);
    // Сохраняем дату в stepData для восстановления при следующем заходе
    if (date) {
      updateStepData(3, { commission_received_date: date });
      console.log('Commission date saved to stepData:', date);
      
      // Сохраняем дату на сервер
      try {
        // Преобразуем дату в ISO формат
        let isoDate;
        if (typeof date === 'string') {
          if (date.includes('.')) {
            const [day, month, year] = date.split('.');
            const dateObj = new Date(year, month - 1, day);
            isoDate = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
          } else if (date.includes('-')) {
            const dateObj = new Date(date);
            isoDate = dateObj.toISOString().split('T')[0];
          } else {
            isoDate = date;
          }
        } else if (date instanceof Date) {
          isoDate = date.toISOString().split('T')[0];
        }
        
        console.log('Saving commission date to server:', isoDate);
        const response = await api.mediatorDeals.saveCommissionDate(actualDealId, isoDate);
        
        if (response.success) {
          console.log('Commission date saved to server successfully');
        } else {
          console.warn('Failed to save commission date to server:', response.error);
        }
      } catch (error) {
        console.error('Error saving commission date:', error);
      }
    }
  }, [updateStepData, actualDealId]);

  const markCommissionReceived = async () => {
    if (!commissionReceivedDate) {
      notifyError(t('Error'), t('Please select commission received date'));
      return;
    }

    if (loading) {
      console.log('Already processing commission, skipping duplicate call');
      return;
    }

    try {
      setLoading(true);
      
      // Преобразуем дату в ISO формат
      let isoDate;
      if (typeof commissionReceivedDate === 'string') {
        // Если это строка в формате DD.MM.YYYY, конвертируем в ISO
        if (commissionReceivedDate.includes('.')) {
          const [day, month, year] = commissionReceivedDate.split('.');
          const date = new Date(year, month - 1, day);
          isoDate = date.toISOString();
        } else if (commissionReceivedDate.includes('-')) {
          // Формат YYYY-MM-DD
          const date = new Date(commissionReceivedDate);
          isoDate = date.toISOString();
        } else {
          isoDate = commissionReceivedDate;
        }
      } else if (commissionReceivedDate instanceof Date) {
        // Если это объект Date, конвертируем в ISO
        isoDate = commissionReceivedDate.toISOString();
      } else {
        notifyError(t('Error'), t('Invalid date format'));
        setLoading(false);
        return;
      }
      
      console.log('Commission date converted:', commissionReceivedDate, '→', isoDate);
      
      const response = await retryApiCall(() =>
        api.mediatorDeals.markCommissionReceived(actualDealId, isoDate),
      );

      if (response.success) {
        notifySuccess(t('Success'), t('Commission marked as received'));
        await fetchDealData();
      } else {
        const errorMessage = typeof response.error === 'string' 
          ? response.error 
          : response.error?.message || t('Failed to mark commission as received');
        notifyError(t('Error'), errorMessage);
      }
    } catch (error) {
      console.error('Error marking commission:', error);
      notifyError(t('Error'), t('Network error'));
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSuccess = async () => {
    Alert.alert(
      t('Confirm'),
      t('Are you sure you want to close this deal successfully?'),
      [
        {text: t('Cancel'), style: 'cancel'},
        {
          text: t('Close Successfully'),
          style: 'default',
          onPress: async () => {
            try {
              setLoading(true);
              const response = await retryApiCall(() =>
                api.mediatorDeals.closeDeal(actualDealId, 'success'),
              );

              if (response.success) {
                await handleSaveNotes();
                notifySuccess(t('Success'), t('Deal closed successfully'));
                if (onCompleteSuccess) {
            onCompleteSuccess(notes);
                }
              } else {
                const errorMessage = typeof response.error === 'string' 
                  ? response.error 
                  : response.error?.message || t('Failed to close deal');
                notifyError(t('Error'), errorMessage);
              }
            } catch (error) {
              console.error('Error closing deal:', error);
              notifyError(t('Error'), t('Network error'));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const handleCloseFailure = () => {
    Alert.prompt(
      t('Close Deal Unsuccessfully'),
      t('Please provide a reason for closing this deal unsuccessfully'),
      [
        {text: t('Cancel'), style: 'cancel'},
        {
          text: t('Close'),
                  style: 'destructive',
                  onPress: async reason => {
            if (!reason?.trim()) {
              notifyError(t('Error'), t('Please provide a reason for closing'));
              return;
            }

            try {
              setLoading(true);
              const response = await retryApiCall(() =>
                api.mediatorDeals.closeDeal(actualDealId, 'failure', reason.trim()),
              );

              if (response.success) {
                await handleSaveNotes();
                notifySuccess(t('Success'), t('Deal closed unsuccessfully'));
                if (onCompleteRejection) {
                      onCompleteRejection(reason.trim());
                }
                    } else {
                const errorMessage = typeof response.error === 'string' 
                  ? response.error 
                  : response.error?.message || t('Failed to close deal');
                notifyError(t('Error'), errorMessage);
              }
            } catch (error) {
              console.error('Error closing deal:', error);
              notifyError(t('Error'), t('Network error'));
            } finally {
              setLoading(false);
                    }
                  },
                },
              ],
              'plain-text',
    );
  };

  if (loading && !dealData) {
    return (
      <View style={localStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={localStyles.loadingText}>{t('Loading deal data...')}</Text>
        <Text style={localStyles.loadingHint}>
          {t('Fetching invoice and commission status')}
        </Text>
      </View>
    );
  }

  // Определяем шаги прогресса
  const progressSteps = [
    {id: 'created', label: t('Created'), completed: true},
    {id: 'executor', label: t('Executor'), completed: true},
    {id: 'invoice', label: t('Invoice'), completed: !!dealData?.invoice, active: !dealData?.invoice},
    {id: 'commission', label: t('Commission'), completed: !!dealData?.invoice?.commission_received_at, active: !!dealData?.invoice && !dealData?.invoice?.commission_received_at},
    {id: 'close', label: t('Close'), completed: false, active: false},
  ];

  return (
    <>
      <View style={localStyles.container}>
        {/* Context Banner */}
        <ContextBanner
          icon="information-circle"
          iconColor="#3B82F6"
          backgroundColor="#EFF6FF"
          borderColor="#3B82F6"
          message={t('Step 3: Generate invoice and close the deal')}
        />

        {/* Deal Progress Timeline */}
        <DealProgressTimeline steps={progressSteps} />

        {/* Deal Summary Card */}
        <DealSummaryCard
          orderTitle={dealData?.order?.title || orderData.title}
          executorName={
            selectedExecutor?.company_name ||
            dealData?.executor?.name ||
            dealData?.order?.executor_contact_name ||
            orderData.executor_contact_name
          }
          executorPhone={
            selectedExecutor?.phone ||
            dealData?.executor?.phone ||
            dealData?.order?.executor_contact_phone ||
            orderData.executor_contact_phone
          }
          projectBudget={
            marginData?.project_budget ||
            dealData?.deal?.project_budget ||
            dealData?.order?.max_amount ||
            orderData.max_amount ||
            0
          }
          commissionPercent={
            marginData?.commission_percent ||
            dealData?.deal?.commission_percent ||
            0
          }
          commissionAmount={
            marginData?.margin_amount ||
            dealData?.deal?.commission_amount ||
            orderData.mediator_margin ||
            0
          }
          onViewDetails={() => navigation.navigate('MediatorOrderDetails', {
            orderId: orderData.id,
            isAvailable: false, // Это активный заказ
          })}
          currency="AED"
          t={t}
        />

        {/* Financial Summary Card */}
        <FinancialSummaryCard
          commissionAmount={
            marginData?.margin_amount ||
            dealData?.deal?.commission_amount ||
            orderData.mediator_margin ||
            0
          }
          commissionPercent={
            marginData?.commission_percent ||
            dealData?.deal?.commission_percent ||
            0
          }
          projectBudget={
            marginData?.project_budget ||
            dealData?.deal?.project_budget ||
            dealData?.order?.max_amount ||
            orderData.max_amount ||
            0
          }
          currency="AED"
          highlighted={true}
        />

        {/* Invoice Status Card */}
        <InvoiceStatusCard
          invoice={dealData?.invoice}
          onSend={sendInvoice}
          onDownload={downloadInvoice}
          onResend={sendInvoice}
          onGenerate={generateInvoice}
          loading={loading}
          t={t}
        />

        {/* Commission Status Card */}
        <CommissionStatusCard
          commissionAmount={
            marginData?.margin_amount ||
            dealData?.deal?.commission_amount ||
            orderData.mediator_margin ||
            0
          }
          receivedDate={commissionReceivedDate}
          onDateChange={handleCommissionDateChange}
          onMarkReceived={markCommissionReceived}
          isReceived={!!dealData?.invoice?.commission_received_at}
          loading={loading}
          currency="AED"
          t={t}
        />

        {/* Bottom spacer for sticky bar */}
        <View style={localStyles.bottomSpacer} />
      </View>

      {/* Deal Action Bar (Sticky) */}
      <DealActionBar
        canCloseSuccessfully={dealData?.can_close_successfully}
        canCloseUnsuccessfully={dealData?.can_close_unsuccessfully}
        isCompleted={isStepCompleted}
        onArchive={() => openModal('archive')}
        onCloseSuccess={handleCloseSuccess}
        onCloseFailure={handleCloseFailure}
        loading={loading}
        t={t}
      />

    </>
  );
}

const localStyles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  loadingHint: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  bottomSpacer: {
    height: 160, // Space for sticky bar with 3 buttons
  },
});
