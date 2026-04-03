import React, {useState, useEffect} from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {notifyError} from '../services/notify';
import styles from '../styles';
import {useTranslation} from 'react-i18next';
import config from '../config';
import HeaderBack from '../headers/HeaderBack';
import StandardInput from '../components/StandardInput';
import TextArea from '../components/TextArea';
import StandardButton from '../components/StandardButton';
import AttachmentsList from '../components/AttachmentsList';
import Text from '../components/Text';
import usePortfolio from '../hooks/usePortfolio';
import DocumentPicker from 'react-native-document-picker';
import {LoadingComponent} from './Loading';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Новые компоненты подсказок
import {
  FieldTooltip,
  InlineHint,
  OnboardingOverlay,
  QualityChecklist,
} from '../components/portfolio';

export default function CreatePortfolio({navigation, route}) {
  const {t} = useTranslation();
  const {executorId, portfolio, isEdit} = route?.params || {};
  const {createPortfolio, uploadFile, uploading, updatePortfolio} = usePortfolio(executorId);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    files: [],
  });
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Состояние для подсказок и онбординга
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [showNameTooltip, setShowNameTooltip] = useState(false);
  const [showDescTooltip, setShowDescTooltip] = useState(false);
  const [showPhotoTooltip, setShowPhotoTooltip] = useState(false);
  const [showQualityChecklist, setShowQualityChecklist] = useState(false);

  // Предзаполнение формы при редактировании
  useEffect(() => {
    if (isEdit && portfolio) {
      setFormData({
        name: portfolio.name || '',
        description: portfolio.description || '',
        files: portfolio.files?.map(f => f.id) || [],
      });
      
      // Преобразуем files в attachments для отображения
      if (portfolio.files && portfolio.files.length > 0) {
        console.log('📂 [CreatePortfolio] Loading existing files:', portfolio.files);
        
        const existingAttachments = portfolio.files.map(file => ({
          id: file.id,
          name: file.name || 'File',
          size: file.size,
          type: 'image/jpeg', // можно определить из расширения
          path: file.path, // Используем path, к нему AttachmentRenderer добавит /storage/
          url: file.url, // Полный URL если есть
        }));
        
        console.log('📎 [CreatePortfolio] Existing attachments created:', existingAttachments);
        setAttachments(existingAttachments);
      }
    }
  }, [isEdit, portfolio]);

  // Проверка первого создания портфолио (только для новых)
  useEffect(() => {
    if (!isEdit) {
      checkIfFirstPortfolio();
    }
  }, [isEdit]);

  const checkIfFirstPortfolio = async () => {
    try {
      const onboardingCompleted = await AsyncStorage.getItem('portfolio_onboarding_completed');
      if (!onboardingCompleted) {
        setShowOnboarding(true);
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
    }
  };

  const handleOnboardingNext = () => {
    if (onboardingStep < 4) {
      setOnboardingStep(onboardingStep + 1);
    } else {
      // На последнем шаге просто закрываем онбординг
      // Пользователь продолжит заполнять форму
      finishOnboarding();
    }
  };

  const handleOnboardingSkip = async () => {
    await AsyncStorage.setItem('portfolio_onboarding_completed', 'true');
    setShowOnboarding(false);
  };

  const finishOnboarding = async () => {
    await AsyncStorage.setItem('portfolio_onboarding_completed', 'true');
    setShowOnboarding(false);
    // Пользователь продолжит заполнять форму портфолио
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({...prev, [field]: value}));
    // Clear error when field changes
    if (errors[field]) {
      setErrors(prev => ({...prev, [field]: null}));
    }
  };

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.images, DocumentPicker.types.pdf],
      });

      const fileData = {
        uri: res.uri,
        name: res.name,
        type: res.type,
        size: res.size,
      };

      const uploadResult = await uploadFile(fileData);
      
      console.log('📤 Upload result:', uploadResult);

      if (uploadResult && (uploadResult.file_id || uploadResult.file?.id)) {
        const fileId = uploadResult.file_id || uploadResult.file?.id;
        const fileInfo = uploadResult.file || {};

        const newAttachment = {
          id: fileId,
          name: fileInfo.name || res.name,
          size: fileInfo.size || res.size,
          type: res.type,
          path: fileInfo.path, // AttachmentRenderer автоматически добавит /storage/
          uri: res.uri, // Локальный URI для fallback
        };
        
        console.log('📎 New attachment created:', newAttachment);

        setAttachments(prev => {
          const updated = [...prev, newAttachment];
          return updated;
        });
        setFormData(prev => ({
          ...prev,
          files: [...prev.files, fileId],
        }));
      }
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        // User cancelled selection
      } else {
        console.error('Error picking file:', err);
        notifyError(t('Error'), t('Failed to select file'));
      }
    }
  };

  const removeFile = fileId => {
    setAttachments(prev => prev.filter(att => att.id !== fileId));
    setFormData(prev => ({
      ...prev,
      files: prev.files.filter(id => id !== fileId),
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Validate name
    if (!formData.name.trim()) {
      newErrors.name = t('Name is required');
    } else if (formData.name.length > 255) {
      newErrors.name = t('Name must not exceed 255 characters');
    }

    // Validate description
    if (!formData.description.trim()) {
      newErrors.description = t('Description is required');
    } else if (formData.description.length > 2000) {
      newErrors.description = t('Description must not exceed 2000 characters');
    }

    // Validate files (минимум 1 фото)
    if (formData.files.length === 0) {
      newErrors.files = t('At least one file is required');
    } else if (formData.files.length > 20) {
      newErrors.files = t('Maximum 20 files');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    // Показываем чеклист качества
    setShowQualityChecklist(true);
  };

  const handleConfirmPublish = async () => {
    if (!validateForm()) {
      setShowQualityChecklist(false);
      return;
    }

    try {
      setSubmitting(true);
      setShowQualityChecklist(false);

      const portfolioData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        type: 'media',
        files: formData.files,
      };

      if (isEdit && portfolio) {
        // Редактирование существующего портфолио
        await updatePortfolio(portfolio.id, portfolioData);
      } else {
        // Создание нового портфолио
        await createPortfolio(portfolioData);
      }

      // Go back to portfolio screen
      navigation.goBack();
    } catch (error) {
      console.error('Error saving portfolio:', error);
      notifyError(t('Error'), error.message || t('Failed to save portfolio'));
    } finally {
      setSubmitting(false);
    }
  };

  const goBack = () => {
    navigation.goBack();
  };

  return (
    <View style={createPortfolioStyles.container}>
      <HeaderBack 
        title={isEdit ? t('Edit portfolio') : t('Add to portfolio')} 
        action={goBack} 
        center={true} 
      />

      {/* Онбординг (только при первом создании) */}
      {showOnboarding && (
        <OnboardingOverlay
          visible={showOnboarding}
          step={onboardingStep}
          totalSteps={4}
          onNext={handleOnboardingNext}
          onSkip={handleOnboardingSkip}
        />
      )}

      <ScrollView
        style={createPortfolioStyles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={createPortfolioStyles.scrollContent}>
        
        {/* Дисклеймер */}
        <View style={createPortfolioStyles.disclaimer}>
          <Text style={createPortfolioStyles.disclaimerIcon}>⚠️</Text>
          <Text style={createPortfolioStyles.disclaimerText}>
            {t('It is prohibited to indicate your contact details and links in the description and photos. This may result in account blocking.')}
          </Text>
        </View>

        {/* Файлы (фото) */}
        <View style={createPortfolioStyles.section}>
          <View style={createPortfolioStyles.labelRow}>
            <Text style={createPortfolioStyles.sectionTitle}>
              {t('Project photos')}
            </Text>
          </View>

          <AttachmentsList
            attachments={attachments}
            showAddButton={true}
            onAddPress={pickFile}
            onRemove={removeFile}
            addButtonText={t('Add file')}
          />
          
          <InlineHint
            icon="📸"
            text={t('Upload 5-10 quality photos for best impression')}
            type="info"
            onPress={() => setShowPhotoTooltip(true)}
          />

          {errors.files && (
            <Text style={createPortfolioStyles.errorText}>{errors.files}</Text>
          )}
        </View>

        {/* Название проекта */}
        <View style={createPortfolioStyles.section}>
          <View style={createPortfolioStyles.labelRow}>
            <Text style={createPortfolioStyles.sectionTitle}>
              {t('Project name')}
            </Text>
          </View>

          <StandardInput
            placeholder={t('Apartment renovation 60m² in Solnechny')}
            value={formData.name}
            onChange={value => handleInputChange('name', value)}
            error={errors.name}
            maxLength={255}
          />

          <InlineHint
            icon="💡"
            text={t('Formula: Work type + Object + Details')}
            type="info"
            onPress={() => setShowNameTooltip(true)}
          />
        </View>

        {/* Описание */}
        <View style={createPortfolioStyles.section}>
          <View style={createPortfolioStyles.labelRow}>
            <Text style={createPortfolioStyles.sectionTitle}>
              {t('Project description')}
            </Text>
          </View>

          <TextArea
            placeholder={t('Tell about the project: task, process, result')}
            value={formData.description}
            onChange={value => handleInputChange('description', value)}
            error={errors.description}
            maxLength={2000}
          />

          <InlineHint
            icon="✍️"
            text={t('Tell about task, process and result')}
            type="info"
            onPress={() => setShowDescTooltip(true)}
          />
        </View>

        {/* Create button */}
        <StandardButton
          title={submitting ? t('Publishing...') : t('Publish')}
          action={handleSubmit}
          disabled={submitting || uploading}
          style={createPortfolioStyles.submitButton}
        />

        {submitting && (
          <View style={createPortfolioStyles.loadingOverlay}>
            <LoadingComponent text={t('Saving...')} />
          </View>
        )}
      </ScrollView>

      {/* Модальные окна подсказок */}
      <FieldTooltip
        visible={showPhotoTooltip}
        title={t('How to choose good photos')}
        description={t('Upload 5-10 quality photos with good lighting. First photo - the most impressive. Show before/after process.')}
        example={t('Good order: result photo, general view, details, work process')}
        onDismiss={() => setShowPhotoTooltip(false)}
      />

      <FieldTooltip
        visible={showNameTooltip}
        title={t('How to write a good title')}
        description={t('Use formula: [Work type] + [Object] + [Details]')}
        example={t('"Bathroom renovation 8m² with tile"')}
        badExample={t('"Renovation"')}
        onDismiss={() => setShowNameTooltip(false)}
      />

      <FieldTooltip
        visible={showDescTooltip}
        title={t('How to write a good description')}
        description={t('Structure: Task → Process → Result. Specify timing and budget if appropriate.')}
        example={t('"Client wanted modern kitchen. We did full renovation, installed furniture. Duration 14 days, budget 45,000 AED."')}
        onDismiss={() => setShowDescTooltip(false)}
      />

      {/* Чеклист качества перед публикацией */}
      <QualityChecklist
        visible={showQualityChecklist}
        portfolio={{
          name: formData.name,
          description: formData.description,
          photos: attachments,
        }}
        onPublish={handleConfirmPublish}
        onContinueEditing={() => setShowQualityChecklist(false)}
      />
    </View>
  );
}

const createPortfolioStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 100,
    gap: 20,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  disclaimerIcon: {
    fontSize: 16,
    lineHeight: 16,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    color: '#92400E',
    fontWeight: '500',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: styles.fonSize.smd,
    fontWeight: '600',
    color: styles.colors.titles,
  },
  section: {
    marginBottom: 24,
  },
  filesSection: {},
  charCount: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.actionGray,
    marginTop: 4,
    textAlign: 'right',
  },
  errorText: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.red,
    marginTop: 4,
  },
  submitButton: {},
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
});
