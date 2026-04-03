import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {useSelector} from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../components/Text';
import StandardInput from '../components/StandardInput';
import TextArea from '../components/TextArea';
import HeaderBack from '../headers/HeaderBack';
import StandardButton from '../components/StandardButton';
import DatePickerInput from '../components/DatePickerInput';
import styles from '../styles';
import {api, retryApiCall} from '../services';
import {notifyError, notifySuccess} from '../services/notify';
import {formatPrice} from '../services/utils';

// Premium Components
import PremiumInput from '../components/premium/PremiumInput';
import CollapsibleInvoiceSection from '../components/mediator/CollapsibleInvoiceSection';
import InvoiceFinancialSummary from '../components/mediator/InvoiceFinancialSummary';
import ActionButton from '../components/premium/ActionButton';

export default function InvoiceForm({navigation, route}) {
  const {t} = useTranslation();
  const {orderData, dealId, marginData, selectedExecutor} = route.params || {};
  const userData = useSelector(state => state.auth.userData);
  
  // Логируем dealId сразу при загрузке компонента
  console.log('[InvoiceForm] Component mounted, dealId:', dealId);

  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [invoiceNumberLoaded, setInvoiceNumberLoaded] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const autoSaveTimerRef = useRef(null);
  const [invoiceData, setInvoiceData] = useState({
    // Invoice header
    invoice_no: '', // Пустой, будет загружен с сервера
    invoice_date: new Date().toISOString().split('T')[0],

    // FROM (Mediator/Company)
    from_company_name: '',
    from_license: '',
    from_trn: '',
    from_bank_name: '',
    from_bank_account: '',
    from_iban: '',
    from_swift: '',
    from_address: '',
    from_po: '',
    from_phone: '',
    from_email: '',

    // TO (Client)
    to_company_name: '',
    to_license: '',
    to_trn: '',
    to_bank_name: '',
    to_bank_account: '',
    to_iban: '',
    to_swift: '',
    to_address: '',
    to_po: '',
    to_phone: '',
    to_email: '',

    // Financial
    subtotal: 0,
    vat_rate: 5,
    vat_amount: 0,
    total_amount: 0,

    // Additional
    notes: 'No VAT has been applied in accordance with UAE VAT law.',
    authorized_signature: '',
  });

  // Загружаем следующий номер инвойса ПЕРВЫМ (приоритет)
  useEffect(() => {
    console.log('[InvoiceForm] ⚡ useEffect for invoice number triggered, dealId:', dealId, 'route.params:', route.params);
    
    // Проверяем dealId из route.params напрямую
    const currentDealId = dealId || route.params?.dealId;
    
    if (!currentDealId) {
      console.warn('[InvoiceForm] ⚠️ dealId is not available yet, will retry when available');
      // НЕ устанавливаем дефолтный номер, пока не получим dealId
      return;
    }
    
    const loadNextInvoiceNumber = async () => {
      console.log('[InvoiceForm] 🔄 Loading next invoice number for dealId:', currentDealId);
      
      try {
        console.log('[InvoiceForm] 📞 Calling API getNextInvoiceNumber...');
        const response = await retryApiCall(() =>
          api.mediatorDeals.getNextInvoiceNumber(currentDealId),
        );
        
        console.log('[InvoiceForm] 📥 getNextInvoiceNumber response:', JSON.stringify(response, null, 2));
        
        // Проверяем разные варианты структуры ответа
        const nextNumber = 
          response.next_invoice_number ||
          response.result?.next_invoice_number ||
          response.data?.next_invoice_number ||
          (response.result && typeof response.result === 'string' ? response.result : null);
        
        if (response.success && nextNumber) {
          console.log('[InvoiceForm] ✅ Setting invoice number:', nextNumber);
          setInvoiceData(prev => ({
            ...prev,
            invoice_no: nextNumber,
          }));
          setInvoiceNumberLoaded(true);
          console.log('[InvoiceForm] ✅ Next invoice number loaded:', nextNumber);
        } else {
          console.warn('[InvoiceForm] ❌ Failed to get next invoice number, response:', response);
          // Только если номер еще не загружен, устанавливаем дефолтный
          setInvoiceData(prev => {
            if (!prev.invoice_no) {
              const defaultNumber = `INV-${new Date().getFullYear()}-001`;
              console.log('[InvoiceForm] ⚠️ Using default number:', defaultNumber);
              return {...prev, invoice_no: defaultNumber};
            }
            return prev;
          });
        }
      } catch (error) {
        console.error('[InvoiceForm] ❌ Error loading next invoice number:', error);
        // Только если номер еще не загружен, устанавливаем дефолтный
        setInvoiceData(prev => {
          if (!prev.invoice_no) {
            const defaultNumber = `INV-${new Date().getFullYear()}-001`;
            console.log('[InvoiceForm] ⚠️ Using default number on error:', defaultNumber);
            return {...prev, invoice_no: defaultNumber};
          }
          return prev;
        });
      }
    };
    
    loadNextInvoiceNumber();
  }, [dealId, route.params]);

  useEffect(() => {
    // Логируем данные для отладки
    console.log('[InvoiceForm] Received data:', {
      orderData,
      marginData,
      selectedExecutor,
      dealId,
      userData,
    });

    // Автозаполнение данных из order и deal
    if (orderData || marginData || userData) {
      // Получаем subtotal из marginData (пробуем разные варианты полей)
      const subtotal = parseFloat(
        marginData?.your_margin || 
        marginData?.commission_amount || 
        marginData?.mediator_margin ||
        marginData?.margin_amount ||
        orderData?.mediator_margin ||
        0
      );
      const vatRate = 5;
      const vatAmount = (subtotal * vatRate) / 100;
      const totalAmount = subtotal + vatAmount;

      console.log('[InvoiceForm] Calculated amounts:', {
        subtotal,
        vatAmount,
        totalAmount,
      });

      setInvoiceData(prev => {
        // НЕ перезаписываем invoice_no если он уже установлен (загружен с сервера или пользователем)
        return {
          ...prev,
          // Сохраняем invoice_no как есть - не перезаписываем!
          
          // FROM (Mediator) - из данных текущего пользователя
          from_company_name: userData?.name || userData?.company_name || '',
          from_phone: userData?.phone || '',
          from_email: userData?.email || '',
        
          // TO (Client) - из данных заказа
          to_company_name: 
            orderData?.customer?.name || 
            orderData?.author?.name || 
            orderData?.customer_name || 
            '',
          to_phone: 
            orderData?.customer?.phone || 
            orderData?.author?.phone || 
            orderData?.customer_phone || 
            '',
          to_email: 
            orderData?.customer?.email || 
            orderData?.author?.email || 
            orderData?.customer_email || 
            '',
          to_address: 
            orderData?.address || 
            orderData?.location || 
            orderData?.customer?.address || 
            '',

          // Financial
          subtotal: subtotal,
          vat_rate: vatRate,
          vat_amount: vatAmount,
          total_amount: totalAmount,
        };
      });
    }
  }, [orderData, marginData, userData]);

  // Загружаем сохраненные данные из AsyncStorage при монтировании
  useEffect(() => {
    if (!dealId) return;
    
    const loadSavedData = async () => {
      try {
        const key = `invoice_draft_${dealId}`;
        const savedData = await AsyncStorage.getItem(key);
        
        if (savedData) {
          const parsed = JSON.parse(savedData);
          console.log('[InvoiceForm] Loaded saved draft:', parsed);
          
          setInvoiceData(prev => ({
            ...prev,
            ...parsed,
          }));
          
          setLastSaved(new Date());
        }
      } catch (error) {
        console.error('[InvoiceForm] Error loading saved draft:', error);
      }
    };
    
    loadSavedData();
  }, [dealId]);

  // Автосохранение при изменении данных (debounced)
  useEffect(() => {
    if (!dealId || !invoiceNumberLoaded) return;
    
    // Очищаем предыдущий таймер
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    
    // Устанавливаем новый таймер на 1 секунду
    autoSaveTimerRef.current = setTimeout(async () => {
      setAutoSaving(true);
      
      try {
        const key = `invoice_draft_${dealId}`;
        await AsyncStorage.setItem(key, JSON.stringify(invoiceData));
        setLastSaved(new Date());
        console.log('[InvoiceForm] Auto-saved draft');
      } catch (error) {
        console.error('[InvoiceForm] Error auto-saving draft:', error);
      } finally {
        setAutoSaving(false);
      }
    }, 1000);
    
    // Cleanup
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [invoiceData, dealId, invoiceNumberLoaded]);

  const updateField = (field, value) => {
    setInvoiceData(prev => {
      const updated = {...prev, [field]: value};

      // Пересчет финансовых полей
      if (field === 'subtotal' || field === 'vat_rate') {
        const subtotal = parseFloat(field === 'subtotal' ? value : updated.subtotal) || 0;
        const vatRate = parseFloat(field === 'vat_rate' ? value : updated.vat_rate) || 0;
        const vatAmount = (subtotal * vatRate) / 100;
        const totalAmount = subtotal + vatAmount;

        updated.vat_amount = vatAmount;
        updated.total_amount = totalAmount;
      }

      return updated;
    });
    
    // Сбрасываем ошибки валидации при изменении полей
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
  };

  const handleGenerate = async () => {
    // Валидация обязательных полей
    const missingFields = [];
    if (!invoiceData.from_company_name) missingFields.push(t('FROM Company Name'));
    if (!invoiceData.to_company_name) missingFields.push(t('TO Company Name'));
    
    if (missingFields.length > 0) {
      setValidationErrors(missingFields);
      notifyError(
        t('Error'), 
        `${t('Please fill in required fields')}: ${missingFields.join(', ')}`
      );
      return;
    }
    
    // Сбрасываем ошибки перед генерацией
    setValidationErrors([]);

    try {
      setLoading(true);
      
      // Преобразуем числовые поля в числа перед отправкой
      const preparedData = {
        ...invoiceData,
        subtotal: parseFloat(invoiceData.subtotal) || 0,
        vat_rate: parseFloat(invoiceData.vat_rate) || 5,
        vat_amount: parseFloat(invoiceData.vat_amount) || 0,
        total_amount: parseFloat(invoiceData.total_amount) || 0,
      };
      
      const response = await retryApiCall(() =>
        api.mediatorDeals.generateInvoiceWithData(dealId, preparedData),
      );

      if (response.success) {
        // Очищаем сохраненный драфт после успешной генерации
        try {
          const key = `invoice_draft_${dealId}`;
          await AsyncStorage.removeItem(key);
          console.log('[InvoiceForm] Draft cleared after successful generation');
        } catch (error) {
          console.error('[InvoiceForm] Error clearing draft:', error);
        }
        
        notifySuccess(t('Success'), t('Invoice generated successfully'));
        // Возвращаемся на экран шагов
        navigation.goBack();
      } else {
        const errorMessage =
          typeof response.error === 'string'
            ? response.error
            : response.error?.message || t('Failed to generate invoice');
        notifyError(t('Error'), errorMessage);
      }
    } catch (error) {
      console.error('Error generating invoice:', error);
      notifyError(t('Error'), t('Network error'));
    } finally {
      setLoading(false);
    }
  };

  const renderSection = (title, fields) => (
    <View style={localStyles.section}>
      <Text style={localStyles.sectionTitle}>{title}</Text>
      <View style={localStyles.fieldsContainer}>{fields}</View>
    </View>
  );

  return (
    <View style={localStyles.container}>
      <HeaderBack
        title={t('Generate Invoice')}
        action={() => navigation.goBack()}
        center={false}
      />
      
      {/* Auto-save indicator */}
      <View style={localStyles.autoSaveIndicator}>
        {autoSaving ? (
          <View style={localStyles.savingRow}>
            <ActivityIndicator size="small" color="#3B82F6" />
            <Text style={localStyles.savingText}>{t('Saving...')}</Text>
          </View>
        ) : lastSaved ? (
          <View style={localStyles.savingRow}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={localStyles.savedText}>{t('Saved')}</Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        style={localStyles.scrollView}
        contentContainerStyle={localStyles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Invoice Header */}
        <View style={localStyles.headerSection}>
          <PremiumInput
            label={t('Invoice NO')}
            icon="document-text-outline"
            value={invoiceData.invoice_no}
            onChange={val => updateField('invoice_no', val)}
            required
          />
          <DatePickerInput
            label={t('Invoice Date')}
            value={invoiceData.invoice_date}
            onChange={val => updateField('invoice_date', val)}
          />
        </View>

        {/* FROM Section */}
        <CollapsibleInvoiceSection
          title={t('FROM (Your Company)')}
          icon="business"
          required
          defaultExpanded={true}>
          <View style={localStyles.sectionContent}>
            <PremiumInput
              label={t('Company Name')}
              icon="business-outline"
              value={invoiceData.from_company_name}
              onChange={val => updateField('from_company_name', val)}
              required
            />
            <PremiumInput
              label={t('Phone')}
              icon="call-outline"
              value={invoiceData.from_phone}
              onChange={val => updateField('from_phone', val)}
              keyboardType="phone-pad"
            />
            <PremiumInput
              label={t('Email')}
              icon="mail-outline"
              value={invoiceData.from_email}
              onChange={val => updateField('from_email', val)}
              keyboardType="email-address"
            />
            <PremiumInput
              label={t('Address')}
              icon="location-outline"
              value={invoiceData.from_address}
              onChange={val => updateField('from_address', val)}
            />
            <PremiumInput
              label={t('License')}
              icon="document-outline"
              value={invoiceData.from_license}
              onChange={val => updateField('from_license', val)}
            />
            <PremiumInput
              label={t('TRN')}
              icon="card-outline"
              value={invoiceData.from_trn}
              onChange={val => updateField('from_trn', val)}
            />
            <PremiumInput
              label={t('P.O.')}
              icon="mail-outline"
              value={invoiceData.from_po}
              onChange={val => updateField('from_po', val)}
            />
            
            {/* Bank Details Subsection */}
            <View style={localStyles.subsectionHeader}>
              <Text style={localStyles.subsectionTitle}>
                {t('Bank Details')}
              </Text>
            </View>
            <PremiumInput
              label={t('Bank Name')}
              icon="business-outline"
              value={invoiceData.from_bank_name}
              onChange={val => updateField('from_bank_name', val)}
            />
            <PremiumInput
              label={t('Account Number')}
              icon="card-outline"
              value={invoiceData.from_bank_account}
              onChange={val => updateField('from_bank_account', val)}
            />
            <PremiumInput
              label={t('IBAN')}
              icon="card-outline"
              value={invoiceData.from_iban}
              onChange={val => updateField('from_iban', val)}
            />
            <PremiumInput
              label={t('SWIFT Code')}
              icon="code-outline"
              value={invoiceData.from_swift}
              onChange={val => updateField('from_swift', val)}
            />
          </View>
        </CollapsibleInvoiceSection>

        {/* TO Section */}
        <CollapsibleInvoiceSection
          title={t('TO (Client)')}
          icon="person"
          required
          defaultExpanded={true}>
          <View style={localStyles.sectionContent}>
            <PremiumInput
              label={t('Company Name')}
              icon="business-outline"
              value={invoiceData.to_company_name}
              onChange={val => updateField('to_company_name', val)}
              required
            />
            <PremiumInput
              label={t('Phone')}
              icon="call-outline"
              value={invoiceData.to_phone}
              onChange={val => updateField('to_phone', val)}
              keyboardType="phone-pad"
            />
            <PremiumInput
              label={t('Email')}
              icon="mail-outline"
              value={invoiceData.to_email}
              onChange={val => updateField('to_email', val)}
              keyboardType="email-address"
            />
            <PremiumInput
              label={t('Address')}
              icon="location-outline"
              value={invoiceData.to_address}
              onChange={val => updateField('to_address', val)}
            />
            <PremiumInput
              label={t('License')}
              icon="document-outline"
              value={invoiceData.to_license}
              onChange={val => updateField('to_license', val)}
            />
            <PremiumInput
              label={t('TRN')}
              icon="card-outline"
              value={invoiceData.to_trn}
              onChange={val => updateField('to_trn', val)}
            />
            <PremiumInput
              label={t('P.O.')}
              icon="mail-outline"
              value={invoiceData.to_po}
              onChange={val => updateField('to_po', val)}
            />
            
            {/* Bank Details Subsection */}
            <View style={localStyles.subsectionHeader}>
              <Text style={localStyles.subsectionTitle}>
                {t('Bank Details')}
              </Text>
            </View>
            <PremiumInput
              label={t('Bank Name')}
              icon="business-outline"
              value={invoiceData.to_bank_name}
              onChange={val => updateField('to_bank_name', val)}
            />
            <PremiumInput
              label={t('Account Number')}
              icon="card-outline"
              value={invoiceData.to_bank_account}
              onChange={val => updateField('to_bank_account', val)}
            />
            <PremiumInput
              label={t('IBAN')}
              icon="card-outline"
              value={invoiceData.to_iban}
              onChange={val => updateField('to_iban', val)}
            />
            <PremiumInput
              label={t('SWIFT Code')}
              icon="code-outline"
              value={invoiceData.to_swift}
              onChange={val => updateField('to_swift', val)}
            />
          </View>
        </CollapsibleInvoiceSection>

        {/* Financial Section */}
        <InvoiceFinancialSummary
          subtotal={parseFloat(invoiceData.subtotal) || 0}
          vatRate={parseFloat(invoiceData.vat_rate) || 0}
          vatAmount={parseFloat(invoiceData.vat_amount) || 0}
          totalAmount={parseFloat(invoiceData.total_amount) || 0}
          currency="AED"
          onSubtotalChange={val => updateField('subtotal', val)}
          onVatRateChange={val => updateField('vat_rate', val)}
          t={t}
        />

        {/* Additional Section */}
        <CollapsibleInvoiceSection
          title={t('Additional Information')}
          icon="information-circle"
          defaultExpanded={false}>
          <View style={localStyles.sectionContent}>
            <TextArea
              label={t('Notes')}
              value={invoiceData.notes}
              onChangeText={val => updateField('notes', val)}
            />
            <PremiumInput
              label={t('Authorized Signature')}
              icon="create-outline"
              value={invoiceData.authorized_signature}
              onChange={val => updateField('authorized_signature', val)}
            />
          </View>
        </CollapsibleInvoiceSection>

        {/* Validation Hint */}
        {validationErrors.length > 0 && (
          <View style={localStyles.validationHintContainer}>
            <View style={localStyles.validationHintIcon}>
              <Text style={localStyles.validationHintIconText}>⚠️</Text>
            </View>
            <View style={localStyles.validationHintContent}>
              <Text style={localStyles.validationHintTitle}>
                {t('Please complete required fields')}:
              </Text>
              {validationErrors.map((error, index) => (
                <Text key={index} style={localStyles.validationHintText}>
                  • {error}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Generate Button */}
        <View style={localStyles.buttonContainer}>
          <ActionButton
            title={t('Generate PDF')}
            icon="document"
            variant="success"
            size="large"
            onPress={handleGenerate}
            loading={loading}
            fullWidth
          />
        </View>
      </ScrollView>
    </View>
  );
}

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  headerSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  subsectionHeader: {
    marginTop: 16,
    marginBottom: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  section: {
    backgroundColor: styles.colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: styles.colors.titles,
    marginBottom: 16,
  },
  fieldsContainer: {
    gap: 12,
  },
  subsectionHeader: {
    marginTop: 12,
    marginBottom: 8,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: styles.colors.actionGray,
  },
  calculatedField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: styles.colors.highlight,
    borderRadius: 8,
  },
  calculatedLabel: {
    fontSize: 14,
    color: styles.colors.regular,
    fontWeight: '500',
  },
  calculatedValue: {
    fontSize: 16,
    fontWeight: '600',
    color: styles.colors.titles,
  },
  totalField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: styles.colors.primary + '15',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: styles.colors.primary,
  },
  totalLabel: {
    fontSize: 16,
    color: styles.colors.titles,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: styles.colors.primary,
  },
  validationHintContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF3CD',
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  validationHintIcon: {
    marginRight: 12,
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  validationHintIconText: {
    fontSize: 24,
  },
  validationHintContent: {
    flex: 1,
  },
  validationHintTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#856404',
    marginBottom: 8,
  },
  validationHintText: {
    fontSize: 14,
    color: '#856404',
    marginTop: 4,
    lineHeight: 20,
  },
  buttonContainer: {
    marginTop: 24,
  },
  autoSaveIndicator: {
    position: 'absolute',
    top: 15,
    right: 16,
    zIndex: 1000,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  savingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
  },
  savedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
});

