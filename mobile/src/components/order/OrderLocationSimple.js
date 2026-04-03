import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import styles from '../../styles';
import Text from '../Text';
import OrderFieldDisplay from './OrderFieldDisplay';

/**
 * Компонент отображения местоположения (простой стиль)
 * В стиле StandardInput для read-only просмотра
 * 
 * @param {string} city - город
 * @param {string} address - адрес
 * @param {number} latitude - широта
 * @param {number} longitude - долгота
 */
export default function OrderLocationSimple({
  city,
  address,
  latitude,
  longitude,
}) {
  const {t} = useTranslation();

  if (!city && !address) return null;

  return (
    <>
      {city && (
        <OrderFieldDisplay label={t('City')} value={city} icon="📍" />
      )}

      {address && (
        <OrderFieldDisplay label={t('Address')} value={address} />
      )}

      {/* Карта - заглушка */}
      {latitude && longitude && (
        <View
          style={{
            height: 200,
            borderRadius: 8,
            backgroundColor: '#F0F0F0',
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#EBEBEB',
          }}>
          <Ionicons name="location" size={40} color={styles.colors.primary} />
          <Text style={{color: '#6B7280', fontSize: 14, marginTop: 8}}>
            {t('Location on map')}
          </Text>
          <Text style={{color: '#9CA3AF', fontSize: 12, marginTop: 4}}>
            {typeof latitude === 'number' ? latitude.toFixed(6) : latitude},{' '}
            {typeof longitude === 'number' ? longitude.toFixed(6) : longitude}
          </Text>
        </View>
      )}
    </>
  );
}

