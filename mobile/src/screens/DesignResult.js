import React, {useState} from 'react';
import {
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Share,
  Alert,
  Modal,
  Platform,
  PermissionsAndroid,
  Linking,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useTranslation} from 'react-i18next';
import {useEffect} from 'react';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {api, retryApiCall} from '../services';
import RNFS from 'react-native-fs';
import Text from '../components/Text';
import HeaderBack from '../headers/HeaderBack';

import styles from '../styles';
import {LoadingComponent} from './Loading';
import {
  PremiumCard,
  CardTitle,
  CardContent,
  ActionButton,
  EmptyState,
  ImageCarousel,
  ImageViewerModal,
} from '../components/premium';

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

export default function DesignResult({navigation, route}) {
  const {t} = useTranslation();
  const {designData: initialDesignData, generationId} = route?.params || {};
  const [designData, setDesignData] = useState(initialDesignData);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLoadingImages, setIsLoadingImages] = useState(false);

  // Polling для изображений
  useEffect(() => {
    if (
      generationId &&
      (!designData?.images || designData.images.length === 0)
    ) {
      setIsLoadingImages(true);
      startImagePolling();
    }
  }, [generationId]);

  const startImagePolling = () => {
    const pollImages = async () => {
      try {
        const response = await retryApiCall(() =>
          api.design.getGenerationStatus(generationId),
        );

        if (response.success) {
          if (response.status === 'completed' && response.images?.length > 0) {
            setDesignData(prev => ({
              ...prev,
              images: response.images,
            }));
            setIsLoadingImages(false);
            return true;
          } else if (response.status === 'failed') {
            setIsLoadingImages(false);
            return true;
          }
        }
        return false;
      } catch (error) {
        console.error('Polling error:', error);
        return false;
      }
    };

    // Первая проверка
    pollImages().then(shouldStop => {
      if (!shouldStop) {
        const intervalId = setInterval(async () => {
          const shouldStop = await pollImages();
          if (shouldStop) {
            clearInterval(intervalId);
          }
        }, 3000);

        setTimeout(() => {
          clearInterval(intervalId);
          setIsLoadingImages(false);
        }, 300000);
      }
    });
  };

  const goBack = () => {
    navigation.goBack();
  };

  // Функция для сохранения изображения
  const saveImageToGallery = async (imageUrl, filename) => {
    try {
      // Создаем путь для сохранения
      const timestamp = new Date().getTime();
      const extension = imageUrl.split('.').pop() || 'jpg';
      const fileName = `${filename}_${timestamp}.${extension}`;

      let downloadPath;

      if (Platform.OS === 'android') {
        // Запрос разрешений для Android
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: t('Storage Permission'),
            message: t('App needs access to storage to save images'),
            buttonNeutral: t('Ask Me Later'),
            buttonNegative: t('Cancel'),
            buttonPositive: t('OK'),
          },
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(t('Error'), t('Storage permission denied'));
          return;
        }

        downloadPath = `${RNFS.DownloadDirectoryPath}/${fileName}`;
      } else {
        downloadPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      }

      // Скачиваем изображение
      const downloadResult = await RNFS.downloadFile({
        fromUrl: imageUrl,
        toFile: downloadPath,
      }).promise;

      if (downloadResult.statusCode === 200) {
        Alert.alert(
          t('Success'),
          Platform.OS === 'android'
            ? t('Image saved to Downloads folder')
            : t('Image saved to app documents'),
          [
            {
              text: t('OK'),
              onPress: () => {},
            },
            Platform.OS === 'android'
              ? {
                  text: t('Open Downloads'),
                  onPress: () => {
                    // Открываем папку Downloads на Android
                    Linking.openURL(
                      'content://com.android.externalstorage.documents/document/primary%3ADownload',
                    );
                  },
                }
              : null,
          ].filter(Boolean),
        );
      } else {
        throw new Error('Download failed');
      }
    } catch (error) {
      console.error('Error saving image:', error);
      Alert.alert(t('Error'), t('Failed to save image'));
    }
  };

  // Функция для поделиться дизайном
  const shareDesign = async () => {
    try {
      const shareContent = {
        message: `${t('Check out this design')}:\n\n${
          designData?.design?.summary || designData?.raw_response || ''
        }`,
      };
      await Share.share(shareContent);
    } catch (error) {
      console.error('Error sharing design:', error);
    }
  };

  // Открытие просмотрщика изображений
  const openImageViewer = index => {
    setSelectedImageIndex(index);
    setImageViewerVisible(true);
  };

  // Используем премиум ImageViewerModal

  if (!designData) {
    return (
      <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
        <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
        <HeaderBack title={t('Design Result')} action={goBack} />
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24}}>
          <EmptyState
            icon="alert-circle"
            title={t('No design data available')}
            message={t('Unable to load design data. Please try again.')}
            action={{
              label: t('Go Back'),
              onPress: goBack,
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <HeaderBack
        title={t('Design Result')}
        action={goBack}
        menu={true}
        menuAction={shareDesign}
        menuIcon="share-outline"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 100,
          gap: 16,
        }}>
        {/* Секция изображений */}
        <PremiumCard>
          <CardContent>
            <CardTitle title={t('Generated Images')} />
            
            {isLoadingImages ? (
              <View style={{alignItems: 'center', paddingVertical: 40, gap: 16}}>
                <LinearGradient
                  colors={['#3B82F6', '#2563EB']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                </LinearGradient>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#111827',
                  textAlign: 'center',
                }}>
                  {t('Generating images...')}
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: '#6B7280',
                  textAlign: 'center',
                }}>
                  {t('This may take a moment')}
                </Text>
              </View>
            ) : designData?.images && designData.images.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{flexDirection: 'row', gap: 12, paddingVertical: 4}}>
                  {designData.images.map((image, index) => (
                    <View key={index} style={{position: 'relative'}}>
                      <TouchableOpacity 
                        onPress={() => openImageViewer(index)}
                        style={{
                          borderRadius: 16,
                          overflow: 'hidden',
                          shadowColor: '#000',
                          shadowOffset: {width: 0, height: 4},
                          shadowOpacity: 0.1,
                          shadowRadius: 8,
                          elevation: 4,
                        }}>
                        <Image
                          source={{uri: image.url}}
                          style={{
                            width: 240,
                            height: 240,
                            backgroundColor: '#F3F4F6',
                          }}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          width: 36,
                          height: 36,
                          backgroundColor: 'rgba(0,0,0,0.7)',
                          borderRadius: 18,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                        onPress={() => saveImageToGallery(image.url, `design_${index + 1}`)}>
                        <Ionicons name="download-outline" size={18} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <EmptyState
                icon="image-outline"
                title={t('No images yet')}
                message={t('Images will appear here when ready')}
                color="#9CA3AF"
              />
            )}
          </CardContent>
        </PremiumCard>

        {/* Секции дизайна */}
        {designData.design?.sections &&
          Object.entries(designData.design.sections).map(([key, content]) => (
            <PremiumCard key={key}>
              <CardContent>
                <CardTitle 
                  title={key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                />
                <Text style={{
                  fontSize: 15,
                  lineHeight: 22,
                  color: '#374151',
                }}>
                  {content}
                </Text>
              </CardContent>
            </PremiumCard>
          ))}

        {/* Список покупок */}
        {designData.design?.shopping_list && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Shopping List')} />
              <View style={{gap: 12}}>
                {designData.design.shopping_list.map((item, index) => (
                  <View 
                    key={index} 
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 12,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      backgroundColor: '#F9FAFB',
                      borderRadius: 8,
                      borderLeftWidth: 3,
                      borderLeftColor: '#3B82F6',
                    }}>
                    <View style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: '#3B82F6',
                      marginTop: 8,
                    }} />
                    <View style={{flex: 1}}>
                      <Text style={{
                        fontSize: 15,
                        lineHeight: 22,
                        color: '#111827',
                      }}>
                        {typeof item === 'object' ? item.item : item}
                      </Text>
                      {typeof item === 'object' && item.estimated_price && (
                        <Text style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: '#10B981',
                          marginTop: 4,
                        }}>
                          {item.estimated_price} AED
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </CardContent>
          </PremiumCard>
        )}

        {/* Общая стоимость от модели */}
        {designData.design?.estimated_cost && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Estimated Cost')} />
              <View style={{
                alignItems: 'center',
                paddingVertical: 16,
                backgroundColor: '#F0FDF4',
                borderRadius: 12,
              }}>
                <Text style={{
                  fontSize: 32,
                  fontWeight: '700',
                  color: '#10B981',
                  lineHeight: 40,
                }}>
                  {typeof designData.design.estimated_cost === 'object'
                    ? `${designData.design.estimated_cost.min} - ${designData.design.estimated_cost.max}`
                    : designData.design.estimated_cost}
                </Text>
                <Text style={{
                  fontSize: 16,
                  color: '#6B7280',
                  marginTop: 4,
                }}>
                  AED
                </Text>
              </View>
            </CardContent>
          </PremiumCard>
        )}

        {/* Полный текст ответа если нет структурированных секций */}
        {designData.raw_response && !designData.design?.sections && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Design Recommendations')} />
              <Text style={{
                fontSize: 15,
                lineHeight: 22,
                color: '#374151',
              }}>
                {designData.raw_response}
              </Text>
            </CardContent>
          </PremiumCard>
        )}

        {/* Кнопки действий - ПРЕМИУМ */}
        <View style={{gap: 12}}>
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 14,
              paddingHorizontal: 20,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: '#3B82F6',
              backgroundColor: '#FFFFFF',
              gap: 8,
            }}
            activeOpacity={0.7}
            onPress={() => {
              // Возврат к экрану генерации для создания вариаций
              navigation.navigate('DesignGeneration', {
                designData: designData,
                mode: 'variations'
              });
            }}>
            <Ionicons name="refresh-outline" size={20} color="#3B82F6" />
            <Text style={{
              color: '#3B82F6',
              fontSize: 16,
              fontWeight: '600',
            }}>
              {t('Generate Variations')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              position: 'relative',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 16,
              paddingHorizontal: 20,
              borderRadius: 12,
              gap: 8,
              overflow: 'hidden',
            }}
            onPress={() =>
              navigation.navigate('CreateOrder', {
                initialDescription:
                  designData.originalDescription || 
                  designData.design?.summary || 
                  designData.raw_response,
                initialAttachments: designData.images,
                designData: designData,
              })
            }>
            <LinearGradient
              colors={['#10B981', '#059669']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            />
            <Ionicons name="add-circle" size={20} color="#FFFFFF" />
            <Text style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: '600',
            }}>
              {t('Create Order')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Исходное описание */}
        {designData.originalDescription && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Original Description')} />
              <Text style={{
                fontSize: 15,
                lineHeight: 22,
                color: '#6B7280',
                fontStyle: 'italic',
              }}>
                {designData.originalDescription}
              </Text>
            </CardContent>
          </PremiumCard>
        )}

        {/* Бюджет */}
        {designData.budget && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Budget')} />
              <View style={{
                alignItems: 'center',
                paddingVertical: 12,
                backgroundColor: '#EFF6FF',
                borderRadius: 12,
              }}>
                <Text style={{
                  fontSize: 24,
                  fontWeight: '700',
                  color: '#3B82F6',
                  lineHeight: 32,
                }}>
                  {designData.budget.min && designData.budget.max
                    ? `${designData.budget.min} - ${designData.budget.max} AED`
                    : designData.budget.min
                    ? `From ${designData.budget.min} AED`
                    : t('Budget not specified')}
                </Text>
              </View>
            </CardContent>
          </PremiumCard>
        )}

        {/* Типы комнат */}
        {designData.roomTypes && designData.roomTypes.length > 0 && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Room Types')} />
              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
              }}>
                {designData.roomTypes.map((roomType, index) => (
                  <View 
                    key={index} 
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: '#F3F4F6',
                      borderWidth: 1,
                      borderColor: '#E5E7EB',
                    }}>
                    <Text style={{
                      fontSize: 14,
                      color: '#374151',
                      fontWeight: '500',
                    }}>
                      {roomType}
                    </Text>
                  </View>
                ))}
              </View>
            </CardContent>
          </PremiumCard>
        )}

        {/* Стили */}
        {designData.styles && designData.styles.length > 0 && (
          <PremiumCard>
            <CardContent>
              <CardTitle title={t('Styles')} />
              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
              }}>
                {designData.styles.map((style, index) => (
                  <View 
                    key={index} 
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: '#EFF6FF',
                      borderWidth: 1,
                      borderColor: '#DBEAFE',
                    }}>
                    <Text style={{
                      fontSize: 14,
                      color: '#3B82F6',
                      fontWeight: '500',
                    }}>
                      {style}
                    </Text>
                  </View>
                ))}
              </View>
            </CardContent>
          </PremiumCard>
        )}
      </ScrollView>

      <ImageViewerModal
        visible={imageViewerVisible}
        images={(designData?.images || []).map(img => ({url: img.url}))}
        initialIndex={selectedImageIndex}
        getImageUrl={(item) => item.url}
        onClose={() => setImageViewerVisible(false)}
      />
    </View>
  );
}

// Все стили теперь inline - StyleSheet больше не нужен
