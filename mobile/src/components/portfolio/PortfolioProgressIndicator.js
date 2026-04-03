import React, { useMemo } from 'react';
import {
  View,
  StyleSheet,
} from 'react-native';
import PropTypes from 'prop-types';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import { useTranslation } from 'react-i18next';

/**
 * PortfolioProgressIndicator - Информационный баннер о важности портфолио
 * 
 * Мотивирует исполнителя загружать больше работ,
 * объясняя преимущества перед конкурентами
 */
const PortfolioProgressIndicator = ({ 
  portfolios = [],
}) => {
  const { t } = useTranslation();
  
  const projectCount = portfolios.length;

  return (
    <View style={styles.container}>
      {/* Иконка */}
      <View style={styles.iconContainer}>
        <Ionicons name="briefcase" size={32} color="#3579F5" />
      </View>

      {/* Заголовок */}
      <Text style={styles.title}>
        {t('Stand out from competitors')}
      </Text>

      {/* Описание */}
      <Text style={styles.description}>
        {t('The more projects you upload, the more advantageously you will look against competitors. A complete portfolio increases your chances of being chosen by clients.')}
      </Text>

      {/* Статистика */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
          <Text style={styles.statText}>
            {projectCount} {projectCount === 1 ? t('project') : t('projects')}
          </Text>
        </View>
      </View>
    </View>
  );
};

PortfolioProgressIndicator.propTypes = {
  portfolios: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number,
      name: PropTypes.string,
      description: PropTypes.string,
      photos: PropTypes.array,
    })
  ),
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E293B',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3579F520',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 10,
    lineHeight: 24,
  },
  description: {
    fontSize: 14,
    fontWeight: '400',
    color: '#CBD5E1',
    lineHeight: 20,
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  statText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
    marginLeft: 6,
  },
});

export default PortfolioProgressIndicator;
