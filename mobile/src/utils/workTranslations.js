import {i18n} from '../lang/i18n';

/**
 * Get localized work direction name
 * @param {string} directionKey - The direction key (e.g., 'repair_and_construction')
 * @returns {string} Localized direction name
 */
export const getWorkDirectionName = (directionKey) => {
  if (!directionKey) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return directionKey;
  
  const translated = t(`work_directions.${directionKey}`);
  
  // If translation exists and is different from the key, return it
  if (translated && translated !== `work_directions.${directionKey}`) {
    return translated;
  }
  
  // Fallback to the key itself
  return directionKey;
};

/**
 * Get localized work type name
 * @param {string} typeKey - The type key (e.g., 'turnkey_renovation')
 * @returns {string} Localized type name
 */
export const getWorkTypeName = (typeKey) => {
  if (!typeKey) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return typeKey;
  
  const translated = t(`work_types.${typeKey}`);
  
  // If translation exists and is different from the key, return it
  if (translated && translated !== `work_types.${typeKey}`) {
    return translated;
  }
  
  // Fallback to the key itself
  return typeKey;
};

/**
 * Get localized housing type name
 * @param {string} housingType - The housing type key
 * @returns {string} Localized housing type name
 */
export const getHousingTypeName = (housingType) => {
  if (!housingType) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return housingType;
  
  const translated = t(`housing_types.${housingType}`);
  
  if (translated && translated !== `housing_types.${housingType}`) {
    return translated;
  }
  
  return housingType;
};

/**
 * Get localized housing condition name
 * @param {string} condition - The housing condition key
 * @returns {string} Localized condition name
 */
export const getHousingConditionName = (condition) => {
  if (!condition) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return condition;
  
  const translated = t(`housing_conditions.${condition}`);
  
  if (translated && translated !== `housing_conditions.${condition}`) {
    return translated;
  }
  
  return condition;
};

/**
 * Get localized housing preparation level name
 * @param {string} level - The preparation level key
 * @returns {string} Localized level name
 */
export const getHousingPreparationLevelName = (level) => {
  if (!level) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return level;
  
  const translated = t(`housing_preparation_levels.${level}`);
  
  if (translated && translated !== `housing_preparation_levels.${level}`) {
    return translated;
  }
  
  return level;
};

/**
 * Get localized bathroom type name
 * @param {string} bathroomType - The bathroom type key
 * @returns {string} Localized bathroom type name
 */
export const getBathroomTypeName = (bathroomType) => {
  if (!bathroomType) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return bathroomType;
  
  const translated = t(`bathroom_types.${bathroomType}`);
  
  if (translated && translated !== `bathroom_types.${bathroomType}`) {
    return translated;
  }
  
  return bathroomType;
};

/**
 * Get localized work direction or type name
 * @param {string} key - The key (direction or type)
 * @returns {string} Localized name
 */
export const getWorkName = (key) => {
  if (!key) return '';
  
  const t = i18n?.t?.bind(i18n);
  if (!t) return key;
  
  // Try work directions first
  const directionTranslated = t(`work_directions.${key}`);
  if (directionTranslated && directionTranslated !== `work_directions.${key}`) {
    return directionTranslated;
  }
  
  // Try work types
  const typeTranslated = t(`work_types.${key}`);
  if (typeTranslated && typeTranslated !== `work_types.${key}`) {
    return typeTranslated;
  }
  
  // Fallback to the key itself
  return key;
};
