import React from 'react';
import {View, TouchableOpacity, StyleSheet, Image} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';
import styles from '../../../styles';
import {getAvatarUrl} from '../../../config';

const WelcomeHeader = ({
  userData,
  notificationsCount,
  onNotificationsPress,
  onAvatarPress,
}) => {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();

  return (
    <View
      style={[
        localStyles.container,
        {paddingTop: insets.top + 24, paddingBottom: 16},
      ]}>
      <View style={localStyles.content}>
        {/* Левая часть: Аватар + Приветствие */}
        <TouchableOpacity
          style={localStyles.leftSection}
          onPress={onAvatarPress}
          activeOpacity={0.7}>
          {userData?.avatar ? (
            <Image
              source={{uri: getAvatarUrl(userData.avatar)}}
              style={localStyles.avatarImage}
            />
          ) : (
            <View style={localStyles.avatar}>
              <Ionicons name="person" size={20} color={styles.colors.primary} />
            </View>
          )}
          <Text 
            style={localStyles.greeting}
            numberOfLines={1}
            ellipsizeMode="tail">
            {t('home_greeting')}, {userData?.name || t('home_greeting_default')}!
          </Text>
        </TouchableOpacity>

        {/* Правая часть: Уведомления */}
        <View style={localStyles.notificationWrapper}>
          <TouchableOpacity
            style={localStyles.notificationButton}
            onPress={onNotificationsPress}
            activeOpacity={0.7}>
            <Ionicons
              name="notifications-outline"
              size={20}
              color={styles.colors.primary}
            />
          </TouchableOpacity>
          {notificationsCount > 0 && (
            <View style={localStyles.badge}>
              <Text style={localStyles.badgeText}>
                {notificationsCount > 99 ? '99+' : notificationsCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 12,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginEnd: 12,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  notificationWrapper: {
    position: 'relative',
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default WelcomeHeader;

