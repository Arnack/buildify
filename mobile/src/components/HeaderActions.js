import React, {useEffect, useRef} from 'react';
import {View, TouchableOpacity, Animated, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from './Text';
import styles from '../styles';

/**
 * Компонент с кнопками уведомлений и архива для хедера
 * 
 * @param {number} notificationsCount - Количество непрочитанных уведомлений
 * @param {function} onNotificationsPress - Обработчик нажатия на уведомления
 * @param {function} onArchivePress - Обработчик нажатия на архив
 * @param {boolean} showArchive - Показывать ли кнопку архива (по умолчанию true)
 */
const HeaderActions = ({
  notificationsCount = 0,
  onNotificationsPress,
  onArchivePress,
  showArchive = true,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (notificationsCount > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [notificationsCount, pulseAnim]);

  return (
    <View style={localStyles.container}>
      {showArchive && (
        <TouchableOpacity
          style={localStyles.iconButton}
          onPress={onArchivePress}
          activeOpacity={0.7}>
          <Ionicons
            name="archive-outline"
            size={20}
            color={styles.colors.actionGray}
          />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[
          localStyles.iconButton,
          notificationsCount > 0 && localStyles.iconButtonActive,
        ]}
        onPress={onNotificationsPress}
        activeOpacity={0.7}>
        <Ionicons
          name="notifications-outline"
          size={20}
          color={
            notificationsCount > 0
              ? styles.colors.primary
              : styles.colors.actionGray
          }
        />
        {notificationsCount > 0 && (
          <Animated.View
            style={[
              localStyles.notificationBadge,
              {transform: [{scale: pulseAnim}]},
            ]}>
            <Text style={localStyles.notificationBadgeText}>
              {notificationsCount > 99 ? '99+' : notificationsCount}
            </Text>
          </Animated.View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  iconButtonActive: {
    backgroundColor: '#EFF6FF',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 10,
  },
});

export default HeaderActions;

