import React, {memo, useState} from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {useTranslation} from 'react-i18next';
import {useSelector} from 'react-redux';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ContextBanner from '../../../components/premium/ContextBanner';
import Text from '../../../components/Text';

/**
 * Информационный баннер платформы
 * Отображает информацию о слотах откликов и тарифных ограничениях
 * Поддерживает сворачивание/разворачивание
 * Всегда начинается в свернутом состоянии
 * Использует премиум компоненты из дизайн-системы
 * 
 * @param {string} mode - Режим работы: 'available' (доступные заказы) или 'myOrders' (мои заказы)
 */
const PlatformInfoBanner = memo(({mode = 'available'}) => {
  const {t} = useTranslation();
  // Всегда начинаем со свернутого состояния
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Получаем данные подписки из Redux
  const subscription = useSelector(state => state?.subscriptions);

  // ✅ Используем НОВЫЕ поля для слотов откликов
  const availableSlots = subscription?.available_response_slots ?? 0;
  const activeSlots = subscription?.active_response_slots ?? 0;
  const availableLeads = subscription?.available_leads ?? 0;
  const usedLeads = subscription?.used_leads_count ?? 0;
  const tariff = subscription?.tariff;
  const maxSlots = tariff?.max_response_slots ?? 0;
  const maxLeads = tariff?.max_leads ?? 0;

  // Процент использованных слотов
  const usagePercentage =
    maxSlots > 0 ? Math.round((activeSlots / maxSlots) * 100) : 0;

  // Обработчик переключения состояния
  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  // Минимизированная версия (компактная информация о слотах и лидах)
  if (!isExpanded) {
    return (
      <Pressable
        onPress={toggleExpanded}
        hitSlop={10}
        style={({pressed}) => [
          styles.container,
          pressed && styles.pressed,
        ]}>
        <LinearGradient
          colors={['#3B82F6', '#2563EB']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.compactGradient}>
          <View style={styles.compactContent}>
            {/* Информация о слотах и лидах */}
            <View style={styles.compactLeft}>
              {/* Слоты */}
              <View style={styles.compactItem}>
                <Ionicons name="flash" size={16} color="#FBBF24" />
                <Text style={styles.compactText}>
                  {availableSlots}/{maxSlots}
                </Text>
                <Text style={styles.compactLabel}>
                  {t('availableOrders.platformInfo.slotsShort')}
                </Text>
              </View>

              {/* Разделитель */}
              <View style={styles.compactDivider} />

              {/* Лиды */}
              <View style={styles.compactItem}>
                <Ionicons name="people" size={16} color="#FBBF24" />
                <Text style={styles.compactText}>
                  {availableLeads}/{maxLeads}
                </Text>
                <Text style={styles.compactLabel}>
                  {mode === 'myOrders' ? t('myOrders.infoBanner.leadsShort') : t('availableOrders.platformInfo.leadsShort')}
                </Text>
              </View>
            </View>

            {/* Кнопка разворачивания */}
            <View style={styles.compactRight}>
              <Ionicons name="chevron-down" size={20} color="#FFF" />
            </View>
          </View>
        </LinearGradient>
        </Pressable>
    );
  }

  // Развернутая версия (полная информация)
  return (
    <View style={styles.container}>
      {/* Основная градиентная карточка с информацией */}
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradient}>
        {/* Заголовок с кнопкой сворачивания - весь заголовок кликабельный */}
        <Pressable
          onPress={toggleExpanded}
          hitSlop={10}
          style={({pressed}) => [
            styles.headerRow,
            pressed && styles.pressed,
          ]}>
          <View style={styles.header}>
            <Ionicons name="information-circle" size={20} color="#FFF" />
            <Text style={styles.headerText}>
              {mode === 'myOrders' 
                ? t('myOrders.infoBanner.title') 
                : t('availableOrders.platformInfo.title')}
            </Text>
          </View>
          <View style={styles.collapseButton}>
            <Ionicons name="chevron-up" size={20} color="#FFF" />
          </View>
        </Pressable>

        {/* Описание */}
        <Text style={styles.description}>
          {mode === 'myOrders'
            ? t('myOrders.infoBanner.description')
            : t('availableOrders.platformInfo.description')}
        </Text>

        {/* Прогресс слотов */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <View style={styles.progressTitleRow}>
              <Ionicons name="flash" size={16} color="#FBBF24" />
              <Text style={styles.progressTitle}>
                {mode === 'myOrders'
                  ? t('myOrders.infoBanner.availableInPlan')
                  : t('availableOrders.platformInfo.availableInPlan')}
              </Text>
            </View>
            <Text style={styles.progressValue}>
              {availableSlots} {t(mode === 'myOrders' ? 'myOrders.infoBanner.of' : 'availableOrders.platformInfo.of')} {maxSlots}{' '}
              {t(mode === 'myOrders' ? 'myOrders.infoBanner.slots' : 'availableOrders.platformInfo.slots')}
            </Text>
          </View>

          {/* Прогресс-бар */}
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, {width: `${usagePercentage}%`}]}
            />
          </View>
          <Text style={styles.progressPercentage}>{usagePercentage}%</Text>
        </View>

        {/* Прогресс лидов */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <View style={styles.progressTitleRow}>
              <Ionicons name="people" size={16} color="#FBBF24" />
              <Text style={styles.progressTitle}>
                {t(mode === 'myOrders' ? 'myOrders.infoBanner.leads' : 'availableOrders.platformInfo.leads')}
              </Text>
            </View>
            <Text style={styles.progressValue}>
              {availableLeads} {t(mode === 'myOrders' ? 'myOrders.infoBanner.of' : 'availableOrders.platformInfo.of')} {maxLeads}{' '}
              {t(mode === 'myOrders' ? 'myOrders.infoBanner.leadsUnit' : 'availableOrders.platformInfo.leadsUnit')}
            </Text>
          </View>

          {/* Прогресс-бар для лидов */}
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, {width: maxLeads > 0 ? `${Math.round((usedLeads / maxLeads) * 100)}%` : '0%'}]}
            />
          </View>
          <Text style={styles.progressPercentage}>{maxLeads > 0 ? Math.round((usedLeads / maxLeads) * 100) : 0}%</Text>
        </View>

        {/* Кнопка OK для сворачивания */}
        <Pressable
          onPress={toggleExpanded}
          hitSlop={10}
          style={({pressed}) => [
            styles.okButton,
            pressed && styles.okButtonPressed,
          ]}>
          <Text style={styles.okButtonText}>OK</Text>
        </Pressable>
      </LinearGradient>

      {/* Предупреждение если осталось мало слотов - используем ContextBanner */}
      {availableSlots <= 3 && availableSlots > 0 && (
        <View style={styles.bannerSpacing}>
          <ContextBanner
            type="warning"
            message={t(mode === 'myOrders' ? 'myOrders.infoBanner.lowSlots' : 'availableOrders.platformInfo.lowSlots')}
          />
        </View>
      )}

      {/* Предупреждение если слотов не осталось - используем ContextBanner */}
      {availableSlots === 0 && maxSlots > 0 && (
        <View style={styles.bannerSpacing}>
          <ContextBanner
            type="warning"
            icon="alert-circle"
            backgroundColor="#FEF3C7"
            borderColor="#EF4444"
            textColor="#92400E"
            iconColor="#EF4444"
            message={t(mode === 'myOrders' ? 'myOrders.infoBanner.noSlots' : 'availableOrders.platformInfo.noSlots')}
          />
        </View>
      )}

      {/* ⚠️ ДЛЯ РЕЖИМА "МОИ ЗАКАЗЫ" - дополнительные предупреждения о лидах */}
      {mode === 'myOrders' && availableLeads <= 10 && availableLeads > 0 && (
        <View style={styles.bannerSpacing}>
          <ContextBanner
            type="warning"
            message={t('myOrders.infoBanner.lowLeads')}
          />
        </View>
      )}

      {mode === 'myOrders' && availableLeads === 0 && maxLeads > 0 && (
        <View style={styles.bannerSpacing}>
          <ContextBanner
            type="warning"
            icon="alert-circle"
            backgroundColor="#FEF3C7"
            borderColor="#EF4444"
            textColor="#92400E"
            iconColor="#EF4444"
            message={t('myOrders.infoBanner.noLeads')}
          />
        </View>
      )}
    </View>
  );
});

PlatformInfoBanner.displayName = 'PlatformInfoBanner';

export default PlatformInfoBanner;

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  pressed: {
    opacity: 0.9,
  },
  gradient: {
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  compactGradient: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  compactContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  compactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
  },
  compactLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  compactDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  compactRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  collapseButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.95)',
    lineHeight: 18,
    marginBottom: 14,
    fontWeight: '500',
  },
  progressContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  progressHeader: {
    marginBottom: 8,
  },
  progressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  progressTitle: {
    fontSize: 11,
    color: '#FFF',
    fontWeight: '600',
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  progressValue: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '700',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FBBF24',
    borderRadius: 3,
  },
  progressPercentage: {
    fontSize: 11,
    color: '#FFF',
    fontWeight: '600',
    textAlign: 'right',
  },
  okButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  okButtonPressed: {
    opacity: 0.85,
  },
  okButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 1,
  },
  bannerSpacing: {
    marginTop: 12,
  },
});
