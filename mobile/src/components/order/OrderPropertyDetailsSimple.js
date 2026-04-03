import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import OrderFieldDisplay from './OrderFieldDisplay';

/**
 * Компонент отображения деталей помещения (простой стиль)
 * В стиле StandardInput для read-only просмотра
 * 
 * @param {string} housingType - тип жилья
 * @param {string} housingTypeLabel - название типа жилья
 * @param {string} totalArea - площадь
 * @param {string} ceilingHeight - высота потолков
 */
export default function OrderPropertyDetailsSimple({
  housingType,
  housingTypeLabel,
  totalArea,
  ceilingHeight,
}) {
  const {t} = useTranslation();

  // Проверяем наличие хотя бы одного поля
  if (!housingType && !totalArea && !ceilingHeight) return null;

  return (
    <>
      {housingType && (
        <OrderFieldDisplay
          label={t('Housing type')}
          value={housingTypeLabel || housingType}
          icon="🏠"
        />
      )}

      <View style={{flexDirection: 'row', gap: 12}}>
        {totalArea && (
          <View style={{flex: 1}}>
            <OrderFieldDisplay
              label={t('Area, m²')}
              value={totalArea}
              icon="📐"
            />
          </View>
        )}

        {ceilingHeight && (
          <View style={{flex: 1}}>
            <OrderFieldDisplay
              label={t('Ceiling height, m')}
              value={ceilingHeight}
              icon="📏"
            />
          </View>
        )}
      </View>
    </>
  );
}


