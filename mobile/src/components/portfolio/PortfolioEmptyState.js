import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import { useTranslation } from 'react-i18next';
import styles from '../../styles';

/**
 * PortfolioEmptyState
 * 
 * Пустое состояние портфолио с мотивационным текстом
 */
export default function PortfolioEmptyState({ onCreatePress }) {
  const { t } = useTranslation();

  return (
    <View style={emptyStyles.wrapper}>
      <View style={emptyStyles.iconBox}>
        <Ionicons name="briefcase-outline" size={60} color="#3579F5" />
      </View>
      
      <Text style={emptyStyles.title}>
        {t('Create your first project')}
      </Text>
      
      <Text style={emptyStyles.description}>
        {t('Showcase your work to attract more clients and increase your chances of getting hired')}
      </Text>

      <TouchableOpacity style={emptyStyles.createButton} onPress={onCreatePress}>
        <Ionicons name="add-circle-outline" size={24} color="#FFFFFF" />
        <Text style={emptyStyles.createButtonText}>
          {t('Add Project')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 20,
    borderRadius: 16,
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  iconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F0F7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3579F5',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
