import React, {useState} from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Image,
  TextInput,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';
import {launchImageLibrary} from 'react-native-image-picker';

/**
 * Шторка для добавления работы в портфолио
 */
const PortfolioAddSheet = ({visible, onClose, onSubmit}) => {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedImages, setSelectedImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handlePickImages = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 2000,
        maxHeight: 2000,
        selectionLimit: 5 - selectedImages.length,
      },
      response => {
        if (response.didCancel) return;
        if (response.errorCode) {
          console.error('Image picker error:', response.errorMessage);
          return;
        }

        const newImages = response.assets.map(asset => ({
          uri: asset.uri,
          name: asset.fileName || 'portfolio.jpg',
          type: asset.type || 'image/jpeg',
        }));

        setSelectedImages([...selectedImages, ...newImages]);
      },
    );
  };

  const handleRemoveImage = index => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!title.trim() || selectedImages.length === 0) return;

    setUploading(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        images: selectedImages,
      });
      
      // Очистка формы
      setTitle('');
      setDescription('');
      setSelectedImages([]);
      onClose();
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setSelectedImages([]);
    onClose();
  };

  const canSubmit = title.trim().length > 0 && selectedImages.length > 0;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 24 + insets.top,
            paddingBottom: insets.bottom + 24,
            maxHeight: '90%',
          }}>
          {/* Заголовок */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 24,
              marginBottom: 20,
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#EDE9FE',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 12,
                }}>
                <Ionicons name="images" size={22} color="#8B5CF6" />
              </View>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: '#111827',
                }}>
                {t('worker_onboarding_step3_title')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: '#F3F4F6',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Ionicons name="close" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{flex: 1}}
            contentContainerStyle={{paddingHorizontal: 24}}>
            {/* Дисклеймер */}
            <View
              style={{
                backgroundColor: '#EBF5FF',
                borderLeftWidth: 3,
                borderLeftColor: '#3B82F6',
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}>
              <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                <Ionicons
                  name="information-circle"
                  size={20}
                  color="#3B82F6"
                  style={{marginRight: 12, marginTop: 2}}
                />
                <View style={{flex: 1}}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: '#1E40AF',
                      marginBottom: 4,
                    }}>
                    {t('portfolio_add_disclaimer_title')}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '400',
                      color: '#3B82F6',
                      lineHeight: 20,
                    }}>
                    {t('portfolio_add_disclaimer_desc')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Название работы */}
            <View style={{marginBottom: 20}}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: 8,
                }}>
                {t('portfolio_add_title_label')} <Text style={{color: '#EF4444'}}>*</Text>
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('portfolio_add_title_placeholder')}
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 2,
                  borderColor: title ? '#10B981' : '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  fontWeight: '500',
                  color: '#111827',
                }}
              />
            </View>

            {/* Описание */}
            <View style={{marginBottom: 20}}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: 8,
                }}>
                {t('portfolio_add_description_label')}
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t('portfolio_add_description_placeholder')}
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 2,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 15,
                  fontWeight: '400',
                  color: '#111827',
                  minHeight: 100,
                }}
              />
            </View>

            {/* Фотографии */}
            <View style={{marginBottom: 24}}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: 8,
                }}>
                {t('portfolio_add_photos_label')} <Text style={{color: '#EF4444'}}>*</Text>
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '400',
                  color: '#6B7280',
                  marginBottom: 12,
                }}>
                {t('portfolio_add_photos_hint')}
              </Text>

              {/* Сетка фотографий */}
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  marginHorizontal: -6,
                }}>
                {selectedImages.map((image, index) => (
                  <View
                    key={index}
                    style={{
                      width: '33.33%',
                      padding: 6,
                    }}>
                    <View style={{position: 'relative'}}>
                      <Image
                        source={{uri: image.uri}}
                        style={{
                          width: '100%',
                          aspectRatio: 1,
                          borderRadius: 12,
                        }}
                        resizeMode="cover"
                      />
                      <TouchableOpacity
                        onPress={() => handleRemoveImage(index)}
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: 'rgba(0, 0, 0, 0.7)',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <Ionicons name="close" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                {/* Кнопка добавить фото */}
                {selectedImages.length < 5 && (
                  <TouchableOpacity
                    onPress={handlePickImages}
                    style={{
                      width: '33.33%',
                      padding: 6,
                    }}>
                    <View
                      style={{
                        aspectRatio: 1,
                        backgroundColor: '#F9FAFB',
                        borderWidth: 2,
                        borderColor: '#E5E7EB',
                        borderStyle: 'dashed',
                        borderRadius: 12,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <Ionicons name="add-circle" size={32} color="#3B82F6" />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: '#6B7280',
                          marginTop: 4,
                        }}>
                        {t('portfolio_add_photos_add')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </ScrollView>

          {/* Кнопка отправки */}
          <View style={{paddingHorizontal: 24, marginTop: 24}}>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={!canSubmit || uploading}
              style={{
                backgroundColor:
                  !canSubmit || uploading ? '#D1D5DB' : '#8B5CF6',
                borderRadius: 16,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {uploading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: '700',
                      color: '#FFFFFF',
                      marginRight: 8,
                    }}>
                    {t('portfolio_add_submit')}
                  </Text>
                  <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default PortfolioAddSheet;




