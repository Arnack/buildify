import React from 'react';
import {View, TouchableOpacity, Alert} from 'react-native';
import styles from '../../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import StandardInput from '../StandardInput';
import Text from '../Text';
import MapView, {Marker, PROVIDER_DEFAULT} from 'react-native-maps';

/**
 * Компонент шага 3: Основная информация о заказе
 * Извлечен из CreateOrder.js (строки 313-516)
 * 
 * @param {object} formData - данные формы
 * @param {function} handleInputChange - обработчик изменения полей
 * @param {array} errors - массив ошибок валидации
 * @param {boolean} hasMapApiKey - наличие API ключа для карты
 */
export default function OrderBasicInfoStep({
  formData,
  handleInputChange,
  errors = [],
  hasMapApiKey = false,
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

        {/* Площадь и высота потолков (необязательные) */}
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
                  const {latitude, longitude} = event.nativeEvent.coordinate;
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
    </>
  );
}
