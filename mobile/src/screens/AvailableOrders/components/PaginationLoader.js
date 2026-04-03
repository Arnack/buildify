import React from 'react';
import {View, Text, StyleSheet, ActivityIndicator} from 'react-native';
import {useTranslation} from 'react-i18next';

/**
 * Индикатор загрузки следующей страницы
 * Использует фирменные цвета
 */
const PaginationLoader = ({style}) => {
  const {t} = useTranslation();

  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size="small" color="#3B82F6" />
      <Text style={styles.text}>{t('availableOrders.loading.more')}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  text: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 12,
    fontWeight: '500',
  },
});

export default PaginationLoader;

