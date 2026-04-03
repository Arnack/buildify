import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HeaderActions from '../../../components/HeaderActions';

/**
 * Премиум заголовок экрана "Доступные заказы"
 * Соответствует фирменному стилю приложения
 * 
 * @param {Object} props
 * @param {string} props.title - Заголовок
 * @param {Function} props.onBack - Обработчик кнопки назад
 * @param {Function} props.onSearch - Обработчик кнопки поиска (опционально)
 * @param {boolean} props.showHeaderActions - Показывать кнопки уведомлений и архива
 * @param {number} props.notificationsCount - Количество уведомлений
 * @param {Function} props.onNotificationsPress - Обработчик кнопки уведомлений
 * @param {Function} props.onArchivePress - Обработчик кнопки архива
 * @param {boolean} props.showArchive - Показывать кнопку архива (по умолчанию true)
 * @param {Function} props.onViewAll - Обработчик кнопки "View All" в заголовке
 * @param {boolean} props.showViewAll - Показывать кнопку "View All" в заголовке
 */
const AvailableOrdersHeader = ({
  title,
  onBack,
  onSearch,
  showHeaderActions = false,
  notificationsCount = 0,
  onNotificationsPress,
  onArchivePress,
  showArchive = true,
  onViewAll,
  showViewAll = false,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {paddingTop: insets.top + 16, paddingBottom: 12},
      ]}>
      <View style={styles.content}>
        {/* Кнопка назад */}
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color="#111827" />
        </TouchableOpacity>

        {/* Заголовок */}
        <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 12}}>
          <Text style={styles.title}>{title}</Text>
          
          {/* Кнопка "View All" рядом с заголовком */}
          {showViewAll && onViewAll && (
            <TouchableOpacity onPress={onViewAll} activeOpacity={0.7}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#10B981',
                }}>
                View All
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Правая часть - либо HeaderActions, либо поиск, либо заглушка */}
        {showHeaderActions ? (
          <HeaderActions
            notificationsCount={notificationsCount}
            onNotificationsPress={onNotificationsPress}
            onArchivePress={onArchivePress}
            showArchive={showArchive}
          />
        ) : onSearch ? (
          <TouchableOpacity
            onPress={onSearch}
            style={styles.actionButton}
            activeOpacity={0.7}>
            <Ionicons name="search-outline" size={20} color="#111827" />
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    width: 40,
  },
});

export default AvailableOrdersHeader;
