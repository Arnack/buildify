import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import styles from '../../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import StandardInput from '../StandardInput';
import StandardButton from '../StandardButton';
import TextArea from '../TextArea';
import Text from '../Text';
import DatePickerInput from '../DatePickerInput';
import AttachmentsList from '../AttachmentsList';

/**
 * Компонент шага 4: Детали и финализация заказа
 * Извлечен из CreateOrder.js (строки 518-646)
 * 
 * @param {object} formData - данные формы
 * @param {function} handleInputChange - обработчик изменения полей
 * @param {function} handleDescriptionChange - обработчик изменения описания
 * @param {array} errors - массив ошибок валидации
 * @param {array} attachments - список прикрепленных файлов
 * @param {function} loadGalleryAndDocuments - функция загрузки файлов
 * @param {function} removeFile - функция удаления файла
 * @param {function} viewFile - функция просмотра файла
 */
export default function OrderDetailsStep({
  formData,
  handleInputChange,
  handleDescriptionChange,
  errors = [],
  attachments = [],
  loadGalleryAndDocuments,
  removeFile,
  viewFile,
}) {
  const {t} = useTranslation();

  return (
    <>
      {/* Заголовок шага */}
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
          {attachments.length > 0 && (
            <AttachmentsList
              attachments={attachments}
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
    </>
  );
}
