import React from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import Text from '../components/Text';
import HeaderBack from '../headers/HeaderBack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import config, {getAvatarUrl} from '../config';
import styles from '../styles';
import {LoadingComponent} from './Loading';
import useWorkerProfile from '../hooks/useWorkerProfile';
import ReportUserModal from '../Modals/ReportUserModal';
import {api, retryApiCall} from '../services/index';
import {notifyError, notifySuccess} from '../services/notify';
import {useSelector} from 'react-redux';
import {
  ExecutorProfileCard,
  ContactInfoCard,
  MenuCard,
  PremiumCard,
  CardTitle,
  CardContent,
  AccountProfileCard,
  PremiumConfirmDialog,
} from '../components/premium';

export default function WorkerProfile({navigation, route}) {
  const {executorId, responseStatus, fromOrder, orderId, responseId} =
    route.params || {}; // Если передан executorId, показываем чужой профиль
  
  // Логирование для отладки
  console.log('WorkerProfile params:', {
    executorId,
    responseStatus,
    fromOrder,
    orderId,
    responseId,
  });
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const notificationsCount = useSelector(state => state.notifications.unread_count);
  const [isReportModalVisible, setIsReportModalVisible] = React.useState(false);
  const [processingAction, setProcessingAction] = React.useState(false);
  const [actionCompleted, setActionCompleted] = React.useState(false);


  // Функция отправки контактов
  const sendContacts = async () => {
    try {
      setProcessingAction(true);
      const response = await retryApiCall(() =>
        api.orders.responsesSendContact(orderId, responseId),
      );

      if (response.success) {
        notifySuccess(t('Success'), t('Contacts sent successfully'));
        setActionCompleted(true);
        navigation.goBack();
      } else {
        throw new Error(response.message || 'Failed to send contacts');
      }
    } catch (error) {
      notifyError(t('Error'), error.message || t('Failed to send contacts'));
    } finally {
      setProcessingAction(false);
    }
  };

  // Функция отклонения отклика
  const rejectResponse = async () => {
    try {
      setProcessingAction(true);
      const response = await retryApiCall(() =>
        api.orders.responsesReject(orderId, responseId),
      );

      if (response.success) {
        notifySuccess(t('Success'), t('Response rejected'));
        setActionCompleted(true);
        navigation.goBack();
      } else {
        throw new Error(response.message || 'Failed to reject response');
      }
    } catch (error) {
      notifyError(t('Error'), error.message || t('Failed to reject response'));
    } finally {
      setProcessingAction(false);
    }
  };

  // Функция выбора исполнителя
  const choosePerformer = async () => {
    try {
      setProcessingAction(true);
      const response = await retryApiCall(() =>
        api.orders.responsesSelect(orderId, responseId),
      );

      if (response.success) {
        notifySuccess(t('Success'), t('Performer selected'));
        setActionCompleted(true);
        navigation.goBack();
      } else {
        throw new Error(response.message || 'Failed to select performer');
      }
    } catch (error) {
      notifyError(t('Error'), error.message || t('Failed to select performer'));
    } finally {
      setProcessingAction(false);
    }
  };

  // Функция для проверки, должны ли контакты исполнителя быть видимыми заказчику
  const shouldShowExecutorContacts = () => {
    // КРИТИЧЕСКИ ВАЖНО: Если это переход из заказа, контакты скрыты по умолчанию!
    if (fromOrder) {
      // Показываем контакты ТОЛЬКО если исполнитель отправил свои контакты (status >= 3)
      return responseStatus >= 3;
    }

    // Если это НЕ переход из заказа (обычный просмотр профиля)
    // Показываем контакты только если нет контекста заказа
    if (responseStatus === undefined) {
      return true;
    }

    // Если есть responseStatus, но fromOrder = false - скрываем для безопасности
    return false;
  };

  const {
    userData,
    rating,
    reviewsCount,
    isPerformer,
    isOwnProfile,
    loading,
    menuItems,
    navigateToScreen,
    showLogoutDialog,
    confirmLogout,
    cancelLogout,
  } = useWorkerProfile(navigation, executorId); // Передаем executorId в хук

  // Функция для звонка
  const handleCall = async phoneNumber => {
    try {
      const phoneUrl = `tel:${phoneNumber}`;
      const supported = await Linking.canOpenURL(phoneUrl);

      if (supported) {
        await Linking.openURL(phoneUrl);
      } else {
        Alert.alert(
          t('Error'),
          t('Phone calls are not supported on this device'),
        );
      }
    } catch (error) {
      console.error('Error making phone call:', error);
      Alert.alert(t('Error'), t('Failed to make phone call'));
    }
  };

  // Функция для отправки сообщения
  const handleMessage = async phoneNumber => {
    try {
      const smsUrl = `sms:${phoneNumber}`;
      const supported = await Linking.canOpenURL(smsUrl);

      if (supported) {
        await Linking.openURL(smsUrl);
      } else {
        Alert.alert(t('Error'), t('SMS is not supported on this device'));
      }
    } catch (error) {
      console.error('Error sending SMS:', error);
      Alert.alert(t('Error'), t('Failed to send message'));
    }
  };


  // Если загружается внешний профиль
  if (loading && !userData) {
    return (
      <View style={profileStyles.loadingContainer}>
        <LoadingComponent text={t('Loading...')} />
      </View>
    );
  }

  return (
    <View style={{...profileStyles.container, backgroundColor: '#F9FAFB'}}>
      {/* HEADER */}
      {!isOwnProfile ? (
        <HeaderBack title={t('Executor')} action={() => navigation.goBack()} />
      ) : (
        <>
          <View style={[profileStyles.header, {paddingTop: insets.top + 16}]}>
            <View style={profileStyles.headerContent}>
              <Text style={profileStyles.headerTitle}>{t('Account')}</Text>
              <View style={profileStyles.notificationButtonWrapper}>
                <TouchableOpacity
                  style={profileStyles.notificationButton}
                  onPress={() => navigateToScreen('Notifications')}>
                  <Ionicons name="notifications" size={16} color="#3579F5" />
                </TouchableOpacity>
                {notificationsCount > 0 && (
                  <View style={profileStyles.notificationBadge}>
                    <Text style={profileStyles.notificationBadgeText}>
                      {notificationsCount}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          <View style={profileStyles.headerSeparator} />
        </>
      )}

      <ScrollView
        style={profileStyles.scrollView}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
          gap: 12,
          backgroundColor: '#F9FAFB',
        }}
        showsVerticalScrollIndicator={false}>
        {/* PROFILE BLOCK */}
        {!isOwnProfile && isPerformer && userData && (
          <ExecutorProfileCard
            executor={userData}
            rating={rating}
            reviewsCount={reviewsCount}
            onPressRating={() => {
              navigation.navigate('RatingAndReviews', {
                userId: executorId || userData?.id,
                userType: 0, // 0 - исполнитель
              });
            }}
            getAvatarUrl={getAvatarUrl}
            t={t}
          />
        )}

        {/* Для собственного профиля - премиум версия */}
        {isOwnProfile && userData && (
          <TouchableOpacity onPress={() => navigateToScreen('PersonalData')} activeOpacity={0.9}>
            <AccountProfileCard t={t} />
          </TouchableOpacity>
        )}
        
        {/* Fallback для чужого профиля не-исполнителя */}
        {!isOwnProfile && !isPerformer && userData && (
          <View style={profileStyles.profileBlock}>
            {userData.avatar ? (
              <Image
                source={{uri: getAvatarUrl(userData.avatar)}}
                style={profileStyles.avatar}
              />
            ) : (
              <View style={profileStyles.avatarPlaceholder}>
                <Ionicons name="person" size={30} color="#3579F5" />
              </View>
            )}

            <View style={profileStyles.profileInfo}>
              <Text style={profileStyles.userName}>
                {userData.name || t('User')}
              </Text>
            </View>
          </View>
        )}

        {/* CONTACT INFO - только для чужих профилей */}
        {!isOwnProfile && userData && (
          <ContactInfoCard
            contactsAvailable={shouldShowExecutorContacts()}
            phone={userData.phone}
            email={userData.email}
            onCall={() => handleCall(userData.phone)}
            onMessage={() => handleMessage(userData.phone)}
            onReport={() => setIsReportModalVisible(true)}
            t={t}
          />
        )}

        {/* CATEGORIES - только для исполнителей */}
        {isPerformer &&
          userData?.categories &&
          userData.categories.length > 0 && (
            <PremiumCard>
              <CardTitle title={t('Services')} />
              <CardContent>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}>
                  {userData.categories.map((category, index) => (
                    <View
                      key={index}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        backgroundColor: '#EFF6FF',
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: '#BFDBFE',
                      }}>
                      <Text
                        style={{
                          fontSize: 13,
                          color: '#1E40AF',
                          fontWeight: '500',
                        }}>
                        {category}
                      </Text>
                    </View>
                  ))}
                </View>
              </CardContent>
            </PremiumCard>
          )}

        {/* DESCRIPTION - если есть */}
        {userData?.description && (
          <PremiumCard>
            <CardTitle title={t('About')} />
            <CardContent>
              <Text
                style={{
                  fontSize: 14,
                  color: '#6B7280',
                  lineHeight: 20,
                }}>
                {userData.description}
              </Text>
            </CardContent>
          </PremiumCard>
        )}

        {/* SETTINGS LIST - для всех профилей используем MenuCard */}
        {menuItems.length > 0 && <MenuCard items={menuItems} />}

        {/* Кнопки действий для заказчика */}
        {fromOrder && orderId && responseId && !actionCompleted && (
          <View style={{paddingHorizontal: 16, marginBottom: 24}}>
            {/* Статус 0 - новый отклик */}
            {responseStatus === 0 && (
              <View style={{flexDirection: 'row', gap: 12}}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    backgroundColor: styles.colors.primary,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 8,
                    shadowColor: styles.colors.primary,
                    shadowOffset: {width: 0, height: 4},
                    shadowOpacity: 0.3,
                    shadowRadius: 6,
                    elevation: 4,
                  }}
                  onPress={sendContacts}
                  disabled={processingAction}
                  activeOpacity={0.8}>
                  <Ionicons name="mail" size={18} color="#FFFFFF" />
                  <Text style={{color: '#FFFFFF', fontWeight: '600', fontSize: 15}}>
                    {processingAction ? t('Loading...') : t('Send contacts')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    borderColor: '#EF4444',
                  }}
                  onPress={rejectResponse}
                  disabled={processingAction}
                  activeOpacity={0.8}>
                  <Ionicons name="close" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            )}

            {/* Статус 3 или 4 - контакты обменялись */}
            {(responseStatus === 3 || responseStatus === 4) && (
              <View style={{flexDirection: 'row', gap: 12}}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    backgroundColor: '#10B981',
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 8,
                    shadowColor: '#10B981',
                    shadowOffset: {width: 0, height: 4},
                    shadowOpacity: 0.3,
                    shadowRadius: 6,
                    elevation: 4,
                  }}
                  onPress={choosePerformer}
                  disabled={processingAction}
                  activeOpacity={0.8}>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={{color: '#FFFFFF', fontWeight: '600', fontSize: 15}}>
                    {processingAction ? t('Loading...') : t('Choose performer')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    borderColor: '#EF4444',
                  }}
                  onPress={rejectResponse}
                  disabled={processingAction}
                  activeOpacity={0.8}>
                  <Ionicons name="close" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Модальное окно жалобы */}
      {isReportModalVisible && (
        <ReportUserModal
          reportedUser={userData}
          hide={() => setIsReportModalVisible(false)}
        />
      )}

      {/* Premium Logout Dialog */}
      <PremiumConfirmDialog
        visible={showLogoutDialog}
        title={t('Log out')}
        message={t('Are you sure you want to log out?')}
        icon="log-out-outline"
        iconColor="#EF4444"
        iconBgColor="#FEE2E2"
        confirmText={t('Log out')}
        cancelText={t('Cancel')}
        onConfirm={confirmLogout}
        onCancel={cancelLogout}
        confirmStyle="danger"
      />
    </View>
  );
}

const profileStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    height: 20,
    fontSize: 20,
    fontWeight: '500',
    lineHeight: 20,
    color: '#000000',
  },
  notificationButtonWrapper: {
    position: 'relative',
  },
  notificationButton: {
    width: 28,
    height: 28,
    backgroundColor: '#F9F9F9',
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 15,
    height: 15,
    backgroundColor: '#F54E4E',
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 11,
    color: '#FFFFFF',
  },
  headerSeparator: {
    width: '100%',
    height: 1,
    backgroundColor: '#F0F0F0',
  },
  scrollView: {
    flex: 1,
  },
  profileBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F9F9F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 8,
  },
  userName: {
    fontSize: 17,
    fontWeight: '500',
    color: '#323232',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8A94A0',
  },
  reviewsBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewsText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8A94A0',
  },

  settingsList: {
    marginHorizontal: 16,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBEBEB',
    borderRadius: 8,
    shadowColor: '#D5D5D5',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 16.9,
    elevation: 5,
    paddingVertical: 0,
    paddingHorizontal: 16,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#323232',
    letterSpacing: -0.006,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    height: 22,
    backgroundColor: '#323232',
    borderRadius: 20,
    gap: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#F9F9F9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  // Стили для информационных карточек
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#000000',
    marginBottom: 12,
  },

  // Стили для контактной информации
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#000000',
    marginLeft: 8,
  },

  // Стили для статистики
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '500',
    color: '#3579F5',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#8A94A0',
    textAlign: 'center',
  },

  // Стили для категорий
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryTag: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryText: {
    fontSize: 12,
    color: '#323232',
  },

  // Стили для описания
  descriptionText: {
    fontSize: 14,
    color: '#323232',
    lineHeight: 20,
  },

  // Стили для кнопок действий
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3579F5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3579F5',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#3579F5',
  },
  reportButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  reportButtonText: {
    color: '#FF3B30',
  },

  // Стили для недоступных контактов
  contactsUnavailable: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
    marginVertical: 8,
    gap: 12,
  },
  contactsUnavailableText: {
    flex: 1,
    fontSize: 14,
    color: '#856404',
    fontWeight: '500',
  },

  // Стиль для кнопки выхода
  logoutText: {
    color: '#FF3B30',
  },

  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },

  primaryButton: {
    flex: 1,
    padding: 10,
    backgroundColor: styles.colors.primary,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: styles.colors.primary,
  },

  primaryButtonText: {
    color: styles.colors.white,
    fontWeight: '500',
  },

  rejectButton: {
    width: '30%',
    padding: 10,
    backgroundColor: styles.colors.white,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: styles.colors.red,
  },

  rejectButtonText: {
    color: styles.colors.red,
    fontWeight: '500',
  },

  scrollViewContent: {
    paddingBottom: 100, // Добавляем отступ внизу для прокрутки
    flexGrow: 1,
  },
});
