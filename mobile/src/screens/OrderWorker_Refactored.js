import React, {useState} from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Image,
  Animated,
  Modal,
  ActivityIndicator,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import {useSelector} from 'react-redux';
import styles from '../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HeaderBack from '../headers/HeaderBack';
import Text from '../components/Text';
import AttachmentsList from '../components/AttachmentsList';
import CustomerReviewModal from '../Modals/CustomerReviewModal';
import WithdrawConfirmModal from '../components/WithdrawConfirmModal';
import useOrderWorker from '../hooks/useOrderWorker';
import config, {getAvatarUrl} from '../config';
import {formatPrice} from '../utils/orderUtils';
import {getWorkDirectionName, getWorkTypeName} from '../utils/workTranslations';
import {LoadingComponent} from './Loading';
import {getOrderStatus} from '../config/orderStatuses';

// Импорт Premium компонентов
import {
  PremiumCard,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  StatusBadge,
  InfoBadge,
  MetaItem,
  PriceDisplay,
  ImageCarousel,
  ImageViewerModal,
  OnboardingDisclaimers,
  OnboardingRequiredDialog,
} from '../components/premium';

// ==================== КОНФИГУРАЦИИ ====================

// Типы контактов для отображения
const CONTACT_TYPES = [
  {key: 'phone', icon: 'call', label: 'Phone', urlPrefix: 'tel:', errorMsg: 'Unable to make a call'},
  {key: 'email', icon: 'mail', label: 'Email', urlPrefix: 'mailto:', errorMsg: 'Unable to send email'},
  {key: 'telegram', icon: 'paper-plane', label: 'Telegram', getUrl: (value) => `https://t.me/${value}`, errorMsg: 'Unable to open Telegram'},
  {key: 'whatsApp', icon: 'logo-whatsapp', label: 'WhatsApp', getUrl: (value) => `whatsapp://send?phone=${value}`, errorMsg: 'Unable to open WhatsApp'},
  {key: 'facebook', icon: 'logo-facebook', label: 'Facebook', getUrl: (value) => `fb://profile/${value}`, errorMsg: 'Unable to open Facebook'},
  {key: 'viber', icon: 'call', label: 'Viber', getUrl: (value) => `viber://chat?number=${value}`, errorMsg: 'Unable to open Viber'},
];

// Конфигурация панели действий по статусам
const PANEL_CONFIG = {
  // Новый заказ (еще не откликнулись) - можно откликнуться
  // responseStatus === null или undefined
  null: {
    primaryButton: {text: 'Respond to order', action: 'respondToOrder', color: '#3B82F6'},
    showMenu: true,
  },
  // Отклик отправлен (ResponseStatus::Sent = 0) - показываем дисклеймер
  0: {
    disclaimer: 'Customer contacts will appear here once they send them. Monitor notifications.',
    withdrawButton: {text: 'Withdraw response', action: 'withdrawResponse', color: '#EF4444'},
    showMenu: true,
  },
  // Отклик отклонён (ResponseStatus::Rejected = 1) - можно откликнуться снова
  1: {
    primaryButton: {text: 'Respond to order', action: 'respondToOrder', color: '#3B82F6'},
    showMenu: true,
  },
  // Получен контакт заказчика (ResponseStatus::ContactReceived = 2) - показываем кнопку архива
  2: {
    disclaimer: 'After the customer selects you as the executor, the status of the deal will change. If for any reason you do not continue working on the order, you can archive it',
    archiveButton: {text: 'Archive', action: 'archiveOrder', color: '#6B7280'},
    showMenu: false,
  },
  // Контакты обменены (ResponseStatus::ContactOpenedByExecutor = 3) - показываем кнопку архива
  3: {
    disclaimer: 'After the customer selects you as the executor, the status of the deal will change. If for any reason you do not continue working on the order, you can archive it',
    archiveButton: {text: 'Archive', action: 'archiveOrder', color: '#6B7280'},
    showMenu: false,
  },
  // Получен заказ (ResponseStatus::OrderReceived = 4) - можно завершить успешно или неуспешно
  4: {
    successButton: {text: 'Complete successfully', action: 'completeSuccessfully', color: '#10B981'},
    failButton: {text: 'Complete unsuccessfully', action: 'completeUnsuccessfully', color: '#EF4444'},
  },
  // Взят в работу (ResponseStatus::TakenIntoWork = 5) - можно завершить успешно или неуспешно
  5: {
    successButton: {text: 'Complete successfully', action: 'completeSuccessfully', color: '#10B981'},
    failButton: {text: 'Complete unsuccessfully', action: 'completeUnsuccessfully', color: '#EF4444'},
  },
  // Удален (ResponseStatus::Deleted = 6) - можно оставить отзыв
  6: {
    message: 'Thank you for completing the order!',
    reviewButton: true,
  },
};

// ==================== СТИЛИ ====================

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  scrollContent: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  
  // Карусель
  carouselWrapper: {
    marginBottom: 16,
    width: '100%',
  },
  carouselTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  imageContainer: {
    width: '100%',
    height: 200,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 3,
  },
  paginationDotActive: {
    backgroundColor: '#3579F5',
  },
  
  // Детали заказа
  detailsContainer: {
    gap: 24,
    width: '100%',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costLabel: {
    color: '#323232',
    fontSize: 16,
    fontWeight: '500',
  },
  costValue: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '500',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontFamily: 'Inter',
    fontWeight: '500',
    fontSize: 16,
    color: '#323232',
  },
  sectionValue: {
    fontSize: 15,
    color: '#1A1A1A',
    lineHeight: 22,
  },
  workTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBEBEB',
    borderRadius: 16,
  },
  workTypeText: {
    fontFamily: 'Inter',
    fontWeight: '500',
    fontSize: 16,
    lineHeight: 24,
    color: '#323232',
    flex: 1,
  },
  
  // Карточка заказчика
  customerCard: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#6B7280',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  reviewsCount: {
    fontSize: 14,
    color: '#8A94A0',
  },
  
  // Контакты
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  contactIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  contactsHint: {
    fontSize: 15,
    color: '#6B7280',
    lineHeight: 22,
  },
  sendContactsButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  sendContactsButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  archiveButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  archiveButtonText: {
    color: '#6B7280',
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Панель действий
  performerPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  panelMessage: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 12,
  },
  panelMessageText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  panelButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  panelButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  menuButton: {
    marginTop: 12,
    padding: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  
  // Меню
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  menuContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 280,
    backgroundColor: '#FFFFFF',
  },
  menuContent: {
    flex: 1,
    padding: 20,
  },
  menuTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  menuItemText: {
    fontSize: 16,
    color: '#1A1A1A',
  },
  
  // Ошибка
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Информационное сообщение об онбординге
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoIconContainer: {
    marginRight: 8,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 2,
  },
  infoText: {
    fontSize: 11,
    color: '#3B82F6',
    lineHeight: 15,
  },
});

// ==================== HELPER КОМПОНЕНТЫ ====================

// Компонент для отображения одного контакта
const ContactItem = ({icon, label, value, onPress, t}) => (
  <TouchableOpacity
    style={localStyles.contactItem}
    onPress={onPress}
    activeOpacity={0.7}>
    <View style={localStyles.contactIconWrapper}>
      <Ionicons name={icon} size={20} color="#3B82F6" />
    </View>
    <View style={{flex: 1}}>
      <Text style={localStyles.contactLabel}>{t(label)}</Text>
      <Text style={localStyles.contactValue}>{value}</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
  </TouchableOpacity>
);

// ==================== ОСНОВНОЙ КОМПОНЕНТ ====================

export default function OrderPerformer({navigation, route}) {
  const {t} = useTranslation();
  const {orderId} = route.params || {};
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [imageViewerStartIndex, setImageViewerStartIndex] = useState(0);
  
  // Redux состояние для уведомлений
  const notifications = useSelector(state => state.notifications);
  const notificationsCount = notifications?.unread_count || 0;

  // Получаем все данные и методы из хука
  const {
    orderData,
    loading,
    error,
    menuVisible,
    menuAnimation,
    contactsViewed,
    processingAction,
    orderStatuses,
    getStatusColor,
    respondToOrder,
    withdrawResponse,
    sendExecutorContacts,
    takeOrder,
    rejectOrder,
    completeOrder,
    completeSuccessfully,
    completeUnsuccessfully,
    refuseOrder,
    archiveOrder,
    viewContacts,
    showMenu,
    hideMenu,
    openLink,
    retry,
    viewFile,
    downloadFile,
    customerReviewModalVisible,
    submitCustomerReview,
    openCustomerReviewModal,
    closeCustomerReviewModal,
    canReviewCustomer,
    // Модал отказа от заказа
    withdrawModalVisible,
    setWithdrawModalVisible,
    confirmWithdrawResponse,
    // Онбординг
    onboardingSteps,
    isOnboardingComplete,
    onboardingRequiredDialogVisible,
    setOnboardingRequiredDialogVisible,
    handleRespondWithOnboardingCheck,
    handleOnboardingNavigate,
  } = useOrderWorker(navigation, orderId);

  // ==================== УТИЛИТЫ ====================

  const formatDate = dateString => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (error) {
      return dateString;
    }
  };

  const isImageFile = file => {
    if (!file) return false;
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
    let extension = '';
    if (file.path) {
      extension = file.path.toLowerCase().split('.').pop()?.split('?')[0] || '';
    } else if (file.name) {
      extension = file.name.toLowerCase().split('.').pop() || '';
    }
    return imageExtensions.includes(extension);
  };

  const getImageUrl = file => {
    if (!file) return null;
    if (file.uri) return file.uri;

    // Базовый URL backend без /api
    const backendUrl = config.baseUrl.replace('/api', '');

    if (file.url) {
      if (file.url.startsWith('http')) {
        return file.url;
      } else {
        // Добавляем backend URL к относительным путям
        return file.url.startsWith('/')
          ? `${backendUrl}${file.url}`
          : `${backendUrl}/${file.url}`;
      }
    }

    if (file.path) {
      // Для path тоже добавляем backend URL
      return `${backendUrl}/storage/${file.path}`;
    }

    return null;
  };

  // Фильтруем файлы
  const imageFiles = orderData?.files?.filter(isImageFile) || [];
  const documentFiles = orderData?.files?.filter(file => !isImageFile(file)) || [];

  // ==================== RENDER ФУНКЦИИ ====================

  // Карусель изображений (Premium)
  const renderImageCarousel = () => {
    if (imageFiles.length === 0) return null;

    return (
      <View style={{width: '100%', marginBottom: 12}}>
        <ImageCarousel
          images={imageFiles}
          getImageUrl={getImageUrl}
          onImagePress={(images, index) => {
            // Открываем полноэкранный просмотр с возможностью перелистывания
            setImageViewerStartIndex(index);
            setImageViewerVisible(true);
          }}
          title={t('Images')}
          showTitle={true}
          height={200}
        />
      </View>
    );
  };

  // Используем единую систему статусов из конфигурации

  // Детали заказа (Premium)
  const renderDetailsContent = () => {
    // Функция форматирования даты
    const formatDate = dateString => {
      if (!dateString) return '';
      try {
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
      } catch (error) {
        return dateString;
      }
    };

    // Получаем конфигурацию статуса из единой системы
    const statusConfig = getOrderStatus(orderData?.status);
    const statusText = orderStatuses[orderData?.status] || t(statusConfig.translationKey);

    return (
      <>
        {/* Карточка статуса и бюджета */}
        <PremiumCard>
          <CardHeader
            leftContent={
              <StatusBadge
                text={statusText}
                gradient={statusConfig.gradient}
                icon={statusConfig.icon}
              />
            }
            dateText={formatDate(orderData?.created_at)}
          />
          <CardFooter
            leftContent={
              <PriceDisplay
                label={t('Budget')}
                value={formatPrice(orderData?.max_amount)}
              />
            }
          />
        </PremiumCard>

        {/* Информация о заказе */}
        <PremiumCard>
          {orderData?.title && <CardTitle title={orderData.title} />}
          
          <CardContent>
            {/* Категории */}
            {(() => {
              // Маппинг ID направления → ключ
              const directionMapping = {
                5: 'repair_and_construction',
                6: 'handyman_services',
                7: 'air_conditioning',
                8: 'painting_and_finishing',
                9: 'electrical',
                10: 'plumbing',
                11: 'cleaning',
                12: 'custom_furniture',
                13: 'interior_design',
                14: 'landscape_design',
                15: 'roofing_and_facade',
                16: 'building_construction',
              };

              const workDirectionId = orderData?.work_direction;
              const directionKey = directionMapping[workDirectionId] || workDirectionId;
              const directionName = directionKey 
                ? getWorkDirectionName(directionKey) || orderData?.work_direction_label
                : orderData?.work_direction_label;

              return directionName ? (
                <InfoBadge
                  text={directionName}
                  icon="hammer-outline"
                  iconColor={styles.colors.primary}
                  textColor={styles.colors.primary}
                />
              ) : null;
            })()}
            
            {orderData?.work_type_label && (
              <InfoBadge
                text={orderData.work_type_label}
                icon="construct-outline"
                iconColor="#6B7280"
                backgroundColor="#F3F4F6"
                textColor="#111827"
                borderColor="#E5E7EB"
              />
            )}

            {/* Характеристики помещения */}
            {(orderData?.housing_type_label || orderData?.total_area || orderData?.ceiling_height) && (
              <View style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: '#F3F4F6',
                gap: 10,
              }}>
                <Text style={{fontSize: 13, fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.5}}>
                  {t('Property details')}
                </Text>
                
                {orderData?.housing_type_label && (
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                    <Ionicons name="home-outline" size={16} color="#6B7280" />
                    <Text style={{fontSize: 14, color: '#111827', fontWeight: '500'}}>
                      {orderData.housing_type_label}
                    </Text>
                  </View>
                )}
                
                <View style={{flexDirection: 'row', gap: 16}}>
                  {orderData?.total_area && (
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                      <Ionicons name="resize-outline" size={16} color="#6B7280" />
                      <Text style={{fontSize: 13, color: '#111827', fontWeight: '500'}}>
                        {orderData.total_area} {t('m²')}
                      </Text>
                    </View>
                  )}
                  {orderData?.ceiling_height && (
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                      <Ionicons name="swap-vertical-outline" size={16} color="#6B7280" />
                      <Text style={{fontSize: 13, color: '#111827', fontWeight: '500'}}>
                        {orderData.ceiling_height} {t('m')}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Дата и местоположение */}
            {(orderData?.work_date || orderData?.city || orderData?.address) && (
              <View style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: '#F3F4F6',
                gap: 10,
              }}>
                <Text style={{fontSize: 13, fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.5}}>
                  {t('Schedule & Location')}
                </Text>
                
                <View style={{gap: 8}}>
                  {orderData?.work_date && (
                    <MetaItem
                      icon="calendar"
                      text={formatDate(orderData.work_date)}
                    />
                  )}
                  {(orderData?.city || orderData?.address) && (
                    <MetaItem
                      icon="location"
                      text={orderData.address || orderData.city}
                    />
                  )}
                </View>
              </View>
            )}
          </CardContent>
        </PremiumCard>

        {/* Описание */}
        {orderData?.description && (
          <PremiumCard>
            <CardTitle title={t('Description')} />
            <CardContent>
              <Text style={{fontSize: 14, color: '#111827', lineHeight: 20}}>
                {orderData.description}
              </Text>
            </CardContent>
          </PremiumCard>
        )}

        {/* Файлы (документы) */}
        {documentFiles && documentFiles.length > 0 && (
          <PremiumCard>
            <CardTitle title={t('Files')} />
            <CardContent>
              <AttachmentsList
                attachments={documentFiles}
                onView={viewFile}
                onDownload={downloadFile}
              />
            </CardContent>
          </PremiumCard>
        )}

        {/* Карточка заказчика */}
        {renderCustomerCard()}

        {/* Контакты заказчика или кнопка отправки контактов */}
        {renderContactsSection()}
      </>
    );
  };

  // Карточка заказчика (Premium)
  const renderCustomerCard = () => {
    if (!orderData?.author) return null;

    const author = orderData.author;
    const customerName = author.name || t('Customer');
    const avatarUrl = author.avatar && getAvatarUrl
      ? getAvatarUrl(author.avatar)
      : null;
    const rating = parseFloat(author.average_rating || author.customer_rating || 0) || 0;

    return (
      <PremiumCard
        onPress={() => {
          if (author.id) {
            navigation.navigate('CustomerProfile', {
              customerId: author.id,
              customerContacts: {
                phone: author.phone,
                email: author.email,
                telegram: author.telegram,
                whatsApp: author.whatsApp,
                facebook: author.facebook,
                viber: author.viber,
              },
            });
          }
        }}>
        <CardTitle title={t('Customer')} />
        
        <CardContent>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            {/* Аватар */}
            {avatarUrl ? (
              <Image
                source={{uri: avatarUrl}}
                style={{width: 60, height: 60, borderRadius: 30}}
              />
            ) : (
              <View style={{width: 60, height: 60, borderRadius: 30, backgroundColor: '#E5E7EB', justifyContent: 'center', alignItems: 'center'}}>
                <Ionicons name="person" size={28} color="#9CA3AF" />
              </View>
            )}

            {/* Информация */}
            <View style={{flex: 1}}>
              <Text style={{fontSize: 16, fontWeight: '700', color: '#111827'}}>
                {customerName}
              </Text>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4}}>
                <Ionicons name="star" size={14} color="#FDB022" />
                <Text style={{fontSize: 14, fontWeight: '600', color: '#111827'}}>
                  {rating.toFixed(1)}
                </Text>
                <Text style={{fontSize: 13, color: '#6B7280'}}>
                  ({author.reviews_count || author.customer_reviews_count || 0} {t('reviews')})
                </Text>
              </View>
            </View>

            {/* Иконка перехода */}
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </View>
        </CardContent>
      </PremiumCard>
    );
  };

  // Контакты заказчика (Premium)
  const renderCustomerContacts = () => {
    if (!orderData?.author) return null;

    const author = orderData.author;

    const handleContactPress = (contact) => {
      const url = contact.getUrl
        ? contact.getUrl(author[contact.key])
        : `${contact.urlPrefix}${author[contact.key]}`;
      
      Linking.openURL(url).catch(() => {
        Alert.alert(t('Error'), t(contact.errorMsg));
      });
    };

    return (
      <PremiumCard>
        <CardTitle title={t('Customer contacts')} />
        <CardContent>
          {CONTACT_TYPES.map(contact => {
            if (!author[contact.key]) return null;
            return (
              <TouchableOpacity
                key={contact.key}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F3F4F6',
                }}
                onPress={() => handleContactPress(contact)}
                activeOpacity={0.7}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#EFF6FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name={contact.icon} size={20} color="#3B82F6" />
                </View>
                <View style={{flex: 1}}>
                  <Text style={{fontSize: 13, color: '#6B7280', marginBottom: 2}}>
                    {t(contact.label)}
                  </Text>
                  <Text style={{fontSize: 15, fontWeight: '500', color: '#111827'}}>
                    {author[contact.key]}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            );
          })}
        </CardContent>
      </PremiumCard>
    );
  };

  // Секция обмена контактами
  const renderContactsSection = () => {
    const responseStatus = orderData?.user_response_status;

    if (!responseStatus || responseStatus < 1) {
      return null;
    }

    // Если контакты еще не обменены (Premium)
    if (responseStatus < 3) {
      return (
        <PremiumCard>
          <CardTitle title={t('Exchange contacts')} />
          <CardContent>
            <Text style={{fontSize: 14, color: '#6B7280', lineHeight: 20, marginBottom: 12}}>
              {t('Send your contacts to the customer to proceed with the order')}
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: '#3B82F6',
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
                opacity: (processingAction || contactsViewed) ? 0.6 : 1,
              }}
              onPress={sendExecutorContacts}
              disabled={processingAction || contactsViewed}
              activeOpacity={0.8}>
              <Text style={{color: '#FFFFFF', fontSize: 15, fontWeight: '600'}}>
                {processingAction ? t('Sending') : t('Send contacts')}
              </Text>
            </TouchableOpacity>
          </CardContent>
        </PremiumCard>
      );
    }

    // Если контакты обменены (Premium)
    return renderCustomerContacts();
  };

  // Панель действий исполнителя (УПРОЩЕННАЯ!)
  const renderPerformerPanel = () => {
    const responseStatus = orderData?.user_response_status;
    
    // ✅ Правильная обработка null/undefined vs числовых статусов
    const configKey = responseStatus === null || responseStatus === undefined ? 'null' : responseStatus;
    const panelConfig = PANEL_CONFIG[configKey] || PANEL_CONFIG['null'];

    // ✅ Детальное логирование для отладки
    console.log('[OrderWorker] Panel Debug:', {
      user_response_status: orderData?.user_response_status,
      hasResponded: orderData?.hasResponded,
      responseStatus,
      configKey,
      panelConfig,
      orderDataKeys: Object.keys(orderData || {}),
    });

    // Маппинг названий методов к функциям
    const actionMap = {
      respondToOrder: handleRespondWithOnboardingCheck, // Используем обработчик с проверкой онбординга
      withdrawResponse,
      takeOrder,
      rejectOrder,
      completeOrder,
      completeSuccessfully,
      completeUnsuccessfully,
      refuseOrder,
      archiveOrder,
    };

    const renderButton = (buttonConfig, isPrimary = true) => {
      if (!buttonConfig) return null;
      
      const action = actionMap[buttonConfig.action];
      if (!action) return null;

      // Проверка для кнопки "Respond to order" - делаем disabled если онбординг не завершен
      const isRespondButton = buttonConfig.action === 'respondToOrder';
      const shouldDisable = isRespondButton ? !isOnboardingComplete : processingAction;

      return (
        <TouchableOpacity
          style={[
            localStyles.panelButton,
            {backgroundColor: shouldDisable && isRespondButton ? '#D1D5DB' : buttonConfig.color},
            isPrimary && {flex: 1},
            shouldDisable && localStyles.buttonDisabled,
          ]}
          onPress={action}
          disabled={shouldDisable}
          activeOpacity={0.8}>
          <Text style={localStyles.panelButtonText}>
            {processingAction ? t('Processing') : t(buttonConfig.text)}
          </Text>
        </TouchableOpacity>
      );
    };

    return (
      <View style={localStyles.performerPanel}>
        {/* Информационное сообщение о необходимости завершить онбординг */}
        {!orderData?.hasResponded && !isOnboardingComplete && (
          <View style={localStyles.infoBox}>
            <View style={localStyles.infoIconContainer}>
              <Ionicons name="information-circle" size={18} color="#3B82F6" />
            </View>
            <View style={localStyles.infoTextContainer}>
              <Text style={localStyles.infoTitle}>{t('Complete Your Profile')}</Text>
              <Text style={localStyles.infoText}>
                {t('To respond to orders, please complete steps 1-3 above')}
              </Text>
            </View>
          </View>
        )}

        {/* Информационный баннер о процессе отклика (показываем когда онбординг завершен) */}
        {!orderData?.hasResponded && isOnboardingComplete && (
          <View
            style={{
              backgroundColor: '#EFF6FF',
              borderWidth: 1,
              borderColor: '#BFDBFE',
              borderRadius: 12,
              padding: 12,
              flexDirection: 'row',
              alignItems: 'flex-start',
              marginBottom: 12,
            }}>
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: '#3B82F6',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
                marginTop: 1,
              }}>
              <Ionicons name="information" size={13} color="#FFFFFF" />
            </View>
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                lineHeight: 18,
                color: '#1E3A8A',
                fontWeight: '500',
              }}>
              {t('worker_response_disclaimer')}
            </Text>
          </View>
        )}

        {/* ✅ Дисклеймер для статуса "Отклик отправлен" (responseStatus === 0) */}
        {panelConfig.disclaimer && (
          <View
            style={{
              backgroundColor: '#EFF6FF',
              borderWidth: 1,
              borderColor: '#3B82F6',
              borderRadius: 12,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'flex-start',
              marginBottom: 12,
              marginTop: 16, // ✅ Добавлен отступ сверху
            }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#3B82F6',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
                marginTop: 1,
              }}>
              <Ionicons name="hourglass-outline" size={14} color="#FFFFFF" />
            </View>
            <Text
              style={{
                flex: 1,
                fontSize: 14,
                lineHeight: 20,
                color: '#1E40AF',
                fontWeight: '500',
              }}>
              {t(panelConfig.disclaimer)}
            </Text>
          </View>
        )}

        {/* ✅ Кнопка "Отказаться от заказа" (для статуса responseStatus === 0) */}
        {panelConfig.withdrawButton && (
          <TouchableOpacity
            style={[
              localStyles.panelButton,
              {
                backgroundColor: panelConfig.withdrawButton.color,
                marginBottom: 12,
              },
            ]}
            onPress={actionMap[panelConfig.withdrawButton.action]}
            disabled={processingAction}
            activeOpacity={0.8}>
            <Text style={localStyles.panelButtonText}>
              {processingAction ? t('Processing') : t(panelConfig.withdrawButton.text)}
            </Text>
          </TouchableOpacity>
        )}

        {/* ✅ Кнопка "Архивировать" (для статусов responseStatus === 2 или 3) */}
        {panelConfig.archiveButton && (
          <TouchableOpacity
            style={[
              localStyles.panelButton,
              {
                backgroundColor: panelConfig.archiveButton.color,
                marginBottom: 12,
              },
            ]}
            onPress={actionMap[panelConfig.archiveButton.action]}
            disabled={processingAction}
            activeOpacity={0.8}>
            <Text style={localStyles.panelButtonText}>
              {processingAction ? t('Processing') : t(panelConfig.archiveButton.text)}
            </Text>
          </TouchableOpacity>
        )}

        {/* Сообщение */}
        {panelConfig.message && (
          <View style={localStyles.panelMessage}>
            <Text style={localStyles.panelMessageText}>{t(panelConfig.message)}</Text>
          </View>
        )}

        {/* Кнопки */}
        {(panelConfig.primaryButton || panelConfig.secondaryButton) && (
          <View style={localStyles.panelButtons}>
            {panelConfig.secondaryButton && renderButton(panelConfig.secondaryButton, false)}
            {panelConfig.primaryButton && renderButton(panelConfig.primaryButton, true)}
          </View>
        )}

        {/* 🔥 НОВАЯ ЛОГИКА: Проверяем статус заказа */}
        {/* Если статус = AwaitingConfirmation (5), показываем ТОЛЬКО кнопку "Оставить отзыв" */}
        {orderData?.status === 5 ? (
          <>
            {/* Дисклеймер о том, что заказчик завершил заказ */}
            <View style={{
              backgroundColor: '#FEF3C7',
              padding: 16,
              borderRadius: 12,
              marginBottom: 12,
            }}>
              <Text style={{
                fontSize: 14,
                color: '#92400E',
                lineHeight: 20,
              }}>
                {t('The customer has marked the order as completed. Please rate the customer.')}
              </Text>
            </View>
            
            {/* Кнопка "Оставить отзыв о заказчике" */}
            {canReviewCustomer && (
              <TouchableOpacity
                style={{
                  width: '100%',
                  padding: 14,
                  backgroundColor: '#3B82F6',
                  borderRadius: 12,
                  alignItems: 'center',
                  shadowColor: '#3B82F6',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 4,
                }}
                onPress={openCustomerReviewModal}
                activeOpacity={0.8}>
                <Text style={{
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: 16,
                }}>
                  {t('Rate the customer')}
                </Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          /* Иначе показываем 2 кнопки завершения (для статусов 4 и 5) */
          (panelConfig.successButton || panelConfig.failButton) && (
            <View style={{flexDirection: 'row', gap: 12}}>
              {panelConfig.failButton && (
                <TouchableOpacity
                  style={{
                    flex: 1,
                    padding: 14,
                    backgroundColor: panelConfig.failButton.color,
                    borderRadius: 12,
                    alignItems: 'center',
                    shadowColor: panelConfig.failButton.color,
                    shadowOffset: {width: 0, height: 4},
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 4,
                  }}
                  onPress={actionMap[panelConfig.failButton.action]}
                  disabled={processingAction}
                  activeOpacity={0.8}>
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontWeight: '600',
                      fontSize: 16,
                    }}>
                    {processingAction ? t('Processing') : t(panelConfig.failButton.text)}
                  </Text>
                </TouchableOpacity>
              )}
              {panelConfig.successButton && (
                <TouchableOpacity
                  style={{
                    flex: 1,
                    padding: 14,
                    backgroundColor: panelConfig.successButton.color,
                    borderRadius: 12,
                    alignItems: 'center',
                    shadowColor: panelConfig.successButton.color,
                    shadowOffset: {width: 0, height: 4},
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 4,
                  }}
                  onPress={actionMap[panelConfig.successButton.action]}
                  disabled={processingAction}
                  activeOpacity={0.8}>
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontWeight: '600',
                      fontSize: 16,
                    }}>
                    {processingAction ? t('Processing') : t(panelConfig.successButton.text)}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        )}

      </View>
    );
  };

  // Боковое меню (оставляем как есть - анимация)
  const renderMenu = () => (
    <Modal visible={menuVisible} transparent animationType="none">
      <TouchableOpacity
        style={localStyles.menuOverlay}
        activeOpacity={1}
        onPress={hideMenu}>
        <Animated.View
          style={[
            localStyles.menuContainer,
            {
              transform: [
                {
                  translateX: menuAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [300, 0],
                  }),
                },
              ],
            },
          ]}>
          <TouchableOpacity activeOpacity={1}>
            <View style={localStyles.menuContent}>
              <Text style={localStyles.menuTitle}>{t('Menu')}</Text>
              
              <TouchableOpacity style={localStyles.menuItem} onPress={hideMenu}>
                <Ionicons name="information-circle" size={24} color="#3B82F6" />
                <Text style={localStyles.menuItemText}>{t('Order Information')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={localStyles.menuItem}
                onPress={() => {
                  hideMenu();
                  navigation.navigate('OrdersList');
                }}>
                <Ionicons name="list" size={24} color="#3B82F6" />
                <Text style={localStyles.menuItemText}>{t('My Orders')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={localStyles.menuItem}
                onPress={() => {
                  hideMenu();
                  navigation.navigate('WorkerProfile');
                }}>
                <Ionicons name="person" size={24} color="#3B82F6" />
                <Text style={localStyles.menuItemText}>{t('Profile')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={localStyles.menuItem}
                onPress={() => {
                  hideMenu();
                  // Логика связи с поддержкой
                }}>
                <Ionicons name="help-circle" size={24} color="#3B82F6" />
                <Text style={localStyles.menuItemText}>{t('Contact Support')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[localStyles.menuItem, {marginTop: 20}]}
                onPress={hideMenu}>
                <Ionicons name="close-circle" size={24} color="#EF4444" />
                <Text style={[localStyles.menuItemText, {color: '#EF4444'}]}>
                  {t('Close Menu')}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );

  // ==================== ОСНОВНОЙ RENDER ====================

  if (loading) {
    return <LoadingComponent />;
  }

  if (!orderData && !error) {
    return (
      <View style={localStyles.centerContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={localStyles.centerContainer}>
        <Ionicons name="alert-circle" size={48} color="#EF4444" />
        <Text style={localStyles.errorText}>{error}</Text>
        <TouchableOpacity style={localStyles.retryButton} onPress={retry}>
          <Text style={localStyles.retryButtonText}>{t('Retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={localStyles.container}>
      <HeaderBack
        action={() => navigation.goBack()}
        title={orderData.name || orderData.title || t('Order details')}
        showHeaderActions={true}
        notificationsCount={notificationsCount}
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onArchivePress={() => navigation.navigate('ArchivedOrders')}
        showArchive={true}
      />

      <ScrollView
        style={{flex: 1, backgroundColor: '#F9FAFB'}}
        contentContainerStyle={{
          padding: 16,
          // Увеличенный нижний отступ, чтобы контент (в т.ч. карточка заказчика)
          // не перекрывался плавающей панелью исполнителя
          paddingBottom: 320,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}>
        {renderImageCarousel()}
        {renderDetailsContent()}
        
        {/* Дисклеймеры онбординга (в контенте, а не в панели) */}
        {!orderData?.hasResponded && !isOnboardingComplete && (
          <View style={{marginTop: 8, marginBottom: 8}}>
            <OnboardingDisclaimers
              completedSteps={onboardingSteps}
              onNavigate={handleOnboardingNavigate}
            />
          </View>
        )}
      </ScrollView>

      {renderMenu()}
      {orderData && renderPerformerPanel()}

      <CustomerReviewModal
        visible={customerReviewModalVisible}
        onClose={closeCustomerReviewModal}
        customerData={orderData?.author}
        orderData={orderData}
        onSubmit={submitCustomerReview}
      />

      {/* Премиум-модал подтверждения отказа от заказа */}
      <WithdrawConfirmModal
        visible={withdrawModalVisible}
        onConfirm={confirmWithdrawResponse}
        onCancel={() => setWithdrawModalVisible(false)}
      />

      {/* Image Viewer Modal */}
      {imageFiles.length > 0 && (
        <ImageViewerModal
          visible={imageViewerVisible}
          images={imageFiles}
          initialIndex={imageViewerStartIndex}
          getImageUrl={getImageUrl}
          onClose={() => setImageViewerVisible(false)}
        />
      )}

      {/* Диалог онбординга */}
      <OnboardingRequiredDialog
        visible={onboardingRequiredDialogVisible}
        onDismiss={() => setOnboardingRequiredDialogVisible(false)}
        completedSteps={onboardingSteps}
        onNavigate={handleOnboardingNavigate}
      />
    </View>
  );
}
