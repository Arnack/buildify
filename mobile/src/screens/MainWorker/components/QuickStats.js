import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import PropTypes from 'prop-types';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const QuickStats = ({
  availableOrdersCount = 0,
  pendingResponsesCount = 0,
  activeOrdersCount = 0,
  onAvailablePress,
  onPendingPress,
  onActivePress,
}) => {
  const {t} = useTranslation();

  const rows = [
    {
      key: 'available',
      label: t('main_worker_2.statistics.available_orders'),
      value: availableOrdersCount,
      onPress: onAvailablePress,
    },
    {
      key: 'pending',
      label: t('main_worker_2.statistics.pending_responses'),
      value: pendingResponsesCount,
      onPress: onPendingPress,
    },
    {
      key: 'in_work',
      label: t('main_worker_2.statistics.in_work'),
      value: activeOrdersCount,
      onPress: onActivePress,
    },
  ];

  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 20,
      }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 12,
        }}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            backgroundColor: 'rgba(59, 130, 246, 0.12)',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 10,
          }}>
          <Ionicons name="stats-chart" size={18} color="#1D4ED8" />
        </View>
        <Text
          style={{
            fontSize: 17,
            fontWeight: '700',
            color: '#111827',
          }}>
          {t('main_worker_2.statistics.title')}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 6,
          borderWidth: 1,
          borderColor: '#E5E7EB',
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 3,
        }}>
        {rows.map((row, index) => (
          <TouchableOpacity
            key={row.key}
            onPress={row.onPress}
            activeOpacity={0.7}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 13,
              borderBottomWidth: index === rows.length - 1 ? 0 : 1,
              borderBottomColor: 'rgba(229, 231, 235, 0.5)',
              paddingRight: 4,
            }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '500',
                color: '#4B5563',
                flex: 1,
              }}>
              {row.label}
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: '#111827',
                marginLeft: 12,
              }}>
              {row.value}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

QuickStats.propTypes = {
  availableOrdersCount: PropTypes.number,
  pendingResponsesCount: PropTypes.number,
  activeOrdersCount: PropTypes.number,
  onAvailablePress: PropTypes.func,
  onPendingPress: PropTypes.func,
  onActivePress: PropTypes.func,
};

export default QuickStats;

