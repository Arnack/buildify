import React, {useState, useEffect} from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from 'react-native';
import styles from '../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HeaderBack from '../headers/HeaderBack';
import Text from '../components/Text';
import AttachmentsList from '../components/AttachmentsList';
import config, {getAvatarUrl} from '../config';
import {formatPrice} from '../utils/orderUtils';
import {getWorkDirectionName, getWorkTypeName} from '../utils/workTranslations';
import {LoadingComponent} from './Loading';
import {getOrderStatus} from '../config/orderStatuses';
import {api, retryApiCall} from '../services';
import {notifyError, notifySuccess} from '../services/notify';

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
  RatingDisplay,
  ImageCarousel,
  ImageViewerModal,
  ActionButton,
  StickyActionBar,
} from '../components/premium';

// ==================== КОНФИГУРАЦИИ ====================

// Типы контактов для отображения
const CONTACT_TYPES = [
  {key: 'phone', icon: 'call', label: 'Phone', urlPrefix: 'tel:', errorMsg: 'Unable to make a call'},
  {key: 'email', icon: 'mail', label: 'Email', urlPrefix: 'mailto:', errorMsg: 'Unable to send email'},
  {key: 'telegram', icon: 'paper-plane', label: 'Telegram', getUrl: (value) => `https://t.me/${value}`, errorMsg: 'Unable to open Telegram'},
  {key: 'whatsApp', icon: 'logo-whatsapp', label: 'WhatsApp', getUrl: (value) => `whatsapp://send?phone=${value}`, errorMsg: 'Unable to open WhatsApp'},
];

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

export default function MediatorOrderDetails({navigation, route}) {
  const {t} = useTranslation();
  const {orderId, orderData: initialOrderData, isAvailable = false} = route.params || {};
  
  // Состояния
  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState(null);
  const [takingOrder, setTakingOrder] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [imageViewerStartIndex, setImageViewerStartIndex] = useState(0);

  // ==================== ЗАГРУЗКА ДАННЫХ ====================

  useEffect(() => {
    if (orderId) {
      loadOrderDetails();
    }
  }, [orderId]);

  const loadOrderDetails = async () => {
    if (!orderId) return;
    
    setLoading(true);
    try {
      const response = await retryApiCall(() => api.orders.ordersDetail(orderId));
      if (response.success) {
        setOrderData(response.result);
      } else {
        notifyError(t('Error'), t('Failed to load order details'));
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error loading order details:', error);
      notifyError(t('Error'), t('Failed to load order details'));
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  // ==================== ДЕЙСТВИЯ ====================

  // Взятие заказа в работу (только для доступных заказов)
  const handleTakeOrder = async () => {
    if (!isAvailable) return;
    
    setTakingOrder(true);
    try {
      const response = await retryApiCall(() => api.mediator.takeOrder(orderId));
      if (response.success) {
        notifySuccess(t('Success'), t('Order taken successfully'));
        // Переход на экран шагов
        navigation.replace('MediatorOrderSteps', {orderId});
      } else {
        notifyError(t('Error'), response.error || t('Failed to take order'));
      }
    } catch (error) {
      console.error('Error taking order:', error);
      notifyError(t('Error'), t('Failed to take order'));
    } finally {
      setTakingOrder(false);
    }
  };

  // Открытие контакта
  const handleContactPress = async (type) => {
    const contact = CONTACT_TYPES.find(c => c.key === type);
    if (!contact || !orderData?.author) return;

    const value = orderData.author[type];
    if (!value) {
      notifyError(t('Error'), t('Contact not available'));
      return;
    }

    let url = '';
    if (contact.getUrl) {
      url = contact.getUrl(value);
    } else if (contact.urlPrefix) {
      url = `${contact.urlPrefix}${value}`;
    }

    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        notifyError(t('Error'), t(contact.errorMsg));
      }
    } catch (error) {
      console.error(`Error opening ${type}:`, error);
      notifyError(t('Error'), t(contact.errorMsg));
    }
  };

  // ==================== УТИЛИТЫ ====================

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

    const backendUrl = config.baseUrl.replace('/api', '');

    if (file.url) {
      if (file.url.startsWith('http')) {
        return file.url;
      } else {
        return file.url.startsWith('/')
          ? `${backendUrl}${file.url}`
          : `${backendUrl}/${file.url}`;
      }
    }

    if (file.path) {
      return `${backendUrl}/storage/${file.path}`;
    }

    return null;
  };

  // Фильтруем файлы
  const imageFiles = orderData?.files?.filter(isImageFile) || [];
  const documentFiles = orderData?.files?.filter(file => !isImageFile(file)) || [];

  // ==================== RENDER ФУНКЦИИ ====================

  // Карусель изображений
  const renderImageCarousel = () => {
    if (imageFiles.length === 0) return null;

    return (
      <View style={{width: '100%', marginBottom: 12}}>
        <ImageCarousel
          images={imageFiles}
          getImageUrl={getImageUrl}
          onImagePress={(images, index) => {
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

  // Детали заказа
  const renderDetailsContent = () => {
    if (!orderData) {
      return null;
    }
    
    const formatDate = dateString => {
      if (!dateString) return '';
      try {
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
      } catch (error) {
        return dateString;
      }
    };

    const statusConfig = getOrderStatus(orderData?.status);
    const statusText = t(statusConfig.translationKey);

    return (
      <>
        {/* Карточка: Статус и Бюджет */}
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

        {/* Карточка: Информация о заказе */}
        <PremiumCard>
          {orderData?.title && <CardTitle title={orderData.title} />}
          
          <CardContent>
            {/* Категории */}
            {(() => {
              // Маппинг ID направления → ключ (как в OrderWorker_Refactored.js)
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
                  iconColor="#3B82F6"
                  textColor="#3B82F6"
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

            {/* Property Details */}
            {(orderData?.housing_type_label || orderData?.total_area || orderData?.ceiling_height) && (
              <View style={localStyles.sectionContainer}>
                <Text style={localStyles.sectionTitle}>{t('Property details')}</Text>
                
                {orderData?.housing_type_label && (
                  <View style={localStyles.propertyRow}>
                    <Ionicons name="home-outline" size={16} color="#6B7280" />
                    <Text style={localStyles.propertyText}>{orderData.housing_type_label}</Text>
                  </View>
                )}
                
                <View style={{flexDirection: 'row', gap: 16}}>
                  {orderData?.total_area && (
                    <View style={localStyles.propertyRow}>
                      <Ionicons name="resize-outline" size={16} color="#6B7280" />
                      <Text style={localStyles.propertyText}>{orderData.total_area} m²</Text>
                    </View>
                  )}
                  {orderData?.ceiling_height && (
                    <View style={localStyles.propertyRow}>
                      <Ionicons name="swap-vertical-outline" size={16} color="#6B7280" />
                      <Text style={localStyles.propertyText}>{orderData.ceiling_height} m</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Schedule & Location */}
            {(orderData?.work_date || orderData?.city || orderData?.address) && (
              <View style={localStyles.sectionContainer}>
                <Text style={localStyles.sectionTitle}>{t('Schedule & Location')}</Text>
                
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

        {/* Файлы */}
        {documentFiles.length > 0 && (
          <PremiumCard>
            <CardTitle title={t('Attachments')} />
            <CardContent>
              <AttachmentsList 
                files={documentFiles} 
                showControls={false}
              />
            </CardContent>
          </PremiumCard>
        )}

        {/* Карточка клиента */}
        {orderData.author && (
          <PremiumCard>
            <CardTitle title={t('Customer')} />
            <CardContent>
              <TouchableOpacity 
                style={localStyles.customerCard}
                activeOpacity={0.7}
                onPress={() => {
                  if (orderData.author.id) {
                    navigation.navigate('CustomerProfile', {
                      customerId: orderData.author.id,
                      customerContacts: {
                        phone: orderData.author.phone,
                        email: orderData.author.email,
                        telegram: orderData.author.telegram,
                        whatsApp: orderData.author.whatsApp,
                        facebook: orderData.author.facebook,
                        viber: orderData.author.viber,
                      },
                    });
                  }
                }}>
                <View style={localStyles.customerInfo}>
                  <View style={localStyles.avatarContainer}>
                    {orderData.author.avatar ? (
                      <Image
                        source={{uri: getAvatarUrl(orderData.author.avatar)}}
                        style={localStyles.avatar}
                      />
                    ) : (
                      <View style={[localStyles.avatar, localStyles.avatarPlaceholder]}>
                        <Text style={localStyles.avatarText}>
                          {orderData.author.name?.charAt(0)?.toUpperCase() || '?'}
                        </Text>
                      </View>
                    )}
                  </View>
                  
                  <View style={{flex: 1}}>
                    <Text style={localStyles.customerName}>
                      {orderData.author.name}
                    </Text>
                    
                    {orderData.author.rating > 0 && (
                      <View style={localStyles.ratingContainer}>
                        <Ionicons name="star" size={16} color="#FFA500" />
                        <Text style={localStyles.ratingText}>
                          {orderData.author.rating.toFixed(1)}
                        </Text>
                        {orderData.author.reviews_count > 0 && (
                          <Text style={localStyles.reviewsCount}>
                            ({orderData.author.reviews_count} {t('reviews')})
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                  
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </View>
              </TouchableOpacity>
            </CardContent>
          </PremiumCard>
        )}
      </>
    );
  };

  // ==================== ОСНОВНОЙ RENDER ====================

  if (loading) {
    return <LoadingComponent />;
  }

  if (!orderData) {
    return (
      <View style={localStyles.centerContainer}>
        <Ionicons name="alert-circle" size={48} color="#EF4444" />
        <Text style={localStyles.errorText}>{t('Order not found')}</Text>
        <TouchableOpacity 
          style={localStyles.retryButton} 
          onPress={() => navigation.goBack()}>
          <Text style={localStyles.retryButtonText}>{t('Go Back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={localStyles.container}>
      <HeaderBack
        action={() => navigation.goBack()}
        title={t('Order Details')}
        center={false}
      />

      <ScrollView
        style={{flex: 1, backgroundColor: '#F9FAFB'}}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: isAvailable ? 100 : 20,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}>
        {renderImageCarousel()}
        {renderDetailsContent()}
      </ScrollView>

      {/* Кнопка "Take as Mediator" (только для доступных заказов) */}
      {isAvailable && (
        <StickyActionBar>
          <ActionButton
            title={t('Take as Mediator')}
            icon="briefcase"
            variant="success"
            size="large"
            fullWidth
            onPress={handleTakeOrder}
            loading={takingOrder}
            disabled={takingOrder}
          />
        </StickyActionBar>
      )}

      {/* Модальное окно просмотра изображений */}
      {imageFiles.length > 0 && (
        <ImageViewerModal
          visible={imageViewerVisible}
          images={imageFiles}
          initialIndex={imageViewerStartIndex}
          getImageUrl={getImageUrl}
          onClose={() => setImageViewerVisible(false)}
        />
      )}
    </View>
  );
}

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
    backgroundColor: '#F9FAFB',
  },
  // Секции внутри карточек
  sectionContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  propertyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  propertyText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  
  // Карточка заказчика
  customerCard: {
    // Стиль обертки для TouchableOpacity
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
});

