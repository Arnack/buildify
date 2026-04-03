import React from 'react';
import moment from 'moment';
import {
  ScrollView,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import styles from '../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import HeaderBack from '../headers/HeaderBack';
import TextArea from '../components/TextArea';
import StandardInput from '../components/StandardInput';
import StandardButton from '../components/StandardButton';
import Text from '../components/Text';

import DatePickerInput from '../components/DatePickerInput';
import TimePickerInput from '../components/TimePickerInput';
import AttachmentsList from '../components/AttachmentsList';
import GalleryModal from '../components/GalleryModal';
import MapView, {Marker, PROVIDER_DEFAULT} from 'react-native-maps';

import useCreateOrder from '../hooks/useCreateOrder';
import useHousingOptions from '../hooks/useHousingOptions';
import {LoadingComponent} from './Loading';

// Маппинг PNG иконок категорий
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

export default function CreateOrder({navigation, route}) {
  const {t} = useTranslation();

  // Проверка наличия Google Maps API ключа
  // Получить ключ: https://console.cloud.google.com/google/maps-apis/
  // Добавить в .env: GOOGLE_MAPS_API_KEY=your_key_here
  const GOOGLE_MAPS_API_KEY = null; // Поставить здесь реальный ключ при необходимости
  const hasMapApiKey =
    GOOGLE_MAPS_API_KEY &&
    GOOGLE_MAPS_API_KEY !== 'YOUR_GOOGLE_MAPS_API_KEY_HERE';

  const {
    categories,
    subcategories,
    loading,
    submitting,
    step,
    setStep,
    formData,
    errors,
    attachments,

    isGalleryModalVisible,
    selectedGalleryFiles,
    galleryFiles,
    closeGalleryModal,
    toggleGalleryFile,
    selectGalleryFiles,
    handleInputChange,
    handleDescriptionChange,
    stepBack,
    titleByStep,
    pickFile,
    removeFile,
    handleCreateOrder,
    viewFile,
    downloadFile,
    isImageFile,
    isDocumentFile,
    hasRequiredFileTypes,
    loadGalleryImages,
    loadDocumentsFromDevice,
    loadGalleryAndDocuments,
  } = useCreateOrder(navigation, route);

  // Загружаем опции жилья из API
  const {housingOptions, loading: optionsLoading} = useHousingOptions();

  // Отладка: проверяем, что handleCreateOrder определена
  console.log('🔍 handleCreateOrder in CreateOrder:', !!handleCreateOrder);
  console.log('🔍 Current step:', step);
  console.log('🔍 submitting state:', submitting);
  console.log('🔍 formData.category:', formData.category);

  // Проверка на null или undefined значения для безопасности
  const safeCategories = categories || [];
  const safeSubcategories = subcategories || [];
  const safeAttachments = attachments || [];

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: styles.colors.background,
        }}>
        <LoadingComponent text={t('Loading...')} />
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor: styles.colors.background,
      }}>
      <HeaderBack action={() => stepBack()} title={titleByStep(step)} />
      <ScrollView
        style={{
          width: '100%',
          height: '100%',
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          alignItems: 'center',
          rowGap: styles.paddingHorizontal,
          padding: styles.paddingHorizontal,
          paddingBottom: 120,
        }}>
        {step === 1 && (
          <View style={{gap: 8, marginBottom: 24, width: '100%'}}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '600',
                color: styles.colors.primary,
                lineHeight: 27,
              }}>
              {t('Step 1')}
            </Text>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '400',
                color: '#8A94A0',
                lineHeight: 24,
              }}>
              {t('Choose the type of work you need')}
            </Text>
          </View>
        )}

        {step === 1 && safeCategories.length > 0
          ? safeCategories.map((item, index) => (
              <TouchableOpacity
                style={{
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor:
                    formData.category && formData.category.id === item.id
                      ? styles.colors.primary
                      : '#EBEBEB',
                  padding: 16,
                  shadowColor: 'rgba(213, 213, 213, 0.25)',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 1,
                  shadowRadius: 16.9,
                  elevation: 5,
                  marginBottom: 8,
                  minHeight: 60,
                  justifyContent: 'center',
                }}
                onPress={() => {
                  handleInputChange('category', item);
                }}
                key={index}>
                <View style={{flexDirection: 'row', gap: 12, alignItems: 'center'}}>
                  <View style={{width: 36, height: 36, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 8}}>
                    <Image
                      source={getCategoryIconImage(item.name)}
                      style={{width: 42, height: 42, shadowColor: '#000', shadowOffset: {width: 0, height: 3}, shadowOpacity: 0.12, shadowRadius: 6}}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={{gap: 8, justifyContent: 'center', flex: 1}}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '500',
                        color: '#323232',
                        lineHeight: 15,
                      }}>
                      {item.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '400',
                        color: '#8A94A0',
                        lineHeight: 17,
                      }}>
                      {t('This can be a ready photo or drawing')}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          : null}

        {step === 1 && safeCategories.length === 0 ? (
          <View style={{width: '100%', alignItems: 'center', padding: 20}}>
            <Text
              style={{
                color: styles.colors.grey,
                fontSize: 16,
                textAlign: 'center',
              }}>
              {t('No categories available')}
            </Text>
          </View>
        ) : null}

        {step === 2 && (
          <View style={{gap: 8, marginBottom: 24, width: '100%'}}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '600',
                color: styles.colors.primary,
                lineHeight: 27,
              }}>
              {t('Step 2')}
            </Text>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '400',
                color: '#8A94A0',
                lineHeight: 24,
              }}>
              {t('Select specific service from the category')}
            </Text>
          </View>
        )}

        {step === 2 && safeSubcategories.length > 0 ? (
          safeSubcategories.map((item, index) => {
            const isSelected = formData.subcategory && formData.subcategory.id === item.id;
            
            return (
              <TouchableOpacity
                style={{
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: isSelected ? styles.colors.primary : '#EBEBEB',
                  padding: 16,
                  shadowColor: 'rgba(213, 213, 213, 0.25)',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 1,
                  shadowRadius: 16.9,
                  elevation: 5,
                  marginBottom: 8,
                  minHeight: 60,
                  justifyContent: 'center',
                }}
                onPress={() => {
                  handleInputChange('subcategory', item);
                }}
                key={index}>
                <View style={{gap: 8, justifyContent: 'center'}}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '500',
                      color: '#323232',
                      lineHeight: 15,
                    }}>
                    {item.name}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : step === 2 && safeSubcategories.length === 0 ? (
          <View style={{width: '100%', alignItems: 'center', padding: 20}}>
            <Text
              style={{
                color: styles.colors.grey,
                fontSize: 16,
                textAlign: 'center',
              }}>
              {t('No subcategories available for this category')}
            </Text>
            <TouchableOpacity
              style={{
                marginTop: 20,
                padding: 10,
                backgroundColor: styles.colors.primary,
                borderRadius: 8,
              }}
              onPress={() => stepBack()}>
              <Text style={{color: styles.colors.white, fontWeight: 'bold'}}>
                {t('Select another category')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* НОВЫЙ ШАГ 3: Основная информация */}
        {step === 3 && (
          <View style={{width: '100%', gap: 8, marginBottom: 24}}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '600',
                color: styles.colors.primary,
                lineHeight: 27,
              }}>
              {t('Step 3 of 4')}
            </Text>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '400',
                color: '#8A94A0',
                lineHeight: 24,
              }}>
              {t('Basic information')}
            </Text>
          </View>
        )}

        {step === 3 && (
          <View style={{width: '100%', gap: 24}}>
            {/* Название заказа */}
            <View style={{gap: 8}}>
              <StandardInput
                label={t('Order title')}
                value={formData.name}
                onChange={val => handleInputChange('name', val)}
                placeholder={t('E.g.: Installing sockets in the apartment')}
                size="md"
                width="100%"
                error={errors?.find(e => e.path === 'name')?.message || null}
              />
              <View
                    style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F0F7FF',
                  borderLeftWidth: 3,
                  borderLeftColor: styles.colors.primary,
                      borderRadius: 8,
                  padding: 12,
                  gap: 10,
                }}>
                <Ionicons
                  name="information-circle"
                  size={20}
                  color={styles.colors.primary}
                />
                    <Text
                      style={{
                    flex: 1,
                    fontSize: 13,
                    color: '#2C5AA0',
                    lineHeight: 18,
                  }}>
                  {t('Briefly describe what work needs to be done')}
                    </Text>
              </View>
            </View>

            {/* Тип жилья */}
            <View style={{gap: 12}}>
              <Text style={{fontSize: 16, fontWeight: '500', color: '#000'}}>
                {t('Housing type')}
              </Text>
              <Text style={{fontSize: 13, color: '#8A94A0', lineHeight: 18, marginTop: -4}}>
                {t('Select the type of premises where work is needed')}
                    </Text>
            <View style={{gap: 12}}>
                {[
                    {key: 'apartment', value: t('Apartment')},
                  {key: 'house', value: t('House')},
                  {key: 'commercial', value: t('Commercial')},
                ].map(item => (
                  <TouchableOpacity
                    key={item.key}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor:
                        formData.housing_type === item.key
                          ? styles.colors.primary
                          : '#EBEBEB',
                      padding: 16,
                      justifyContent: 'center',
                    }}
                    onPress={() => handleInputChange('housing_type', item.key)}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '500',
                        color: '#323232',
                      }}>
                      {item.value}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Площадь и Высота потолков (необязательные) */}
            <View style={{marginTop: 8, gap: 8}}>
              <StandardInput
                label={t('Area, m²') + ' (' + t('optional') + ')'}
                mode="numeric"
                value={formData.total_area}
                onChange={val => handleInputChange('total_area', val)}
                placeholder="450.5"
                size="md"
                width="100%"
              />
              <StandardInput
                label={t('Ceiling height, m') + ' (' + t('optional') + ')'}
                mode="numeric"
                value={formData.ceiling_height}
                onChange={val => handleInputChange('ceiling_height', val)}
                placeholder="2.5"
                size="md"
                width="100%"
              />
              {/* Дисклеймер */}
              <Text
                style={{
                  fontSize: 12,
                  color: '#6B7280',
                  lineHeight: 16,
                  marginTop: 4,
                }}>
                {t('You can skip area and ceiling height if not required for this type of work.')}
              </Text>
            </View>

            {/* Город */}
            <View style={{marginTop: 8}}>
            <StandardInput
              label={t('City')}
              value={formData.city}
              onChange={val => handleInputChange('city', val)}
                placeholder="Dubai"
              size="md"
              width="100%"
              error={errors?.find(e => e.path === 'city')?.message || null}
            />
            </View>

            {/* Адрес */}
            <StandardInput
              label={t('Address')}
              value={formData.address}
              onChange={val => handleInputChange('address', val)}
              placeholder="Sheikh Zayed Road, 123"
              size="md"
              width="100%"
              error={errors?.find(e => e.path === 'address')?.message || null}
            />

            {/* Карта */}
            <View style={{height: 300, borderRadius: 8, overflow: 'hidden', marginTop: 12}}>
              {hasMapApiKey ? (
                <MapView
                  provider={PROVIDER_DEFAULT}
                  style={{flex: 1}}
                  initialRegion={{
                    latitude: formData.latitude,
                    longitude: formData.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  onPress={event => {
                    const {latitude, longitude} = event.nativeEvent.coordinate;
                    handleInputChange('latitude', latitude);
                    handleInputChange('longitude', longitude);
                  }}>
                  <Marker
                    coordinate={{
                      latitude: formData.latitude,
                      longitude: formData.longitude,
                    }}
                    draggable
                    onDragEnd={event => {
                      const {latitude, longitude} =
                        event.nativeEvent.coordinate;
                      handleInputChange('latitude', latitude);
                      handleInputChange('longitude', longitude);
                    }}
                  />
                </MapView>
              ) : (
                <View
                  style={{
                    flex: 1,
                    backgroundColor: '#F5F5F5',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#E0E0E0',
                  }}>
                    <Text style={{fontSize: 14, color: '#8A94A0', textAlign: 'center', paddingHorizontal: 20}}>
                      {t('Map preview')}{'\n'}
                      {formData.city && formData.address ? `${formData.city}, ${formData.address}` : ''}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* НОВЫЙ ШАГ 4: Детали и финализация */}
        {step === 4 && (
          <View style={{width: '100%', gap: 8, marginBottom: 24}}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: styles.colors.primary,
                  lineHeight: 27,
                }}>
              {t('Step 4 of 4')}
              </Text>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '400',
                  color: '#8A94A0',
                  lineHeight: 24,
                }}>
              {t('Details and budget')}
              </Text>
            </View>
        )}

        {step === 4 && (
          <View style={{width: '100%', gap: 24}}>
            {/* Дата начала */}
            <View style={{gap: 8}}>
                <DatePickerInput
                label={t('Date')}
                  value={formData.work_date}
                  onChange={val => handleInputChange('work_date', val)}
                placeholder={t('Select date')}
                  size="md"
                  width="100%"
                error={errors?.find(e => e.path === 'work_date')?.message || null}
              />
              <Text style={{fontSize: 13, color: '#8A94A0', lineHeight: 18, marginTop: -4}}>
                {t('Select the date when the work needs to start')}
              </Text>
            </View>

            {/* Описание */}
            <View style={{gap: 8}}>
              <TextArea
                label={t('Order description')}
                value={formData.description}
                onChange={handleDescriptionChange}
                placeholder={t('Describe the details of the work')}
                multiline
                numberOfLines={5}
                      size="md"
                      width="100%"
              />
                </View>

            {/* Файлы */}
            <View style={{gap: 12, marginTop: 12}}>
              <View style={{gap: 4}}>
                <Text style={{fontSize: 16, fontWeight: '500', color: '#000'}}>
                  {t('Files')}
                </Text>
                <Text style={{fontSize: 13, color: '#8A94A0', lineHeight: 18}}>
                  {t('To clarify the details of your order, you can attach a photo or document')}
              </Text>
              </View>
              <StandardButton
                title={t('Attach files')}
                action={loadGalleryAndDocuments}
                variant="secondary"
                size="md"
              />
              
              {/* Список файлов */}
              {safeAttachments.length > 0 && (
                <AttachmentsList
                  attachments={safeAttachments}
                  onRemove={removeFile}
                  onView={viewFile}
                />
              )}
            </View>

            {/* Бюджет */}
            <View style={{gap: 8}}>
            <StandardInput
                label={t('Budget')}
              mode="numeric"
              value={formData.maximum_price}
              onChange={val => handleInputChange('maximum_price', val)}
                placeholder="5000"
                suffix="AED"
              size="md"
              width="100%"
              error={
                errors?.find(e => e.path === 'maximum_price')?.message || null
              }
            />
            <View
              style={{
                flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FFF7ED',
                  borderLeftWidth: 3,
                  borderLeftColor: '#FF9500',
                  borderRadius: 8,
                  padding: 12,
                  gap: 10,
              }}>
              <Ionicons
                  name="alert-circle"
                  size={20}
                color="#FF9500"
              />
              <Text
                style={{
                  flex: 1,
                    fontSize: 13,
                    color: '#8B5A00',
                    lineHeight: 18,
                  }}>
                  {t(
                    'The final cost of work may differ from the specified budget after discussion with the contractor',
                  )}
              </Text>
            </View>
            </View>
          </View>
        )}

        {/* Старые шаги 6 и 7 удалены - заменены на новый шаг 4 */}
      </ScrollView>

      {/* Кнопки навигации (упрощенная версия - 4 шага) */}
      {(step === 1 && formData.category) ||
      (step === 2 && formData.subcategory) ||
      step === 3 ? (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: styles.colors.background,
            padding: styles.paddingHorizontal,
            paddingBottom: 40,
          }}>
          <StandardButton
            title={t('Next')}
            action={() => {
              if (step === 1) {
                setStep(2);
              } else if (step === 2) {
                setStep(3);
              } else if (step === 3) {
                // Валидация обязательных полей шага 3
                if (!formData.name?.trim()) {
                  Alert.alert(t('Error'), t('Order title is required'));
                  return;
                }
                if (!formData.housing_type) {
                  Alert.alert(t('Error'), t('Housing type is required'));
                  return;
                }
                // total_area и ceiling_height теперь необязательные
                if (!formData.city?.trim()) {
                  Alert.alert(t('Error'), t('City is required'));
                  return;
                }
                if (!formData.address?.trim()) {
                  Alert.alert(t('Error'), t('Address is required'));
                  return;
                }
                setStep(4);
              }
            }}
          />
        </View>
      ) : null}

      {/* Кнопка "Создать заказ" на последнем шаге */}
      {step === 4 && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: styles.colors.background,
            padding: styles.paddingHorizontal,
            paddingBottom: 40,
          }}>
          <StandardButton
            title={submitting ? t('Creating...') : t('Create Order')}
            action={handleCreateOrder}
            disabled={submitting}
          />
        </View>
      )}

      {/* Модальный экран галереи */}
      <GalleryModal
        visible={isGalleryModalVisible}
        onClose={closeGalleryModal}
        onSelect={selectGalleryFiles}
        selectedFiles={selectedGalleryFiles}
        onFileToggle={toggleGalleryFile}
        attachments={galleryFiles}
        onAddFile={loadGalleryAndDocuments}
        hasRequiredFileTypes={hasRequiredFileTypes}
      />
    </View>
  );
}
