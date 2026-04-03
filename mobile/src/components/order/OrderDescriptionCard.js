import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../Text';

/**
 * Компонент отображения описания заказа
 * Извлечен из Order.js (строки 682-698)
 * 
 * @param {string} description - описание заказа
 */
export default function OrderDescriptionCard({description}) {
  const {t} = useTranslation();

  if (!description) return null;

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
  };

  return (
    <View style={{gap: 16}}>
      <Text style={detailsStyles.sectionTitle}>{t('Description')}</Text>

      <View style={detailsStyles.dataCard}>
        <Text
          style={{
            fontSize: 15,
            fontWeight: '400',
            color: '#374151',
            lineHeight: 22,
          }}>
          {description}
        </Text>
      </View>
    </View>
  );
}


