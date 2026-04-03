import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {getWorkDirectionName as translateWorkDirectionName} from '../../../utils/workTranslations';
import CompactPlanCard from './CompactPlanCard';

/**
 * QuickAccessCard - Блок быстрого доступа с 3 секциями
 * 
 * Features:
 * - License & Direction (клик → шторка лицензии)
 * - Portfolio (клик → экран портфолио)
 * - Current Plan (встроенная карточка подписки)
 */
const QuickAccessCard = ({
  userData,
  portfolioCount,
  isVerified,
  workDirectionKey,
  onLicensePress,
  onPortfolioPress,
  onSubscriptionPress,
}) => {
  const {t, i18n} = useTranslation();

  // Функция для плюрализации слова "работ"
  const getWorksLabel = count => {
    if (i18n.language === 'ru') {
      if (count === 1) return t('main_worker_2.quick_access.work');
      if (count >= 2 && count <= 4) return t('main_worker_2.quick_access.works_2_4');
      return t('main_worker_2.quick_access.works');
    }
    return count === 1 ? t('main_worker_2.quick_access.work') : t('main_worker_2.quick_access.works');
  };

  // Получаем название категории работы
  const normalizeDirectionKey = value => {
    if (!value) {
      return null;
    }
    const directionMapping = {
      5: 'repair_and_construction',
      6: 'handyman_services',
      7: 'air_conditioning',
      8: 'painting_and_finishing',
      9: 'electrical',
      10: 'plumbing',
      11: 'cleaning',
      12: 'custom_furniture',
      13: 'interior_design',
      14: 'landscape_design',
      15: 'roofing_and_facade',
      16: 'building_construction',
    };
    if (typeof value === 'number') {
      return directionMapping[value] || value;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (directionMapping[trimmed]) {
        return directionMapping[trimmed];
      }
      const slug = trimmed.toLowerCase().replace(/\s+/g, '_');
      if (directionMapping[slug]) {
        return directionMapping[slug];
      }
      return trimmed;
    }
    return null;
  };

  const getWorkDirectionName = () => {
    console.log('📋 QuickAccessCard - Getting work direction:', {
      workDirectionKey,
      work_settings: userData?.work_settings,
      works: userData?.works,
      work_direction_label: userData?.work_direction_label,
      work_direction: userData?.work_direction,
    });
    
    const translateByKey = key => {
      if (!key) {
        return null;
      }
      const normalizedKey = normalizeDirectionKey(key);
      if (!normalizedKey) {
        return null;
      }
      const translated = translateWorkDirectionName(normalizedKey);
      if (translated) {
        console.log('✅ Translated direction key:', normalizedKey, '→', translated);
        return translated;
      }
      return normalizedKey;
    };

    // 0. Приоритет - переданный workDirectionKey из hook
    if (workDirectionKey) {
      const translated = translateByKey(workDirectionKey);
      if (translated) {
        return translated;
      }
    }

    // 1. Проверяем work_settings (если есть)
    if (userData?.work_settings && Array.isArray(userData.work_settings) && userData.work_settings.length > 0) {
      const firstSetting = userData.work_settings[0];
      if (firstSetting.direction_label) {
        console.log('✅ Found in work_settings.direction_label:', firstSetting.direction_label);
        return firstSetting.direction_label;
      }
      if (firstSetting.direction) {
        console.log('✅ Found in work_settings.direction:', firstSetting.direction);
        return firstSetting.direction;
      }
      if (firstSetting.direction_name) {
        return firstSetting.direction_name;
      }
      const translated = translateByKey(firstSetting.direction);
      if (translated) {
        return translated;
      }
    }

    // 1.1 Проверяем work_direction_label на верхнем уровне
    if (userData?.work_direction_label) {
      return userData.work_direction_label;
    }
    
    // 2. Проверяем works (relation от бэкенда)
    if (userData?.works && Array.isArray(userData.works) && userData.works.length > 0) {
      const firstWork = userData.works[0];
      if (firstWork.direction_label) {
        console.log('✅ Found in works.direction_label:', firstWork.direction_label);
        return firstWork.direction_label;
      }
      if (firstWork.direction_name) {
        return firstWork.direction_name;
      }
      if (firstWork.direction) {
        console.log('✅ Found in works.direction:', firstWork.direction);
        const translated = translateByKey(firstWork.direction);
        if (translated) {
          return translated;
        }
        return firstWork.direction;
      }
    }
    
    // 3. Fallback на старое поле work_direction
    if (userData?.work_direction) {
      console.log('✅ Found in work_direction:', userData.work_direction);
      const translated = translateByKey(userData.work_direction);
      if (translated) {
        return translated;
      }
      return userData.work_direction;
    }
    
    // 4. Если ничего не найдено
    console.log('❌ No direction found, showing "Not set"');
    return t('main_worker_2.quick_access.not_set') || 'Not set';
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradient}>
        
        {/* Section 1: License & Direction */}
        <TouchableOpacity
          style={styles.section}
          onPress={onLicensePress}
          activeOpacity={0.8}>
          <View style={styles.sectionContent}>
            <View style={styles.iconContainer}>
              <Ionicons name="document-text" size={28} color="#3B82F6" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.sectionTitle}>
                {t('main_worker_2.quick_access.license')}
              </Text>
              <Text style={styles.sectionValue}>
                {getWorkDirectionName()}
              </Text>
              {isVerified && (
                <View style={styles.verifiedBadge}>
                  <LinearGradient
                    colors={['#1F2937', '#4B5563']}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                    style={styles.verifiedGradient}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.verifiedText}>
                      {t('main_worker_2.quick_access.verified')}
                    </Text>
                  </LinearGradient>
                </View>
              )}
            </View>
            <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* Section 2: Portfolio */}
        <TouchableOpacity
          style={styles.section}
          onPress={onPortfolioPress}
          activeOpacity={0.8}>
          <View style={styles.sectionContent}>
            <View style={styles.iconContainer}>
              <Ionicons name="briefcase" size={28} color="#3B82F6" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.sectionTitle}>
                {t('main_worker_2.quick_access.portfolio')}
              </Text>
              <Text style={styles.sectionValue}>
                {portfolioCount} {getWorksLabel(portfolioCount)}
              </Text>
              <Text style={styles.sectionSubtext}>
                {t('main_worker_2.quick_access.view_manage')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* Section 3: Current Plan */}
        <View style={styles.planSection}>
          <Text style={styles.planTitle}>
            {t('main_worker_2.quick_access.current_plan')}
          </Text>
          <View style={styles.planCardWrapper}>
            <CompactPlanCard onUpgrade={onSubscriptionPress} />
          </View>
        </View>
        
      </LinearGradient>
    </View>
  );
};

QuickAccessCard.propTypes = {
  userData: PropTypes.object,
  portfolioCount: PropTypes.number,
  isVerified: PropTypes.bool,
  workDirectionKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onLicensePress: PropTypes.func.isRequired,
  onPortfolioPress: PropTypes.func.isRequired,
  onSubscriptionPress: PropTypes.func.isRequired,
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  gradient: {
    padding: 20,
  },
  section: {
    paddingVertical: 16,
  },
  sectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  textContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 6,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sectionValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 3,
    letterSpacing: 0.3,
  },
  sectionSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  verifiedBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  verifiedGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 5,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 4,
  },
  planSection: {
    paddingTop: 16,
  },
  planTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.75)',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  planCardWrapper: {
    // CompactPlanCard внутри
  },
});

export default QuickAccessCard;

