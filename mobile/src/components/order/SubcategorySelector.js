import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import styles from '../../styles';
import {useTranslation} from 'react-i18next';
import Text from '../Text';

/**
 * Компонент выбора подкатегории (шаг 2)
 * Извлечен из CreateOrder.js (строки 226-311)
 * 
 * @param {array} subcategories - список подкатегорий
 * @param {object} selectedSubcategory - выбранная подкатегория
 * @param {function} onSelectSubcategory - обработчик выбора подкатегории
 * @param {function} onBack - обработчик возврата к выбору категории
 */
export default function SubcategorySelector({
  subcategories = [],
  selectedSubcategory,
  onSelectSubcategory,
  onBack,
}) {
  const {t} = useTranslation();

  return (
    <>
      {/* Заголовок шага */}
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

      {/* Список подкатегорий */}
      {subcategories.length > 0 ? (
        subcategories.map((item, index) => (
          <TouchableOpacity
            style={{
              width: '100%',
              backgroundColor: '#FFFFFF',
              borderRadius: 8,
              borderWidth: 1,
              borderColor:
                selectedSubcategory && selectedSubcategory.id === item.id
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
            onPress={() => onSelectSubcategory(item)}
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
        ))
      ) : (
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
            onPress={onBack}>
            <Text style={{color: styles.colors.white, fontWeight: 'bold'}}>
              {t('Select another category')}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );
}


