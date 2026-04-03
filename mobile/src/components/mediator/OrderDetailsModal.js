import React, {useState} from 'react';
import {
  Modal,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  FlatList,
  Alert,
  Platform,
} from 'react-native';
import styles from '../../styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import AttachmentsList from '../AttachmentsList';
import StandardInput from '../StandardInput';
import config from '../../config';
import {formatPrice} from '../../utils/orderUtils';
import {getWorkDirectionName, getWorkTypeName, getHousingTypeName, getHousingConditionName, getHousingPreparationLevelName, getBathroomTypeName} from '../../utils/workTranslations';
import FileViewer from 'react-native-file-viewer';
import RNFS from 'react-native-fs';

export default function OrderDetailsModal({visible, onClose, orderData, t}) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const screenWidth = Dimensions.get('window').width;

  if (!orderData) return null;

  // Функция для форматирования даты в YYYY-MM-DD
  const formatDate = dateString => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (error) {
      return dateString;
    }
  };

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
      // Если URL уже полный (содержит http), используем как есть
      if (file.url.startsWith('http')) {
        return file.url;
      } else {
        // Если URL относительный, добавляем базовый URL
        return file.url.startsWith('/')
          ? `${backendUrl}${file.url}`
          : `${backendUrl}/${file.url}`;
      }
    }

    if (file.path) {
      // Для path добавляем backend URL
      return `${backendUrl}/storage/${file.path}`;
    }

    return null;
  };

  // Функции для работы с файлами
  const getFileTypeFromUrl = url => {
    const extension = url.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      txt: 'text/plain',
      svg: 'image/svg+xml',
    };
    return {
      mimeType: mimeTypes[extension] || 'image/jpeg',
      ext: mimeTypes[extension] ? extension : 'jpg',
    };
  };

  const viewFile = async (fileUri, fileName) => {
    try {
      if (fileUri.startsWith('file://') || !fileUri.startsWith('http')) {
        await FileViewer.open(fileUri, {
          displayName: fileName,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
        });
        return;
      }

      const tempDir = RNFS.TemporaryDirectoryPath;
      const fileExtension = getFileTypeFromUrl(fileUri).ext;
      const timestamp = new Date().getTime();
      const tempFileName = `temp_${timestamp}.${fileExtension}`;
      const tempFilePath = `${tempDir}/${tempFileName}`;

      const downloadResult = await RNFS.downloadFile({
        fromUrl: fileUri,
        toFile: tempFilePath,
      }).promise;

      if (downloadResult.statusCode === 200) {
        await FileViewer.open(tempFilePath, {
          displayName: fileName || `file.${fileExtension}`,
          showOpenWithDialog: Platform.OS === 'android',
          showAppsSuggestions: Platform.OS === 'android',
          onDismiss: async () => {
            try {
              await RNFS.unlink(tempFilePath);
            } catch (error) {
              console.log('Error deleting temporary file:', error);
            }
          },
        });
      }
    } catch (error) {
      console.error('File viewing error:', error);
      Alert.alert(t('Cannot Open File'), t('Failed to open file'));
    }
  };

  const renderImageCarousel = () => {
    if (!orderData?.files) return null;

    const imageFiles = orderData.files.filter(isImageFile);

    if (imageFiles.length === 0) return null;

    const imageWidth = screenWidth - styles.paddingHorizontal * 2;

    return (
      <View
        style={{
          width: '100%',
          height: 200,
          backgroundColor: '#F5F5F5',
          borderRadius: 12,
          marginBottom: 16,
          overflow: 'hidden',
        }}>
        <FlatList
          data={imageFiles}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={event => {
            const index = Math.round(
              event.nativeEvent.contentOffset.x / imageWidth,
            );
            setCurrentImageIndex(index);
          }}
          renderItem={({item: file}) => (
            <TouchableOpacity
              style={{
                width: imageWidth,
                height: 200,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={() => viewFile(getImageUrl(file), file.name)}>
              <Image
                source={{uri: getImageUrl(file)}}
                style={{width: '100%', height: '100%'}}
                resizeMode="cover"
              />
            </TouchableOpacity>
          )}
          keyExtractor={(item, index) =>
            item.id?.toString() || index.toString()
          }
        />

        {imageFiles.length > 1 && (
          <View
            style={{
              position: 'absolute',
              bottom: 10,
              left: 0,
              right: 0,
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
            }}>
            {imageFiles.map((_, index) => (
              <View
                key={index}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor:
                    index === currentImageIndex
                      ? styles.colors.white
                      : 'rgba(255, 255, 255, 0.5)',
                }}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderDetailsContent = () => {
    return (
      <View style={{padding: 16, gap: 24}}>
        {/* Статус */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            paddingHorizontal: 20,
            gap: 12,
            backgroundColor: '#FFF8E1',
            borderRadius: 8,
          }}>
          <View
            style={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 7,
            }}>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 16,
                lineHeight: 16,
                color: '#323232',
              }}>
              {t('Status')}
            </Text>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 13,
                lineHeight: 13,
                color: '#F57C00',
              }}>
              {t('Mediator: Project execution')}
            </Text>
          </View>
        </View>

        {/* Стоимость работ */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <Text style={{color: '#323232', fontSize: 16, fontWeight: '500'}}>
            {t('Cost of work')}
          </Text>
          <Text style={{color: '#000000', fontSize: 16, fontWeight: '500'}}>
            {formatPrice(orderData?.max_amount)}
          </Text>
        </View>

        {/* Тип работ */}
        <View>
          <Text
            style={{
              fontFamily: 'Inter',
              fontWeight: '500',
              fontSize: 16,
              lineHeight: 16,
              color: '#323232',
              marginBottom: 12,
            }}>
            {t('Work type')}
          </Text>

          {/* Type 1 - Work Direction */}
          {(orderData?.work_direction || orderData?.work_direction_label) && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                marginBottom: 12,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {getWorkDirectionName(orderData.work_direction)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('Type')} 1
                </Text>
              </View>
            </View>
          )}

          {/* Type 2 - Work Type */}
          {(orderData?.work_type || orderData?.work_type_label) && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {getWorkTypeName(orderData.work_type)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('Type')} 2
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Название заказа */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 11,
            paddingHorizontal: 20,
            gap: 8,
            width: '100%',
            height: 49,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: '#EBEBEB',
            borderRadius: 16,
            position: 'relative',
          }}>
          <Text
            style={{
              fontFamily: 'Inter',
              fontWeight: '500',
              fontSize: 16,
              lineHeight: 24,
              letterSpacing: -0.006,
              color: '#323232',
              flex: 1,
            }}>
            {orderData.title || orderData.name || t('Not specified')}
          </Text>

          <View
            style={{
              position: 'absolute',
              top: -10.5,
              left: 14,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 6,
              gap: 10,
              height: 24,
              backgroundColor: '#FFFFFF',
              borderRadius: 42,
            }}>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 11,
                lineHeight: 24,
                letterSpacing: -0.006,
                color: '#8A94A0',
              }}>
              {t('Title')}
            </Text>
          </View>
        </View>

        {/* Описание */}
        {orderData.description && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 11,
              paddingHorizontal: 20,
              gap: 8,
              width: '100%',
              minHeight: 49,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#EBEBEB',
              borderRadius: 16,
              position: 'relative',
            }}>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 16,
                lineHeight: 24,
                letterSpacing: -0.006,
                color: '#323232',
                flex: 1,
              }}>
              {orderData.description}
            </Text>

            <View
              style={{
                position: 'absolute',
                top: -10.5,
                left: 14,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 6,
                gap: 10,
                height: 24,
                backgroundColor: '#FFFFFF',
                borderRadius: 42,
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 11,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#8A94A0',
                }}>
                {t('Description')}
              </Text>
            </View>
          </View>
        )}

        {/* Местоположение */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 11,
            paddingHorizontal: 20,
            gap: 8,
            width: '100%',
            height: 49,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: '#EBEBEB',
            borderRadius: 16,
            position: 'relative',
          }}>
          <Text
            style={{
              fontFamily: 'Inter',
              fontWeight: '500',
              fontSize: 16,
              lineHeight: 24,
              letterSpacing: -0.006,
              color: '#323232',
              flex: 1,
            }}>
            {orderData.city && orderData.address 
              ? `${orderData.city}, ${orderData.address}`
              : orderData.city || orderData.address || t('Not specified')}
          </Text>

          <View
            style={{
              position: 'absolute',
              top: -10.5,
              left: 14,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 6,
              gap: 10,
              height: 24,
              backgroundColor: '#FFFFFF',
              borderRadius: 42,
            }}>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 11,
                lineHeight: 24,
                letterSpacing: -0.006,
                color: '#8A94A0',
              }}>
              {t('Location')}
            </Text>
          </View>
        </View>

        {/* Дата и время */}
        <View>
          <Text
            style={{
              fontFamily: 'Inter',
              fontWeight: '500',
              fontSize: 16,
              lineHeight: 16,
              color: '#323232',
              marginBottom: 12,
            }}>
            {t('Date and time')}
          </Text>

          {(orderData?.work_date || orderData?.start_date || orderData?.project_deadline || orderData?.end_date) && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                marginBottom: 12,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {orderData.work_date
                  ? `${formatDate(orderData.work_date)}${
                      orderData.work_time ? `, ${t(orderData.work_time)}` : ''
                    }`
                  : orderData.project_deadline
                  ? formatDate(orderData.project_deadline)
                  : orderData.start_date
                  ? `${formatDate(orderData.start_date)}${
                      orderData.start_time ? `, ${t(orderData.start_time)}` : ''
                    } - ${formatDate(orderData.end_date)}${
                      orderData.end_time ? `, ${t(orderData.end_time)}` : ''
                    }`
                  : orderData.end_date
                  ? formatDate(orderData.end_date)
                  : ''}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('Date')}
                </Text>
              </View>
            </View>
          )}

          {orderData?.work_time && !orderData?.work_date && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                marginBottom: 12,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {t(orderData.work_time)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('Work time')}
                </Text>
              </View>
            </View>
          )}

          {orderData?.start_date && !orderData?.work_date && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                marginBottom: 12,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {formatDate(orderData.start_date)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('Start date')}
                </Text>
              </View>
            </View>
          )}

          {orderData?.start_time && !orderData?.work_date && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                marginBottom: 12,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {t(orderData.start_time)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('Start time')}
                </Text>
              </View>
            </View>
          )}

          {orderData?.end_date && !orderData?.work_date && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                marginBottom: 12,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {formatDate(orderData.end_date)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('End date')}
                </Text>
              </View>
            </View>
          )}

          {orderData?.end_time && !orderData?.work_date && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 11,
                paddingHorizontal: 20,
                gap: 8,
                width: '100%',
                height: 49,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#EBEBEB',
                borderRadius: 16,
                position: 'relative',
              }}>
              <Text
                style={{
                  fontFamily: 'Inter',
                  fontWeight: '500',
                  fontSize: 16,
                  lineHeight: 24,
                  letterSpacing: -0.006,
                  color: '#323232',
                  flex: 1,
                }}>
                {t(orderData.end_time)}
              </Text>

              <View
                style={{
                  position: 'absolute',
                  top: -10.5,
                  left: 14,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 6,
                  gap: 10,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 42,
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 11,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#8A94A0',
                  }}>
                  {t('End time')}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* 8. HOUSING DETAILS */}
        {(orderData.housing_type || orderData.housing_condition || orderData.housing_preparation_level || 
          orderData.bathroom_type || orderData.ceiling_height || orderData.total_area) && (
          <View>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 16,
                lineHeight: 16,
                color: '#323232',
                marginBottom: 12,
              }}>
              {t('Details')}
            </Text>

            {orderData.housing_type && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 11,
                  paddingHorizontal: 20,
                  gap: 8,
                  width: '100%',
                  height: 49,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#EBEBEB',
                  borderRadius: 16,
                  marginBottom: 12,
                  position: 'relative',
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 16,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#323232',
                    flex: 1,
                  }}>
                  {getHousingTypeName(orderData.housing_type)}
                </Text>

                <View
                  style={{
                    position: 'absolute',
                    top: -10.5,
                    left: 14,
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingHorizontal: 6,
                    gap: 10,
                    height: 24,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 42,
                  }}>
                  <Text
                    style={{
                      fontFamily: 'Inter',
                      fontWeight: '500',
                      fontSize: 11,
                      lineHeight: 24,
                      letterSpacing: -0.006,
                      color: '#8A94A0',
                    }}>
                    {t('Housing type')}
                  </Text>
                </View>
              </View>
            )}

            {orderData.housing_condition && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 11,
                  paddingHorizontal: 20,
                  gap: 8,
                  width: '100%',
                  height: 49,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#EBEBEB',
                  borderRadius: 16,
                  marginBottom: 12,
                  position: 'relative',
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 16,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#323232',
                    flex: 1,
                  }}>
                  {getHousingConditionName(orderData.housing_condition)}
                </Text>

                <View
                  style={{
                    position: 'absolute',
                    top: -10.5,
                    left: 14,
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingHorizontal: 6,
                    gap: 10,
                    height: 24,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 42,
                  }}>
                  <Text
                    style={{
                      fontFamily: 'Inter',
                      fontWeight: '500',
                      fontSize: 11,
                      lineHeight: 24,
                      letterSpacing: -0.006,
                      color: '#8A94A0',
                    }}>
                    {t('Housing condition')}
                  </Text>
                </View>
              </View>
            )}

            {orderData.housing_preparation_level && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 11,
                  paddingHorizontal: 20,
                  gap: 8,
                  width: '100%',
                  height: 49,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#EBEBEB',
                  borderRadius: 16,
                  marginBottom: 12,
                  position: 'relative',
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 16,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#323232',
                    flex: 1,
                  }}>
                  {getHousingPreparationLevelName(orderData.housing_preparation_level)}
                </Text>

                <View
                  style={{
                    position: 'absolute',
                    top: -10.5,
                    left: 14,
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingHorizontal: 6,
                    gap: 10,
                    height: 24,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 42,
                  }}>
                  <Text
                    style={{
                      fontFamily: 'Inter',
                      fontWeight: '500',
                      fontSize: 11,
                      lineHeight: 24,
                      letterSpacing: -0.006,
                      color: '#8A94A0',
                    }}>
                    {t('Preparation level')}
                  </Text>
                </View>
              </View>
            )}

            {orderData.bathroom_type && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 11,
                  paddingHorizontal: 20,
                  gap: 8,
                  width: '100%',
                  height: 49,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#EBEBEB',
                  borderRadius: 16,
                  position: 'relative',
                }}>
                <Text
                  style={{
                    fontFamily: 'Inter',
                    fontWeight: '500',
                    fontSize: 16,
                    lineHeight: 24,
                    letterSpacing: -0.006,
                    color: '#323232',
                    flex: 1,
                  }}>
                  {getBathroomTypeName(orderData.bathroom_type)}
                </Text>

                <View
                  style={{
                    position: 'absolute',
                    top: -10.5,
                    left: 14,
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingHorizontal: 6,
                    gap: 10,
                    height: 24,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 42,
                  }}>
                  <Text
                    style={{
                      fontFamily: 'Inter',
                      fontWeight: '500',
                      fontSize: 11,
                      lineHeight: 24,
                      letterSpacing: -0.006,
                      color: '#8A94A0',
                    }}>
                    {t('Bathroom type')}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* ATTACHED FILES/PHOTOS */}
        {orderData.files && orderData.files.length > 0 && (
          <View>
            <Text
              style={{
                fontFamily: 'Inter',
                fontWeight: '500',
                fontSize: 16,
                lineHeight: 16,
                color: '#323232',
                marginBottom: 12,
              }}>
              {t('Attached Files/Photos')}
            </Text>
            <AttachmentsList
              files={orderData.files}
              onFilePress={file => {
                const fileUrl = getImageUrl(file);
                if (fileUrl) {
                  viewFile(fileUrl, file.name);
                }
              }}
            />
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={localStyles.modalContainer}>
        {/* Header */}
        <View style={localStyles.header}>
          <View style={{flex: 1}}>
            <Text style={localStyles.headerTitle}>
              {orderData.name || orderData.title || t('Order Details')}
            </Text>
            <Text style={localStyles.headerSubtitle}>
              {t('Order')} #{orderData.id}
            </Text>
          </View>
          <TouchableOpacity
            style={localStyles.closeButton}
            onPress={onClose}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Ionicons name="close" size={28} color={styles.colors.black} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView
          style={localStyles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: 40,
          }}>
          {renderImageCarousel()}
          {renderDetailsContent()}
        </ScrollView>
      </View>
    </Modal>
  );
}

const localStyles = {
  modalContainer: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },
  header: {
    backgroundColor: styles.colors.white,
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    borderBottomWidth: 1,
    borderBottomColor: styles.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: styles.colors.black,
    lineHeight: 28,
    fontFamily: 'Inter',
  },
  headerSubtitle: {
    fontSize: 14,
    color: styles.colors.textSecondary,
    lineHeight: 20,
    marginTop: 2,
    fontFamily: 'Inter',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingTop: 20,
  },
};

