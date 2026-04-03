import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {getWorkDirectionName, getWorkTypeName} from '../../utils/workTranslations';
import OrderFieldDisplay from './OrderFieldDisplay';

/**
 * Компонент отображения категорий работ (простой стиль)
 * В стиле StandardInput для read-only просмотра
 * 
 * @param {string} workDirection - ID направления работ
 * @param {string} workDirectionLabel - название направления работ
 * @param {string} workType - ID типа работ
 * @param {string} workTypeLabel - название типа работ
 */
export default function OrderCategoriesSimple({
  workDirection,
  workDirectionLabel,
  workType,
  workTypeLabel,
}) {
  const {t} = useTranslation();

  return (
    <>
      {workDirection && (
        <OrderFieldDisplay
          label={t('Category')}
          value={
            workDirectionLabel ||
            getWorkDirectionName(workDirection) ||
            workDirection
          }
          icon="🔨"
        />
      )}

      {workType && (
        <OrderFieldDisplay
          label={t('Subcategory')}
          value={workTypeLabel || getWorkTypeName(workType) || workType}
          icon="🔧"
        />
      )}
    </>
  );
}


