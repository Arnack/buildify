import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import styles from '../../styles';
import Text from '../Text';
import {getWorkDirectionName, getWorkTypeName} from '../../utils/workTranslations';

/**
 * Компонент отображения категорий работ
 * Извлечен из Order.js (строки 507-548)
 * 
 * @param {string} workDirection - ID направления работ
 * @param {string} workDirectionLabel - название направления работ
 * @param {string} workDirectionIcon - иконка направления работ
 * @param {string} workType - ID типа работ
 * @param {string} workTypeLabel - название типа работ
 */
export default function OrderCategoriesCard({
  workDirection,
  workDirectionLabel,
  workDirectionIcon,
  workType,
  workTypeLabel,
}) {
  const {t} = useTranslation();

  return (
    <View>
      <Text
        style={{
          fontSize: 17,
          fontWeight: '700',
          color: '#111827',
          marginBottom: 12,
        }}>
        {t('Categories')}
      </Text>

      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#E5E7EB',
          overflow: 'hidden',
        }}>
        {/* Категория */}
        <View style={{paddingHorizontal: 16, paddingVertical: 14}}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginBottom: 4,
            }}>
            <Ionicons
              name={workDirectionIcon || 'construct-outline'}
              size={14}
              color={styles.colors.primary}
            />
            <Text style={{fontSize: 13, color: '#6B7280'}}>{t('Category')}</Text>
          </View>
          <Text style={{fontSize: 15, color: '#111827', fontWeight: '500'}}>
            {workDirectionLabel ||
              getWorkDirectionName(workDirection) ||
              workDirection}
          </Text>
        </View>

        {/* Подкатегория */}
        {workType && (
          <>
            <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
            <View style={{paddingHorizontal: 16, paddingVertical: 14}}>
              <Text style={{fontSize: 13, color: '#6B7280', marginBottom: 4}}>
                {t('Subcategory')}
              </Text>
              <Text style={{fontSize: 15, color: '#111827', fontWeight: '500'}}>
                {workTypeLabel || getWorkTypeName(workType) || workType}
              </Text>
            </View>
          </>
        )}
      </View>
    </View>
  );
}


