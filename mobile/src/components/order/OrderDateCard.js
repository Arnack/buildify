import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import styles from '../../styles';
import Text from '../Text';

/**
 * Компонент отображения даты начала работ
 * Извлечен из Order.js (строки 626-640)
 * 
 * @param {string} workDate - дата начала работ
 * @param {function} formatDate - функция форматирования даты
 */
export default function OrderDateCard({workDate, formatDate}) {
  const {t} = useTranslation();

  if (!workDate) return null;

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
    fieldValue: {
      fontSize: 15,
      fontWeight: '600',
      color: '#111827',
    },
  };

  return (
    <View style={{gap: 16}}>
      <Text style={detailsStyles.sectionTitle}>{t('Start date')}</Text>

      <View style={detailsStyles.dataCard}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <Ionicons name="calendar" size={20} color={styles.colors.primary} />
          <Text style={detailsStyles.fieldValue}>
            {formatDate ? formatDate(workDate) : workDate}
          </Text>
        </View>
      </View>
    </View>
  );
}


