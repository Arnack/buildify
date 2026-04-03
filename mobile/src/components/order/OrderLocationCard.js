import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import styles from '../../styles';
import Text from '../Text';

/**
 * Компонент отображения местоположения заказа
 * Извлечен из Order.js (строки 642-680)
 * 
 * @param {string} city - город
 * @param {string} address - адрес
 * @param {number} latitude - широта (для карты)
 * @param {number} longitude - долгота (для карты)
 */
export default function OrderLocationCard({
  city,
  address,
  latitude,
  longitude,
}) {
  const {t} = useTranslation();

  if (!city && !address) return null;

  const detailsStyles = {
    sectionTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: '#1F2937',
      marginBottom: 8,
    },
    dataCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    fieldLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: '#6B7280',
      marginBottom: 6,
    },
    fieldValue: {
      fontSize: 15,
      fontWeight: '600',
      color: '#111827',
    },
  };

  return (
    <View style={{gap: 16}}>
      <Text style={detailsStyles.sectionTitle}>{t('Location')}</Text>

      <View style={detailsStyles.dataCard}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <Ionicons name="location" size={20} color={styles.colors.primary} />
          <View style={{flex: 1}}>
            {city && <Text style={detailsStyles.fieldLabel}>{city}</Text>}
            {address && <Text style={detailsStyles.fieldValue}>{address}</Text>}
          </View>
        </View>
      </View>

      {/* Карта - заглушка */}
      {latitude && longitude && (
        <View
          style={{
            height: 200,
            borderRadius: 12,
            backgroundColor: '#F0F0F0',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <Ionicons name="location" size={40} color={styles.colors.primary} />
          <Text style={{color: '#6B7280', fontSize: 14, marginTop: 8}}>
            {t('Location on map')}
          </Text>
          <Text style={{color: '#9CA3AF', fontSize: 12, marginTop: 4}}>
            {latitude}, {longitude}
          </Text>
        </View>
      )}
    </View>
  );
}


