import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import styles from '../../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Компонент выбора категории (шаг 1)
 * Извлечен из CreateOrder.js (строки 131-224)
 * 
 * @param {array} categories - список категорий
 * @param {object} selectedCategory - выбранная категория
 * @param {function} onSelectCategory - обработчик выбора категории
 */
export default function CategorySelector({
  categories = [],
  selectedCategory,
  onSelectCategory,
}) {
  const {t} = useTranslation();

  const getWorkDirectionIcon = (iconName) => {
    return iconName || 'briefcase-outline';
  };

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
          {t('Step 1')}
        </Text>
        <Text
          style={{
            fontSize: 16,
            fontWeight: '400',
            color: '#8A94A0',
            lineHeight: 24,
          }}>
          {t('Choose the type of work you need')}
        </Text>
      </View>

      {/* Список категорий */}
      {categories.length > 0 ? (
        categories.map((item, index) => (
          <TouchableOpacity
            style={{
              width: '100%',
              backgroundColor: '#FFFFFF',
              borderRadius: 8,
              borderWidth: 1,
              borderColor:
                selectedCategory && selectedCategory.id === item.id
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
            onPress={() => onSelectCategory(item)}
            key={index}>
            <View style={{flexDirection: 'row', gap: 12, alignItems: 'center'}}>
              {item.icon && (
                <Ionicons
                  name={getWorkDirectionIcon(item.icon)}
                  size={24}
                  color="#323232"
                />
              )}
              <View style={{gap: 8, justifyContent: 'center', flex: 1}}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '500',
                    color: '#323232',
                    lineHeight: 15,
                  }}>
                  {item.name}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '400',
                    color: '#8A94A0',
                    lineHeight: 17,
                  }}>
                  {t('This can be a ready photo or drawing')}
                </Text>
              </View>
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
            {t('No categories available')}
          </Text>
        </View>
      )}
    </>
  );
}


