import React from 'react';
import {View, TouchableOpacity, Image, Animated} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';
import {getAvatarUrl} from '../../../config';

const WelcomeHeader = ({
  userData,
  notificationsCount = 0,
  portfolioCount = 0,
  onNotificationsPress,
  onPortfolioPress,
  onAvatarPress,
}) => {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  
  // Debug: проверяем userData и avatar URL
  React.useEffect(() => {
    console.log('=== WelcomeHeader Debug ===');
    console.log('userData:', JSON.stringify(userData, null, 2));
    console.log('avatar from userData:', userData?.avatar);
    console.log('avatarUrl after getAvatarUrl:', avatarUrl);
    console.log('===========================');
  }, [userData, avatarUrl]);

  // Анимация для badge
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (notificationsCount > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [notificationsCount]);

  // Получаем инициалы для аватара
  const getInitials = () => {
    if (!userData?.name) return 'U'; // U = User
    const names = userData.name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return userData.name[0].toUpperCase();
  };

  // Цвет фона для аватара по умолчанию
  const getAvatarColor = () => {
    const colors = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444'];
    const index = (userData?.id || 0) % colors.length;
    return colors[index];
  };
  
  // Получаем полный URL аватара используя helper из config
  const avatarUrl = userData?.avatar ? getAvatarUrl(userData.avatar) : null;

  return (
    <View
      style={{
        backgroundColor: '#FFFFFF',
        paddingTop: insets.top + 24,
        paddingBottom: 16,
        paddingHorizontal: 16,
      }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
        {/* Левая часть - Аватар + Приветствие */}
        <TouchableOpacity
          onPress={onAvatarPress}
          activeOpacity={0.7}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flex: 1,
          }}>
          {/* Аватар */}
          {avatarUrl ? (
            <Image
              source={{uri: avatarUrl}}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: '#F3F4F6',
              }}
              onError={(error) => {
                console.log('Failed to load avatar:', avatarUrl, error.nativeEvent.error);
              }}
            />
          ) : (
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: getAvatarColor(),
                justifyContent: 'center',
                alignItems: 'center',
                borderWidth: 2,
                borderColor: 'rgba(255, 255, 255, 0.3)',
              }}>
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 18,
                  fontWeight: '700',
                }}>
                {getInitials()}
              </Text>
            </View>
          )}

          {/* Приветствие */}
          <View style={{marginLeft: 12, flex: 1, marginRight: 8}}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: '700',
                color: '#111827',
                lineHeight: 26,
              }}
              numberOfLines={1}
              ellipsizeMode="tail">
              {userData?.name
                ? `${t('worker_welcome')}, ${userData.name.split(' ')[0]}!`
                : t('worker_welcome_default')}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Правая часть - Кнопка уведомлений */}
        <View style={{flexDirection: 'row'}}>
          {/* Кнопка уведомлений */}
          <TouchableOpacity
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#EBF5FF',
              justifyContent: 'center',
              alignItems: 'center',
              position: 'relative',
            }}
            onPress={onNotificationsPress}
            activeOpacity={0.7}>
            <Ionicons name="notifications-outline" size={20} color="#3B82F6" />
            {notificationsCount > 0 && (
              <Animated.View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  backgroundColor: '#EF4444',
                  borderRadius: 9,
                  minWidth: 18,
                  height: 18,
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 4,
                  transform: [{scale: pulseAnim}],
                }}>
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: '700',
                  }}>
                  {notificationsCount > 99 ? '99+' : notificationsCount}
                </Text>
              </Animated.View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default WelcomeHeader;

