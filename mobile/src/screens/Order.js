import React, {useState, useRef} from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Image,
  Animated,
  Modal,
  Alert,
  FlatList,
  Dimensions,
  Linking,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import styles from '../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HeaderBack from '../headers/HeaderBack';
import Text from '../components/Text';
import TextArea from '../components/TextArea';
import AttachmentsList from '../components/AttachmentsList';
import ExecutorReviewModal from '../Modals/ExecutorReviewModal';
import useOrder from '../hooks/useOrder';
import {formatPrice} from '../utils/orderUtils';
import {getWorkDirectionName, getWorkTypeName} from '../utils/workTranslations';
import config, {getAvatarUrl} from '../config';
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
  CounterBadge,
  MetaItem,
  PriceDisplay,
  ImageCarousel,
  ImageViewerModal,
  ResponseCard,
  MediatorResponseCard,
  EmptyState,
} from '../components/premium';

export default function Order({navigation, route}) {
  const {orderId} = route.params || {};
  const {t} = useTranslation();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [imageViewerStartIndex, setImageViewerStartIndex] = useState(0);

  // Функция для форматирования даты в YYYY-MM-DD
  const formatDate = dateString => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (error) {
      return dateString; // Возвращаем исходную строку если не удалось распарсить
    }
  };

  const {
    orderData,
    activeTab,
    setActiveTab,
    loading,
    menuVisible,
    menuAnimation,
    reviewModalVisible,
    rating,
    setRating,
    reviewText,
    setReviewText,
    orderStatuses,
    sendContacts,
    choosePerformer,
    rejectResponse,
    changePerformer,
    rejectPerformer,
    acceptOrder,
    rejectOrder,
    archiveOrderByCustomer,
    returnToSearch,
    completeOrderSuccess,
    completeOrderWithIssues,
    cancelOrder,
    completeOrderByCustomer,
    submitReview,
    closeReviewModal,
    executorReviewModalVisible,
    submitExecutorReview,
    closeExecutorReviewModal,
    openExecutorReviewModal,
    showMenu,
    hideMenu,
    viewFile,
    downloadFile,
    canReviewExecutor,
  } = useOrder(navigation, orderId);

  const getStatusInfo = status => {
    // Определяем цвет и текст статуса (соответствует backend enum)
    switch (status) {
      case 0: // SearchExecutor
        return {
          color: '#34C759',
          backgroundColor: '#E8F5E8',
          text: t('Searching for performer'),
        };
      case 1: // Cancelled
        return {
          color: '#8E8E93',
          backgroundColor: '#F2F2F7',
          text: t('Cancelled'),
        };
      case 2: // SelectingExecutor
        return {
          color: '#FF9500',
          backgroundColor: '#FFF3E0',
          text: t('Selecting executor'),
        };
      case 3: // ExecutorSelected
        return {
          color: '#007AFF',
          backgroundColor: '#E3F2FD',
          text: t('Executor selected'),
        };
      case 4: // InWork
        return {
          color: '#5856D6',
          backgroundColor: '#F3F2FF',
          text: t('In work'),
        };
      case 5: // AwaitingConfirmation
        return {
          color: '#FF9500',
          backgroundColor: '#FFF3E0',
          text: t('Awaiting confirmation'),
        };
      case 6: // Rejected
        return {
          color: '#FF3B30',
          backgroundColor: '#FFEBEE',
          text: t('Rejected'),
        };
      case 7: // Closed
        return {
          color: '#34C759',
          backgroundColor: '#E8F5E8',
          text: t('Completed'),
        };
      case 8: // Completed (если используется)
        return {
          color: '#34C759',
          backgroundColor: '#E8F5E8',
          text: t('Completed'),
        };
      // Статусы посредника
      case 10: // MediatorStep1
        return {
          color: '#55A3FF',
          backgroundColor: '#E3F2FD',
          text: t('Mediator: Clarifying details'),
        };
      case 11: // MediatorStep2
        return {
          color: '#FD79A8',
          backgroundColor: '#FCE4EC',
          text: t('Mediator: Executor search'),
        };
      case 12: // MediatorStep3
        return {
          color: '#FDCB6E',
          backgroundColor: '#FFF8E1',
          text: t('Mediator: Project execution'),
        };
      case 13: // MediatorArchived
        return {
          color: '#636E72',
          backgroundColor: '#F5F5F5',
          text: t('Mediator: Archived'),
        };
      default:
        return {
          color: '#8E8E93',
          backgroundColor: '#F2F2F7',
          text: t('Unknown'),
        };
    }
  };

  // Helper функции для строгого делового стиля
  const getStatusColor = status => {
    const colors = {
      0: '#6B7280', // SearchExecutor (Серый)
      2: '#6B7280', // SelectingExecutor (Серый)
      3: '#3B82F6', // ExecutorSelected (Синий)
      4: '#3B82F6', // InWork (Синий)
      5: '#3B82F6', // AwaitingConfirmation (Синий)
      7: '#10B981', // Closed (Зеленый)
      8: '#10B981', // Completed (Зеленый)
      1: '#EF4444', // Cancelled (Красный)
      6: '#EF4444', // Rejected (Красный)
      10: '#3B82F6', // Mediator steps (Синий)
      11: '#3B82F6', // Mediator steps (Синий)
      12: '#3B82F6', // Mediator steps (Синий)
      13: '#9CA3AF', // MediatorArchived (Серый)
    };
    return colors[status] || '#6B7280';
  };

  const getStatusBg = status => {
    const bgs = {
      0: '#F3F4F6', // SearchExecutor (Светло-серый)
      2: '#F3F4F6', // SelectingExecutor (Светло-серый)
      3: '#EFF6FF', // ExecutorSelected (Светло-синий)
      4: '#EFF6FF', // InWork (Светло-синий)
      5: '#EFF6FF', // AwaitingConfirmation (Светло-синий)
      7: '#F0FDF4', // Closed (Светло-зеленый)
      8: '#F0FDF4', // Completed (Светло-зеленый)
      1: '#FEF2F2', // Cancelled (Светло-красный)
      6: '#FEF2F2', // Rejected (Светло-красный)
      10: '#EFF6FF', // Mediator steps (Светло-синий)
      11: '#EFF6FF', // Mediator steps (Светло-синий)
      12: '#EFF6FF', // Mediator steps (Светло-синий)
      13: '#F9FAFB', // MediatorArchived (Светло-серый)
    };
    return bgs[status] || '#F3F4F6';
  };

  // Стили для премиум дизайна
  const detailsStyles = {
    sectionTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: '#1F2937',
      marginBottom: 8,
    },
    dataCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    fieldLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: '#6B7280',
      marginBottom: 6,
    },
    fieldValue: {
      fontSize: 15,
      fontWeight: '600',
      color: '#111827',
    },
    fieldValueLarge: {
      fontSize: 15,
      fontWeight: '500',
      color: '#111827',
      lineHeight: 22,
    },
  };

  const statusInfo = getStatusInfo(orderData?.status);

  // Получение ширины экрана
  const screenWidth = Dimensions.get('window').width;

  // Функция для определения, является ли файл изображением
  const isImageFile = file => {
    if (!file) return false;

    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];

    // Проверяем по расширению из path или name
    let extension = '';
    if (file.path) {
      extension = file.path.toLowerCase().split('.').pop()?.split('?')[0] || '';
    } else if (file.name) {
      extension = file.name.toLowerCase().split('.').pop() || '';
    }

    return imageExtensions.includes(extension);
  };

  // Получаем URL изображения с правильным базовым URL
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

  // Фильтруем изображения
  const imageFiles = orderData?.files?.filter(isImageFile) || [];
  const documentFiles =
    orderData?.files?.filter(file => !isImageFile(file)) || [];

  const renderDetails = () => {
    // Фильтруем изображения для карусели
    const getImageUrl = file => {
      if (!file) return null;
      if (file.uri) return file.uri;
      const backendUrl = config.baseUrl.replace('/api', '');
      if (file.url) {
        if (file.url.startsWith('http')) return file.url;
        return file.url.startsWith('/')
          ? `${backendUrl}${file.url}`
          : `${backendUrl}/${file.url}`;
      }
      if (file.path) return `${backendUrl}/storage/${file.path}`;
      return null;
    };

    // Используем единую систему статусов из конфигурации

    return (
      <>
        {/* Карусель изображений */}
        {imageFiles.length > 0 && (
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
        )}

        {/* Карточка статуса и бюджета */}
        <PremiumCard>
          <CardHeader
            leftContent={
              <StatusBadge
                text={statusInfo.text}
                gradient={getOrderStatus(orderData?.status).gradient}
                icon={getOrderStatus(orderData?.status).icon}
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

        {/* Блок откликов (если есть) */}
        {(() => {
          const responses = orderData?.responses || [];
          const activeResponses = responses.filter(r => r.status !== 1);
          const responsesCount = activeResponses.length;
          const shouldShowResponses = ![4, 5, 7, 8].includes(orderData?.status);
          
          return responsesCount > 0 && shouldShowResponses ? (
            <PremiumCard onPress={() => setActiveTab('responses')}>
              <CardContent style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1}}>
                  <CounterBadge count={responsesCount} icon="people" active={true} />
                  <Text style={{fontSize: 14, fontWeight: '600', color: '#111827', flex: 1}}>
                    {t('New responses from executors')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#6B7280" />
              </CardContent>
            </PremiumCard>
          ) : null;
        })()}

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

        {/* Блок с информацией об исполнителе */}
        {renderExecutorCard()}

        {/* Блок с контактами исполнителя */}
        {renderExecutorContactsBlock()}
      </>
    );
  };

  const renderExecutorCard = () => {
    if (!orderData?.selectedPerformer) return null;

    const executor = orderData.selectedPerformer;
    const executorName = executor.name || t('Executor');

    return (
      <PremiumCard
        onPress={() => {
          if (executor.id) {
            navigation.navigate('WorkerProfile', {
              executorId: executor.id,
              fromOrder: true,
              orderId: orderId,
            });
          }
        }}>
        <CardTitle title={t('Executor')} />
        
        <CardContent>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            {/* Аватар */}
            {executor.avatar ? (
              <Image
                source={{uri: getAvatarUrl(executor.avatar)}}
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
                {executorName}
              </Text>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4}}>
                <Ionicons name="star" size={14} color="#FDB022" />
                <Text style={{fontSize: 14, fontWeight: '600', color: '#111827'}}>
                  {executor.average_rating || executor.rating || '5.0'}
                </Text>
                <Text style={{fontSize: 13, color: '#9CA3AF'}}>
                  ({executor.reviews_count || 0})
                </Text>
              </View>
            </View>

            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </View>
        </CardContent>

        {/* Кнопка связаться */}
        {executor.phone && (
          <CardFooter
            buttonText={t('Contact executor')}
            onButtonPress={() => Linking.openURL(`tel:${executor.phone}`)}
            buttonIcon="call"
          />
        )}
      </PremiumCard>
    );
  };

  const renderExecutorContactsBlock = () => {
    if (!orderData?.selectedPerformer || orderData?.status < 3) return null;

    // Проверяем что контакты были отправлены заказчиком
    const selectedResponse = orderData?.responses?.find(
      response => response.executor?.id === orderData.selectedPerformer.id,
    );

    if (!selectedResponse || selectedResponse.status < 2) {
      return null; // Контакты еще не обменены
    }

    // Получаем контакты исполнителя из additional.executor_contacts
    const contacts = orderData?.additional?.executor_contacts;

    if (!contacts) return null;

    const contactsData = {
      phone: contacts?.phone || '',
      email: contacts?.email || '',
      telegram: contacts?.telegram || '',
      whatsapp: contacts?.whatsApp || '',
      facebook: contacts?.facebook || '',
      viber: contacts?.viber || '',
    };

    // Фильтруем только заполненные контакты
    const availableContacts = Object.entries(contactsData).filter(
      ([key, value]) => value && value.trim() !== '',
    );

    if (availableContacts.length === 0) return null;

    // Иконки и названия для контактов
    const getContactIcon = type => {
      const icons = {
        phone: 'call',
        email: 'mail',
        telegram: 'send',
        whatsapp: 'logo-whatsapp',
        facebook: 'logo-facebook',
        viber: 'chatbox',
      };
      return icons[type] || 'person';
    };

    const getContactLabel = type => {
      const labels = {
        phone: t('Phone'),
        email: t('Email'),
        telegram: t('Telegram'),
        whatsapp: t('WhatsApp'),
        facebook: t('Facebook'),
        viber: t('Viber'),
      };
      return labels[type] || type;
    };

    return (
      <PremiumCard>
        <CardTitle title={t('Executor contact')} />
        <CardContent style={{gap: 0}}>
          {availableContacts.map(([type, value], index) => (
            <TouchableOpacity
              key={type}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 12,
                borderTopWidth: index > 0 ? 1 : 0,
                borderTopColor: '#F3F4F6',
              }}
              onPress={() => openLink(type, value)}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#EFF6FF',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <Ionicons
                  name={getContactIcon(type)}
                  size={20}
                  color={styles.colors.primary}
                />
              </View>
              <View style={{flex: 1}}>
                <Text style={{fontSize: 13, fontWeight: '600', color: '#6B7280'}}>
                  {getContactLabel(type)}
                </Text>
                <Text style={{fontSize: 14, fontWeight: '500', color: '#111827', marginTop: 2}}>
                  {value}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
        </CardContent>
      </PremiumCard>
    );
  };

  const renderResponses = () => {
    const responses = orderData?.responses || [];
    const orderStatus = orderData?.status;

    // Скрываем responses если заказ в работе, завершен или ожидает подтверждения
    // Статусы: 4 - InWork, 5 - AwaitingConfirmation, 7 - Closed, 8 - Completed
    const shouldHideResponses = [4, 5, 7, 8].includes(orderStatus);

    if (shouldHideResponses) {
      return null; // Не отображаем responses
    }

    // Фильтруем отклоненные отклики (статус 1) из счетчика
    const activeResponses = responses.filter(response => response.status !== 1);

    if (responses.length === 0) {
      return (
        <EmptyState
          icon="people-outline"
          iconSize={64}
          iconColor="#9CA3AF"
          title={t('No responses yet')}
          message={t('Executor responses to your order will appear here')}
        />
      );
    }

    return (
      <View style={{width: '100%', gap: 12}}>
        {responses.map((response, index) => {
          const executor = response.executor || response.user || {};
          const userType = executor.type || 0; // 0 = executor, 2 = mediator
          
          // Логирование для отладки
          console.log('Response card data:', {
            responseId: response.id,
            executorId: executor.id,
            executorType: executor.type,
            userType,
            hasExecutor: !!response.executor,
            hasUser: !!response.user,
            fullExecutor: executor,
          });
          
          // Используем MediatorResponseCard для медиаторов, ResponseCard для обычных исполнителей
          const CardComponent = userType === 2 ? MediatorResponseCard : ResponseCard;
          
          // Обработчик клика с проверкой валидности executorId
          // Для медиаторов (type === 2) не открываем профиль
          const handleExecutorPress = userType === 2 ? undefined : () => {
            // Проверка наличия валидного executorId
            if (!executor.id || !Number(executor.id)) {
              console.warn('Cannot navigate to WorkerProfile: invalid executor.id', {
                responseId: response.id,
                executor,
              });
              Alert.alert(
                t('Error'),
                t('Cannot view profile: executor data is missing')
              );
              return;
            }

            console.log('Navigating to WorkerProfile with:', {
              executorId: executor.id,
              responseStatus: response.status,
              fromOrder: true,
              orderId: orderId,
              responseId: response.id,
            });

            navigation.navigate('WorkerProfile', {
              executorId: executor.id,
              responseStatus: response.status,
              fromOrder: true,
              orderId: orderId,
              responseId: response.id,
            });
          };
          
          return (
            <CardComponent
              key={response.id}
              executor={executor}
              response={response}
              index={index}
              onPress={handleExecutorPress}
              onSendContacts={() => sendContacts(response.id)}
              onReject={() => rejectResponse(response.id)}
              onSelectPerformer={() => choosePerformer(response.id)}
              getAvatarUrl={getAvatarUrl}
              t={t}
            />
          );
        })}
      </View>
    );
  };


  const renderMenu = () => (
      <Modal
        transparent
        visible={menuVisible}
        animationType="none"
        onRequestClose={hideMenu}>
        <TouchableOpacity
          activeOpacity={1}
          style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'}}
          onPress={hideMenu}>
          <Animated.View
            style={{
              position: 'absolute',
              top: 60,
              right: 15,
              backgroundColor: styles.colors.white,
              borderRadius: 8,
              padding: 10,
              shadowColor: '#000',
              shadowOffset: {width: 0, height: 2},
              shadowOpacity: 0.25,
              shadowRadius: 3.84,
              elevation: 5,
              transform: [
                {
                  translateY: menuAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
                {
                  scale: menuAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
              opacity: menuAnimation,
            }}>
              <TouchableOpacity
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 20,
              opacity: orderData?.status > 2 ? 0.5 : 1,
                }}
                onPress={() => {
              if (
                orderData?.status === 0 ||
                orderData?.status === 1 ||
                orderData?.status === 2
              ) {
                  hideMenu();
                  navigation.navigate('OrderEdit', {orderId: orderData?.id});
              }
                }}>
                <Text style={{fontSize: 16, color: styles.colors.black}}>
                  {t('Edit order')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 20,
              opacity:
                orderData?.status === 4 ||
                orderData?.status === 5 ||
                orderData?.status === 6 ||
                orderData?.status === 7
                  ? 0.5
                  : 1,
                }}
                onPress={() => {
              if (
                orderData?.status !== 4 &&
                orderData?.status !== 5 &&
                orderData?.status !== 6 &&
                orderData?.status !== 7
              ) {
                  hideMenu();
                  cancelOrder();
              }
                }}>
                <Text style={{fontSize: 16, color: styles.colors.red}}>
                  {t('Cancel order')}
                </Text>
              </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    );

  const renderExecutorContacts = () => {
    if (!orderData?.selectedPerformer || orderData?.status < 3) return null;

    // Проверяем что контакты были отправлены заказчиком (status >= 2 - ContactReceived)
    // и исполнитель отправил свои контакты (status >= 3 - ContactOpenedByExecutor)
    const selectedResponse = orderData?.responses?.find(
      response => response.executor_id === orderData.selectedPerformer.id,
    );

    if (!selectedResponse || selectedResponse.status < 3) {
      return null; // Исполнитель еще не отправил свои контакты
    }

    // Получаем контакты исполнителя из additional.executor_contacts
    const contacts = orderData?.additional?.executor_contacts;
    const performer = orderData.selectedPerformer;

    console.log('Order: renderExecutorContacts', {
      performer,
      contacts,
      status: orderData.status,
    });

    const contactsData = {
      phone: contacts?.phone || '',
      email: contacts?.email || '',
      telegram: contacts?.telegram || '',
      whatsapp: contacts?.whatsApp || '',
      facebook: contacts?.facebook || '',
      viber: contacts?.viber || '',
    };

    // Фильтруем только заполненные контакты
    const availableContacts = Object.entries(contactsData).filter(
      ([key, value]) => value && value.trim() !== '',
    );

    if (availableContacts.length === 0) return null;

    return (
      <View style={{paddingHorizontal: 16, paddingBottom: 100}}>
        <Text
          style={{
            fontFamily: 'Inter',
            fontWeight: '500',
            fontSize: 16,
            color: '#323232',
            marginBottom: 12,
          }}>
          {t('Executor contact')}
        </Text>

        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 8,
            padding: 16,
            shadowColor: '#D4D4D4',
            shadowOffset: {width: 0, height: 4},
            shadowOpacity: 0.25,
            shadowRadius: 16.9,
            elevation: 8,
          }}>
          {availableContacts.map(([type, value]) => {
            let iconName = 'call';
            let onPress = () => {};

            switch (type) {
              case 'phone':
                iconName = 'call';
                onPress = () => Linking.openURL(`tel:${value}`);
                break;
              case 'email':
                iconName = 'mail';
                onPress = () => Linking.openURL(`mailto:${value}`);
                break;
              case 'telegram':
                iconName = 'paper-plane';
                onPress = () => {
                  const telegram = value.replace('@', '');
                  Linking.openURL(`https://t.me/${telegram}`);
                };
                break;
              case 'whatsapp':
                iconName = 'logo-whatsapp';
                onPress = () => {
                  const whatsapp = value.replace(/\D/g, '');
                  Linking.openURL(`https://wa.me/${whatsapp}`);
                };
                break;
              case 'facebook':
                iconName = 'logo-facebook';
                onPress = () => {
                  const facebook = value.startsWith('http')
                    ? value
                    : `https://facebook.com/${value}`;
                  Linking.openURL(facebook);
                };
                break;
              case 'viber':
                iconName = 'chatbubble';
                onPress = () => {
                  const viber = value.replace(/\D/g, '');
                  Linking.openURL(`viber://chat?number=${viber}`);
                };
                break;
            }

            return (
              <TouchableOpacity
                key={type}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth:
                    availableContacts[availableContacts.length - 1][0] === type
                      ? 0
                      : 1,
                  borderBottomColor: '#F0F0F0',
                }}
                onPress={onPress}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#E7EFFF',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 12,
                  }}>
                  <Ionicons name={iconName} size={20} color="#3579F5" />
                </View>
                <View style={{flex: 1}}>
                  <Text
                    style={{
                      fontFamily: 'Inter',
                      fontWeight: '500',
                      fontSize: 14,
                      color: '#323232',
                      marginBottom: 2,
                    }}>
                    {t(type.charAt(0).toUpperCase() + type.slice(1))}
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Inter',
                      fontWeight: '400',
                      fontSize: 14,
                      color: '#8A94A0',
                    }}>
                    {type === 'telegram' ? `@${value.replace('@', '')}` : value}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#8A94A0" />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderPerformerPanel = () => {
    const hasExecutor = orderData?.executor_id || orderData?.selectedPerformer;
    if (orderData?.status === 1 || orderData?.status === 0 || !hasExecutor)
      return null;

    return (
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: styles.colors.white,
          padding: 15,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: -2},
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        }}>
        {orderData?.status === 2 && (
          <TouchableOpacity
            style={{
              width: '100%',
              padding: 10,
              backgroundColor: styles.colors.primary,
              borderRadius: 8,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: styles.colors.primary,
            }}
            onPress={changePerformer}>
            <Text style={{color: styles.colors.white, fontWeight: '500'}}>
              {t('Choose another performer')}
            </Text>
          </TouchableOpacity>
        )}
        {orderData?.status === 3 && (
          <TouchableOpacity
            style={{
              width: '100%',
              padding: 10,
              backgroundColor: styles.colors.white,
              borderRadius: 8,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: styles.colors.red,
            }}
            onPress={rejectPerformer}>
            <Text style={{color: styles.colors.red, fontWeight: '500'}}>
              {t('Reject performer')}
            </Text>
          </TouchableOpacity>
        )}

        {orderData?.status === 4 && (
          <View style={{gap: 16}}>
            {/* Информационный дисклеймер */}
            <View
              style={{
                backgroundColor: '#EFF6FF',
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: '#BFDBFE',
                flexDirection: 'row',
                gap: 12,
                alignItems: 'flex-start',
              }}>
              <Ionicons
                name="information-circle"
                size={24}
                color="#3B82F6"
                style={{marginTop: 2}}
              />
              <Text
                style={{
                  fontSize: 14,
                  color: '#1E40AF',
                  flex: 1,
                  lineHeight: 20,
                  fontWeight: '500',
                }}>
                {t('Executor is working on order, complete it and rate the executor when ready')}
              </Text>
            </View>

            {/* Кнопка "Завершить неуспешно" */}
            <View style={{gap: 8}}>
              <TouchableOpacity
                style={{
                  width: '100%',
                  padding: 14,
                  backgroundColor: '#EF4444',
                  borderRadius: 12,
                  alignItems: 'center',
                  shadowColor: '#EF4444',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 4,
                }}
                onPress={rejectOrder}>
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontWeight: '600',
                    fontSize: 16,
                  }}>
                  {t('Complete unsuccessfully')}
                </Text>
              </TouchableOpacity>
              <Text
                style={{
                  fontSize: 13,
                  color: '#9CA3AF',
                  textAlign: 'center',
                  fontStyle: 'italic',
                }}>
                {t('Work not fully completed')}
              </Text>
            </View>

            {/* Кнопка "Завершить успешно" */}
            <View style={{gap: 8}}>
              <TouchableOpacity
                style={{
                  width: '100%',
                  padding: 14,
                  backgroundColor: '#10B981',
                  borderRadius: 12,
                  alignItems: 'center',
                  shadowColor: '#10B981',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 4,
                }}
                onPress={acceptOrder}>
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontWeight: '600',
                    fontSize: 16,
                  }}>
                  {t('Complete successfully')}
                </Text>
              </TouchableOpacity>
              <Text
                style={{
                  fontSize: 13,
                  color: '#9CA3AF',
                  textAlign: 'center',
                  fontStyle: 'italic',
                }}>
                {t('Work completed correctly')}
              </Text>
            </View>
          </View>
        )}

        {orderData?.status === 5 && (
          <View>
            {/* Если исполнитель завершил, а заказчик нет - показываем Accept/Reject */}
            {orderData?.completed_by_executor &&
              !orderData?.completed_by_customer && (
                <View style={{gap: 16}}>
                  {/* Информационный дисклеймер */}
                  <View
                    style={{
                      backgroundColor: '#FEF3C7',
                      borderRadius: 12,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: '#FDE68A',
                      flexDirection: 'row',
                      gap: 12,
                      alignItems: 'flex-start',
                    }}>
                    <Ionicons
                      name="information-circle"
                      size={24}
                      color="#F59E0B"
                      style={{marginTop: 2}}
                    />
                    <Text
                      style={{
                        fontSize: 14,
                        color: '#92400E',
                        flex: 1,
                        lineHeight: 20,
                        fontWeight: '500',
                      }}>
                      {t('The executor has marked the order as completed. Please rate the executor.')}
                    </Text>
                  </View>

                  {/* 🔥 НОВАЯ ЛОГИКА: Показываем ОДНУ кнопку "Оставить отзыв" */}
                  {canReviewExecutor && (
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
                      onPress={openExecutorReviewModal}
                      activeOpacity={0.8}>
                      <Text
                        style={{
                          color: '#FFFFFF',
                          fontWeight: '600',
                          fontSize: 16,
                        }}>
                        {t('Rate the executor')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

            {/* Если заказчик завершил, а исполнитель нет - показываем кнопку архивирования */}
            {orderData?.completed_by_customer &&
              !orderData?.completed_by_executor && (
                <View style={{alignItems: 'center'}}>
                  <Text
                    style={{
                      fontSize: 14,
                      color: styles.colors.black,
                      textAlign: 'center',
                      marginBottom: 12,
                    }}>
                    {t('Waiting for executor confirmation')}
                  </Text>
                  {!orderData?.customer_archived && !canReviewExecutor && (
                    <TouchableOpacity
                      style={{
                        width: '100%',
                        padding: 10,
                        backgroundColor: 'transparent',
                        borderRadius: 8,
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: styles.colors.gray,
                      }}
                      onPress={archiveOrderByCustomer}>
                      <Text
                        style={{
                          color: styles.colors.gray,
                          fontWeight: '500',
                          fontSize: 14,
                        }}>
                        {t('Move to Archive')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
          </View>
        )}
      </View>
    );
  };

  const renderReviewModal = () => {
    return (
      <Modal transparent visible={reviewModalVisible} animationType="slide">
        <TouchableOpacity
          activeOpacity={1}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
          }}
          onPress={closeReviewModal}>
          <TouchableOpacity
            activeOpacity={1}
            style={{
              width: '90%',
              backgroundColor: styles.colors.white,
              borderRadius: 16,
              padding: 24,
              alignItems: 'center',
            }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: '500',
                color: styles.colors.black,
                marginBottom: 12,
                textAlign: 'center',
              }}>
              {t('Order successfully closed!')}
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: styles.colors.gray,
                marginBottom: 24,
                textAlign: 'center',
              }}>
              {t('Please rate the performer and leave a review')}
            </Text>

            {/* Карточка исполнителя */}
            <View
              style={{
                width: '100%',
                padding: 20,
                backgroundColor: styles.colors.white,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: styles.colors.border,
                marginBottom: 32,
              }}>
              <View style={{flexDirection: 'row', alignItems: 'center'}}>
                {orderData?.selectedPerformer?.avatar ? (
                  <Image
                    source={{
                      uri: getAvatarUrl(orderData.selectedPerformer.avatar),
                    }}
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      marginRight: 12,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: '#CCCCCC',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                    <Ionicons
                      name="person"
                      size={24}
                      color={styles.colors.white}
                    />
                  </View>
                )}
                <View>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: styles.colors.black,
                    }}>
                    {orderData?.selectedPerformer?.name ||
                      t('Loading performer data...')}
                  </Text>
                  <Text style={{fontSize: 14, color: styles.colors.gray}}>
                    {t('Orders')}: {orderData?.selectedPerformer?.orders || 0}
                  </Text>
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    {[...Array(5)].map((_, i) => (
                      <Ionicons
                        key={i}
                        name={
                          i <
                          Math.floor(orderData?.selectedPerformer?.rating || 0)
                            ? 'star'
                            : 'star-outline'
                        }
                        size={16}
                        color={styles.colors.yellow}
                      />
                    ))}
                    <Text
                      style={{
                        fontSize: 14,
                        color: styles.colors.gray,
                        marginLeft: 5,
                      }}>
                      ({orderData?.selectedPerformer?.reviews_count || 0})
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Оценка звездами */}
            <View
              style={{
                flexDirection: 'row',
                marginBottom: 32,
                justifyContent: 'center',
              }}>
              {[...Array(5)].map((_, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => setRating(i + 1)}
                  style={{padding: 8}}>
                  <Ionicons
                    name={i < rating ? 'star' : 'star-outline'}
                    size={32}
                    color={styles.colors.yellow}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Поле ввода отзыва */}
            <TextArea
              value={reviewText}
              onChange={setReviewText}
              placeholder={t('Your review')}
              size="md"
              width="100%"
            />

            <View style={{height: 16}} />

            {/* Кнопка отправить */}
            <TouchableOpacity
              style={{
                width: '100%',
                paddingVertical: 18,
                paddingHorizontal: 24,
                backgroundColor:
                  rating > 0 ? styles.colors.primary : styles.colors.gray,
                borderRadius: 12,
                alignItems: 'center',
                opacity: rating > 0 ? 1 : 0.6,
              }}
              onPress={submitReview}
              disabled={rating === 0}>
              <Text
                style={{
                  color: styles.colors.white,
                  fontWeight: '600',
                  fontSize: 16,
                }}>
                {t('Submit')}
              </Text>
            </TouchableOpacity>

            {/* Подсказка об обязательности рейтинга */}
            {rating === 0 && (
              <Text
                style={{
                  fontSize: 12,
                  color: styles.colors.gray,
                  textAlign: 'center',
                  marginTop: 16,
                }}>
                {t('Please rate the performer to continue')}
              </Text>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  };

  if (loading || !orderData) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <Text>{t('Loading...')}</Text>
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor: '#F9FAFB',
      }}>
      <HeaderBack
        action={() => navigation.goBack()}
        title={orderData?.title || t('Order Details')}
        menu
        menuAction={showMenu}
      />
      <ScrollView
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#F9FAFB',
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 400, // Увеличен для новой абсолютно позиционированной панели с двумя кнопками и дисклеймером
          gap: 12,
        }}>
        {/* Tabs - всегда показываем вкладки (кроме определенных статусов) */}
        {(() => {
          const orderStatus = orderData?.status;
          const shouldHideResponses = [4, 5, 7, 8].includes(orderStatus);
          
          // Вкладки скрываем только для определенных статусов
          if (shouldHideResponses) {
            return null;
          }

          const responsesCount = orderData?.responses?.filter(r => r.status !== 1).length || 0;

          return (
            <PremiumCard>
              <CardContent style={{padding: 4}}>
                <View style={{flexDirection: 'row', gap: 8}}>
                  <TouchableOpacity
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      justifyContent: 'center',
                      alignItems: 'center',
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      backgroundColor: activeTab === 'details' ? styles.colors.primary : 'transparent',
                      borderRadius: 8,
                    }}
                    onPress={() => setActiveTab('details')}>
                    <Text
                      style={{
                        fontWeight: '600',
                        fontSize: 14,
                        color: activeTab === 'details' ? '#FFFFFF' : '#6B7280',
                      }}>
                      {t('Details')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      justifyContent: 'center',
                      alignItems: 'center',
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      backgroundColor: activeTab === 'responses' ? styles.colors.primary : 'transparent',
                      borderRadius: 8,
                      gap: 6,
                    }}
                    onPress={() => setActiveTab('responses')}>
                    <Text
                      style={{
                        fontWeight: '600',
                        fontSize: 14,
                        color: activeTab === 'responses' ? '#FFFFFF' : '#6B7280',
                      }}>
                      {t('Responses')}
                    </Text>
                    {responsesCount > 0 && (
                      <View
                        style={{
                          backgroundColor: activeTab === 'responses' ? '#FFFFFF' : '#EF4444',
                          borderRadius: 10,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          minWidth: 20,
                          alignItems: 'center',
                        }}>
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: activeTab === 'responses' ? styles.colors.primary : '#FFFFFF',
                          }}>
                          {responsesCount}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              </CardContent>
            </PremiumCard>
          );
        })()}

        {/* Контент */}
        {activeTab === 'details' ? renderDetails() : renderResponses()}
      </ScrollView>
      {renderMenu()}
      {renderPerformerPanel()}
      {renderReviewModal()}

      {/* Модальное окно для отзыва об исполнителе */}
      <ExecutorReviewModal
        visible={executorReviewModalVisible}
        onClose={closeExecutorReviewModal}
        executorData={orderData?.executor}
        orderData={orderData}
        onSubmit={submitExecutorReview}
      />

      {/* Модальное окно для просмотра изображений */}
      <ImageViewerModal
        visible={imageViewerVisible}
        images={imageFiles}
        initialIndex={imageViewerStartIndex}
        getImageUrl={getImageUrl}
        onClose={() => setImageViewerVisible(false)}
      />
    </View>
  );
}
