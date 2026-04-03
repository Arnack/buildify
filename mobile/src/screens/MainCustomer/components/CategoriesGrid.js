import React from 'react';
import {View, StyleSheet, Dimensions} from 'react-native';
import Text from '../../../components/Text';
import CategoryCard from './CategoryCard';
import ContextBanner from '../../../components/premium/ContextBanner';
import {useTranslation} from 'react-i18next';

const {width: screenWidth} = Dimensions.get('window');
const categoryWidth = (screenWidth - 32 - 24) / 3; // 32 (margins) + 24 (gaps)

const CategoriesGrid = ({onCategoryPress, onViewAllPress}) => {
  const {t} = useTranslation();

  // 12 категорий с PNG иконками (ID соответствуют ключам из API)
  const categories = [
    {
      id: 'repair_and_construction',
      icon: require('../../../images/categories/01_repair_construction_FINAL.png'),
      nameKey: 'category_repair_construction',
    },
    {
      id: 'handyman_services',
      icon: require('../../../images/categories/02_handyman_services.png'),
      nameKey: 'category_handyman',
    },
    {
      id: 'air_conditioning',
      icon: require('../../../images/categories/03_air_conditioning.png'),
      nameKey: 'category_air_conditioning',
    },
    {
      id: 'painting_and_finishing',
      icon: require('../../../images/categories/04_painting_finishing.png'),
      nameKey: 'category_painting',
    },
    {
      id: 'electrical',
      icon: require('../../../images/categories/05_electrical.png'),
      nameKey: 'category_electrical',
    },
    {
      id: 'plumbing',
      icon: require('../../../images/categories/06_plumbing.png'),
      nameKey: 'category_plumbing',
    },
    {
      id: 'cleaning',
      icon: require('../../../images/categories/07_cleaning.png'),
      nameKey: 'category_cleaning',
    },
    {
      id: 'custom_furniture',
      icon: require('../../../images/categories/08_custom_furniture.png'),
      nameKey: 'category_furniture',
    },
    {
      id: 'interior_design',
      icon: require('../../../images/categories/09_interior_design.png'),
      nameKey: 'category_interior_design',
    },
    {
      id: 'landscape_design',
      icon: require('../../../images/categories/10_landscape_design.png'),
      nameKey: 'category_landscape',
    },
    {
      id: 'roofing_and_facade',
      icon: require('../../../images/categories/11_roofing_facade.png'),
      nameKey: 'category_roofing',
    },
    {
      id: 'building_construction',
      icon: require('../../../images/categories/12_building_construction.png'),
      nameKey: 'category_building',
    },
  ];

  return (
    <View style={localStyles.container}>
      {/* Заголовок секции */}
      <Text style={localStyles.title}>{t('home_categories_title')}</Text>
      
      {/* Дисклеймер */}
      <ContextBanner 
        type="info"
        message={t('home_categories_disclaimer')}
        style={localStyles.disclaimer}
      />

      {/* Сетка категорий */}
      <View style={localStyles.grid}>
        {categories.map((category, index) => (
          <View
            key={category.id}
            style={[localStyles.gridItem, {width: categoryWidth}]}>
            <CategoryCard
              category={{...category, name: t(category.nameKey)}}
              onPress={onCategoryPress}
            />
          </View>
        ))}
      </View>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  disclaimer: {
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    marginBottom: 12,
  },
});

export default CategoriesGrid;

