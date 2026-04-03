import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import Text from '../Text';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {formatPrice} from '../../utils/orderUtils';

/**
 * ActiveDealCard - Карточка активной сделки медиатора
 * 
 * @param {Object} deal - Данные сделки
 * @param {Function} onPress - Обработчик нажатия
 */
const ActiveDealCard = ({deal, onPress}) => {
  const {t} = useTranslation();

  // Определяем статус исполнителя (включая ручных исполнителей)
  const hasExecutor = deal.has_selected_executor || !!deal.executor_id;
  const executorStatus = hasExecutor
    ? t('Selected') 
    : t('Not selected');

  // Вычисляем дни в работе (с момента взятия заказа медиатором)
  const calculateDaysInWork = () => {
    if (!deal.work_start_date) return 0;
    const startDate = new Date(deal.work_start_date);
    const today = new Date();
    const diffTime = Math.abs(today - startDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };
  const daysInWork = calculateDaysInWork();

  // Статус бюджета (берем из project_budget, который заполняется при выборе исполнителя)
  // Бюджет фиксируется только когда выбран исполнитель И есть сумма > 0
  const hasBudget = hasExecutor && deal.project_budget > 0;
  const budgetStatus = hasBudget
    ? formatPrice(deal.project_budget)
    : t('Not fixed');

  // Комиссия (показываем, если она уже зафиксирована на шаге 2 или позже)
  const hasCommission = deal.commission > 0;
  const commissionText = hasCommission 
    ? formatPrice(deal.commission) 
    : t('Not fixed');

  // Дата получения комиссии (из шага 3)
  const hasCommissionDate = !!deal.commission_date;
  const commissionDateText = hasCommissionDate
    ? new Date(deal.commission_date).toLocaleDateString('ru-RU')
    : t('Not determined');

  // Номер шага (статус 10 = шаг 1, 11 = шаг 2, 12 = шаг 3)
  const stepNumber = deal.status === 10 ? 1 : deal.status === 11 ? 2 : deal.status === 12 ? 3 : 1;

  return (
    <TouchableOpacity
      style={{
        backgroundColor: '#F0FDF4', // Светло-зеленый фон
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#BBF7D0', // Зеленая граница
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 1},
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
        position: 'relative',
      }}
      onPress={() => onPress(deal.id, deal.status)}>
      
      {/* Стикер шага справа вверху */}
      <View
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          backgroundColor: '#10B981',
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 12,
          shadowColor: '#10B981',
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 3,
        }}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: '700',
            color: '#FFFFFF',
            lineHeight: 16,
            letterSpacing: 0.3,
          }}>
          {t('Step')} {stepNumber}
        </Text>
      </View>

      {/* Заголовок */}
      <Text
        style={{
          fontSize: 16,
          fontWeight: '700',
          color: '#111827',
          marginBottom: 8,
          lineHeight: 22,
          paddingRight: 70,
        }}>
        {deal.title || `${t('Order')} #${deal.id}`}
      </Text>

      {/* Исполнитель */}
      <Text
        style={{
          fontSize: 14,
          color: hasExecutor ? '#111827' : '#6B7280',
          fontWeight: hasExecutor ? '600' : '400',
          marginBottom: 6,
          lineHeight: 20,
        }}>
        {t('Executor')}: {executorStatus}
      </Text>
      
      {/* Дни в работе (с иконкой времени) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          marginBottom: 8,
        }}>
        <Ionicons name="time-outline" size={16} color="#6B7280" />
        <Text
          style={{
            fontSize: 13,
            color: '#6B7280',
            lineHeight: 18,
          }}>
          {t('In work')}: {daysInWork} {t('days')}
        </Text>
      </View>
      
      {/* Бюджет (смета) */}
      <Text
        style={{
          fontSize: 14,
          color: hasBudget ? '#111827' : '#6B7280',
          fontWeight: hasBudget ? '600' : '400',
          marginBottom: 6,
          lineHeight: 20,
        }}>
        {t('Budget')}: {budgetStatus}
      </Text>

      {/* Комиссия (с иконкой доллара, выделенная) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          marginBottom: 6,
        }}>
        <Ionicons 
          name="cash" 
          size={16} 
          color={hasCommission ? '#10B981' : '#6B7280'} 
        />
        <Text
          style={{
            fontSize: 15,
            fontWeight: hasCommission ? '700' : '400',
            color: hasCommission ? '#10B981' : '#6B7280',
            lineHeight: 20,
          }}>
          {t('Commission')}: {commissionText}
        </Text>
      </View>

      {/* Дата получения комиссии (с иконкой календаря) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}>
        <Ionicons 
          name="calendar-outline" 
          size={16} 
          color={hasCommissionDate ? '#111827' : '#6B7280'} 
        />
        <Text
          style={{
            fontSize: 13,
            color: hasCommissionDate ? '#111827' : '#6B7280',
            fontWeight: hasCommissionDate ? '600' : '400',
            lineHeight: 18,
          }}>
          {t('Commission date')}: {commissionDateText}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default ActiveDealCard;


