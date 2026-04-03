import React from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../Text';

/**
 * Компонент отображения деталей помещения
 * Извлечен из Order.js (строки 571-624)
 * 
 * @param {string} housingType - тип жилья
 * @param {string} housingTypeLabel - название типа жилья
 * @param {string} totalArea - площадь
 * @param {string} ceilingHeight - высота потолков
 */
export default function OrderPropertyDetails({
  housingType,
  housingTypeLabel,
  totalArea,
  ceilingHeight,
}) {
  const {t} = useTranslation();

  // Проверяем наличие хотя бы одного поля
  if (!housingType && !totalArea && !ceilingHeight) return null;

  return (
    <View>
      <Text
        style={{
          fontSize: 17,
          fontWeight: '700',
          color: '#111827',
          marginBottom: 12,
        }}>
        {t('Property details')}
      </Text>

      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#E5E7EB',
          overflow: 'hidden',
        }}>
        {/* Тип жилья */}
        {housingType && (
          <View style={{paddingHorizontal: 16, paddingVertical: 14}}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
              <Text style={{fontSize: 13, color: '#6B7280'}}>
                {t('Housing type')}
              </Text>
              <Text style={{fontSize: 15, color: '#111827', fontWeight: '500'}}>
                {housingTypeLabel || housingType}
              </Text>
            </View>
          </View>
        )}

        {/* Площадь */}
        {totalArea && (
          <>
            {housingType && (
              <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
            )}
            <View style={{paddingHorizontal: 16, paddingVertical: 14}}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                <Text style={{fontSize: 13, color: '#6B7280'}}>
                  {t('Area, m²')}
                </Text>
                <Text
                  style={{fontSize: 15, color: '#111827', fontWeight: '500'}}>
                  {totalArea}
                </Text>
              </View>
            </View>
          </>
        )}

        {/* Высота потолка */}
        {ceilingHeight && (
          <>
            {(housingType || totalArea) && (
              <View style={{height: 1, backgroundColor: '#E5E7EB'}} />
            )}
            <View style={{paddingHorizontal: 16, paddingVertical: 14}}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                <Text style={{fontSize: 13, color: '#6B7280'}}>
                  {t('Ceiling height, m')}
                </Text>
                <Text
                  style={{fontSize: 15, color: '#111827', fontWeight: '500'}}>
                  {ceilingHeight}
                </Text>
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}


