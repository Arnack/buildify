import React, {useState} from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  StatusBar,
  Dimensions,
  Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import styles from '../styles';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HeaderBack from '../headers/HeaderBack';
import TextArea from '../components/TextArea';
import Text from '../components/Text';
import {useChatGPTDesignGeneration} from '../hooks/useChatGPTDesignGeneration';
import {LoadingComponent} from './Loading';
import {
  PremiumCard,
  CardTitle,
  CardContent,
  ActionButton,
  EmptyState,
} from '../components/premium';
import ContextBanner from '../components/premium/ContextBanner';

const {width} = Dimensions.get('window');

// Компонент для работы с фотографиями (вынесен за пределы для предотвращения мерцания)
const PhotoSection = React.memo(({
  t,
  attachedPhotos,
  takePhotoFromCamera,
  pickPhotoFromGallery,
  removePhoto,
  clearPhotos,
  setTipsSheetVisible,
  helpTooltips,
}) => (
  <PremiumCard style={{marginBottom: 16}}>
    <CardContent>
      <CardTitle 
        title={t('Photos')} 
        subtitle={t('Optional')}
        helpTooltip={helpTooltips.photos}
      />
      <Text style={{
        fontSize: 14,
        lineHeight: 20,
        color: '#6B7280',
        marginBottom: 16,
      }}>
        {t('Upload photos for better results or generate design based on description only')}
      </Text>

      {/* Кнопки для добавления фото */}
      <View style={{gap: 12, marginBottom: attachedPhotos.length > 0 ? 16 : 0}}>
        <TouchableOpacity
          style={{
            backgroundColor: '#EFF6FF',
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: '#3B82F6',
            padding: 16,
          }}
          onPress={takePhotoFromCamera}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <View style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#3B82F6',
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="camera" size={20} color="#FFFFFF" />
            </View>
            <View style={{flex: 1}}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#111827',
                marginBottom: 4,
                lineHeight: 20,
              }}>
                {t('Take Photo')}
              </Text>
              <Text style={{
                fontSize: 13,
                lineHeight: 17,
                color: '#6B7280',
              }}>
                {t('Take a photo right now using your phone camera')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: '#E5E7EB',
            padding: 16,
          }}
          onPress={pickPhotoFromGallery}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <View style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#F3F4F6',
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="images" size={20} color="#3B82F6" />
            </View>
            <View style={{flex: 1}}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#111827',
                marginBottom: 4,
                lineHeight: 20,
              }}>
                {t('Upload from Gallery')}
              </Text>
              <Text style={{
                fontSize: 13,
                lineHeight: 17,
                color: '#6B7280',
              }}>
                {t('This could be a ready-made photo or drawing')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Список прикрепленных фото */}
      {attachedPhotos.length > 0 && (
        <View>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: '#111827',
            }}>
              {t('Attached Photos')} ({attachedPhotos.length})
            </Text>
            <TouchableOpacity onPress={clearPhotos}>
              <Text style={{
                fontSize: 14,
                color: '#3B82F6',
                fontWeight: '500',
              }}>
                {t('Clear All')}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{flexDirection: 'row', gap: 12}}>
              {attachedPhotos.map(photo => (
                <View key={photo.id} style={{position: 'relative'}}>
                  <Image
                    source={{uri: photo.uri}}
                    style={{
                      width: 100,
                      height: 100,
                      borderRadius: 12,
                      backgroundColor: '#F3F4F6',
                    }}
                  />
                  <TouchableOpacity
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: -8,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 12,
                      width: 24,
                      height: 24,
                      justifyContent: 'center',
                      alignItems: 'center',
                      shadowColor: '#000',
                      shadowOffset: {width: 0, height: 2},
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 3,
                    }}
                    onPress={() => removePhoto(photo.id)}>
                    <Ionicons name="close" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
      
      {/* Подсказка для лучшего результата */}
      <ContextBanner
        type="warning"
        message={t('Want to get better visualization results?')}
        actionText={t('Learn how')}
        onActionPress={() => setTipsSheetVisible(true)}
        style={{marginTop: 16}}
      />
    </CardContent>
  </PremiumCard>
));

// Компонент для выбора опций (вынесен за пределы для оптимизации)
const OptionSelector = React.memo(({
  title,
  options,
  selectedItems,
  onToggle,
  multiSelect = true,
  helpTooltip,
}) => (
  <PremiumCard style={{marginBottom: 16}}>
    <CardContent>
      <CardTitle title={title} helpTooltip={helpTooltip} />
      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
      }}>
        {options.map(option => {
          const isSelected = multiSelect
            ? selectedItems.includes(option.key)
            : selectedItems === option.key;

          return (
            <TouchableOpacity
              key={option.key}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 20,
                borderWidth: 1.5,
                borderColor: isSelected ? '#3B82F6' : '#E5E7EB',
                backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
              }}
              activeOpacity={0.7}
              onPress={() => onToggle(option.key)}>
              <Text style={{
                fontSize: 14,
                fontWeight: isSelected ? '600' : '400',
                color: isSelected ? '#3B82F6' : '#6B7280',
              }}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </CardContent>
  </PremiumCard>
));

export default function ChatGPTDesignGeneration({navigation, route}) {
  const {t} = useTranslation();
  const [tipsSheetVisible, setTipsSheetVisible] = useState(false);
  
  // Получаем данные из route.params если возвращаемся с экрана результатов
  const {designData, mode} = route?.params || {};
  
  const {
    // Состояние формы
    description,
    setDescription,
    selectedRoomTypes,
    selectedStyles,
    selectedBudget,
    attachedPhotos,

    // Опции
    roomTypeOptions,
    styleOptions,
    budgetOptions,

    // Состояние генерации
    generationStatus,
    generatedDesign,
    errorMessage,
    isLoading,

    // Методы
    generateDesign,
    generateVariations,
    toggleRoomType,
    toggleStyle,
    setBudget,
    clearForm,
    createOrderWithDesign,
    regenerateDesign,

    // Методы для работы с фотографиями
    takePhotoFromCamera,
    pickPhotoFromGallery,
    removePhoto,
    clearPhotos,

    // Методы для сохранения изображений
    saveImageToGallery,
    saveAllImages,
  } = useChatGPTDesignGeneration(navigation, designData);

  const goBack = () => {
    navigation.goBack();
  };

  // Данные для подсказок
  const helpTooltips = {
    projectDescription: {
      title: t('How to describe your project'),
      content: t('Provide detailed information about your space, preferences, and requirements. The more details you provide, the better the AI can understand your vision.'),
      examples: [
        {
          label: t('Budget-friendly'),
          text: 'Small studio apartment for young couple. Need efficient storage solutions, multifunctional furniture, light colors to make space feel bigger. Prefer IKEA affordable pieces. Area approximately 35 sqm.',
        },
        {
          label: t('Luxury design'),
          text: 'Luxurious master bedroom for villa in Dubai. Traditional Arabic design with modern comfort. High ceilings 4.5m, large windows. Need king bed, seating area, walk-in closet connection. Premium materials only - marble, gold accents, silk fabrics.',
        },
        {
          label: t('Home office'),
          text: 'Modern home office for IT professional working remotely. Need ergonomic setup for 8+ hours daily work. Dual monitor support, cable management, good lighting. Prefer industrial-modern look with concrete and metal. Space 15 sqm.',
        },
      ],
    },
    roomType: {
      title: t('Select Room Type'),
      content: t('Choose the type(s) of room you want to design. This helps AI understand the functional requirements and suggest appropriate furniture and layout.'),
      examples: [
        {
          text: 'Living Room - For entertainment and relaxation',
        },
        {
          text: 'Bedroom - For sleeping and personal space',
        },
        {
          text: 'Office - For work and productivity',
        },
      ],
    },
    designStyle: {
      title: t('Choose Design Style'),
      content: t('Select one or more design styles that match your taste. The AI will blend these styles in the final design.'),
      examples: [
        {
          text: 'Modern + Scandinavian - Clean lines with natural materials',
        },
        {
          text: 'Arabic + Luxury - Traditional elegance with premium finishes',
        },
        {
          text: 'Industrial + Minimalist - Raw materials with simple forms',
        },
      ],
    },
    budgetRange: {
      title: t('Set Your Budget'),
      content: t('Choose a budget range for your project. The AI will recommend furniture and materials that fit within your budget, using real products available in Dubai/UAE stores.'),
      examples: [
        {
          text: '5,000 - 15,000 AED - IKEA, budget-friendly options',
        },
        {
          text: '30,000 - 60,000 AED - Mid-range quality furniture',
        },
        {
          text: '100,000+ AED - Premium brands, luxury materials',
        },
      ],
    },
    photos: {
      title: t('Upload Photos'),
      content: t('Upload photos of your actual room for better results. The AI will analyze the architecture, windows, doors, and suggest a design that fits your exact space. Photos are optional - you can generate design based on description only.'),
      examples: [
        {
          text: 'Take photo showing the entire room layout',
        },
        {
          text: 'Include windows and doors in the photo',
        },
        {
          text: 'Good lighting helps AI see the space better',
        },
      ],
    },
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <HeaderBack title={t('AI Design Generation')} action={goBack} />

      {/* Индикатор загрузки во время генерации - ПРЕМИУМ */}
      {isLoading && (
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 1000,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <PremiumCard style={{
            marginHorizontal: 24,
            padding: 24,
          }}>
            <CardContent>
              <View style={{alignItems: 'center', gap: 16}}>
                <LinearGradient
                  colors={['#3B82F6', '#2563EB']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                </LinearGradient>

                <Text style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: '#111827',
                  textAlign: 'center',
                  lineHeight: 28,
                }}>
                  {t('Generating Your Design')}
                </Text>

                <Text style={{
                  fontSize: 14,
                  lineHeight: 20,
                  color: '#6B7280',
                  textAlign: 'center',
                }}>
                  {t('AI is analyzing your requirements and creating a personalized interior design plan...')}
                </Text>

                {/* Шаги генерации */}
                <View style={{width: '100%', gap: 12, marginTop: 8}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <Text style={{fontSize: 14, color: '#10B981', fontWeight: '500'}}>
                      {t('Processing description')}
                    </Text>
                  </View>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                    <ActivityIndicator size="small" color="#3B82F6" />
                    <Text style={{fontSize: 14, color: '#3B82F6', fontWeight: '500'}}>
                      {t('Creating design plan')}
                    </Text>
                  </View>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                    <View style={{width: 20, height: 20, borderRadius: 10, backgroundColor: '#E5E7EB'}} />
                    <Text style={{fontSize: 14, color: '#9CA3AF'}}>
                      {t('Preparing materials list')}
                    </Text>
                  </View>
                </View>

                {/* Важное предупреждение о времени */}
                <View style={{
                  backgroundColor: '#FFF7ED',
                  borderWidth: 1,
                  borderColor: '#FDBA74',
                  borderRadius: 12,
                  padding: 14,
                  marginTop: 16,
                }}>
                  <Text style={{
                    fontSize: 14,
                    color: '#C2410C',
                    textAlign: 'center',
                    fontWeight: '600',
                    lineHeight: 20,
                  }}>
                    {t('We are creating a detailed design for you. This usually takes 40-60 seconds. Please do not close this screen.')}
                  </Text>
                </View>
              </View>
            </CardContent>
          </PremiumCard>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
          gap: 0,
        }}>
        {/* Секция фотографий */}
        <PhotoSection
          t={t}
          attachedPhotos={attachedPhotos}
          takePhotoFromCamera={takePhotoFromCamera}
          pickPhotoFromGallery={pickPhotoFromGallery}
          removePhoto={removePhoto}
          clearPhotos={clearPhotos}
          setTipsSheetVisible={setTipsSheetVisible}
          helpTooltips={helpTooltips}
        />

        {/* Описание проекта */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent>
            <CardTitle 
              title={t('Project Description')} 
              helpTooltip={helpTooltips.projectDescription}
            />
            <TextArea
              value={description}
              onChange={setDescription}
              placeholder={t('Describe your interior design project in detail...')}
              size="lg"
              width="100%"
              style={{minHeight: 120}}
            />
            <Text style={{
              fontSize: 12,
              color: description.length >= 10 ? '#10B981' : '#9CA3AF',
              marginTop: 8,
            }}>
              {t('Minimum 10 characters required')} ({description.length}/10)
            </Text>
          </CardContent>
        </PremiumCard>

        {/* Выбор типа комнаты */}
        <OptionSelector
          title={t('Room Type')}
          options={roomTypeOptions}
          selectedItems={selectedRoomTypes}
          onToggle={toggleRoomType}
          multiSelect={true}
          helpTooltip={helpTooltips.roomType}
        />

        {/* Выбор стиля */}
        <OptionSelector
          title={t('Design Style')}
          options={styleOptions}
          selectedItems={selectedStyles}
          onToggle={toggleStyle}
          multiSelect={true}
          helpTooltip={helpTooltips.designStyle}
        />

        {/* Выбор бюджета */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent>
            <CardTitle 
              title={t('Budget Range')} 
              helpTooltip={helpTooltips.budgetRange}
            />
            <View style={{gap: 8}}>
              {budgetOptions.map((budget, index) => {
                const isSelected = selectedBudget === budget;
                return (
                  <TouchableOpacity
                    key={index}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 14,
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: isSelected ? '#3B82F6' : '#E5E7EB',
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                    }}
                    onPress={() => setBudget(budget)}>
                    <Text style={{
                      fontSize: 15,
                      fontWeight: isSelected ? '600' : '400',
                      color: isSelected ? '#3B82F6' : '#6B7280',
                      textAlign: 'center',
                    }}>
                      {budget.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </CardContent>
        </PremiumCard>

        {/* Сообщение об ошибке */}
        {errorMessage && (
          <PremiumCard style={{marginBottom: 16, backgroundColor: '#FEE2E2'}}>
            <CardContent>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                <Ionicons name="alert-circle" size={24} color="#EF4444" />
                <Text style={{flex: 1, fontSize: 14, lineHeight: 20, color: '#DC2626'}}>
                  {errorMessage}
                </Text>
              </View>
            </CardContent>
          </PremiumCard>
        )}

        {/* Кнопка очистки */}
        {(generatedDesign || description || selectedRoomTypes.length > 0) && (
          <TouchableOpacity 
            style={{
              alignSelf: 'center',
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 8,
              backgroundColor: '#FEE2E2',
              marginTop: 8,
            }}
            onPress={clearForm}>
            <Text style={{
              color: '#DC2626',
              fontWeight: '600',
              fontSize: 14,
            }}>
              {t('Clear All')}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Кнопка генерации - ПРЕМИУМ СТИЛЬ */}
      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        paddingBottom: 34,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: {width: 0, height: -2},
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 5,
      }}>
        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 16,
            borderRadius: 12,
            gap: 8,
            opacity: (isLoading || !description.trim()) ? 0.5 : 1,
          }}
          onPress={generationStatus === 'complete' ? regenerateDesign : generateDesign}
          disabled={isLoading || !description.trim()}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: 12,
            }}
          />
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name={generationStatus === 'complete' ? 'refresh' : 'flash'}
                size={20}
                color="#FFFFFF"
              />
              <Text style={{
                color: '#FFFFFF',
                fontSize: 16,
                fontWeight: '600',
              }}>
                {generationStatus === 'complete' ? t('Regenerate Design') : t('Generate Design')}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      
      {/* Bottom Sheet с советами по улучшению качества */}
      <Modal
        visible={tipsSheetVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setTipsSheetVisible(false)}>
        <View style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }}>
          <TouchableOpacity
            style={{flex: 1}}
            activeOpacity={1}
            onPress={() => setTipsSheetVisible(false)}
          />
          <View style={{
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 34,
            maxHeight: '80%',
          }}>
            {/* Drag Handle */}
            <View style={{
              width: 40,
              height: 4,
              backgroundColor: '#E5E7EB',
              borderRadius: 2,
              alignSelf: 'center',
              marginBottom: 20,
            }} />
            
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{paddingHorizontal: 20}}>
                {/* Заголовок */}
                <View style={{marginBottom: 24}}>
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}>
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: '#FFF7ED',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginEnd: 12,
                    }}>
                      <Ionicons name="bulb" size={24} color="#F59E0B" />
                    </View>
                    <Text style={{
                      fontSize: 24,
                      fontWeight: '700',
                      color: '#111827',
                      flex: 1,
                      lineHeight: 30,
                      includeFontPadding: false,
                      paddingTop: 3,
                    }}>
                      {t('How to Get Better Results')}
                    </Text>
                  </View>
                  <Text style={{
                    fontSize: 15,
                    lineHeight: 22,
                    color: '#6B7280',
                  }}>
                    {t('Follow these tips to get the most accurate visualization')}
                  </Text>
                </View>
                
                {/* Список советов */}
                {[
                  {
                    icon: 'camera-outline',
                    color: '#3B82F6',
                    bgColor: '#EFF6FF',
                    title: t('Use Quality Photos'),
                    description: t('Take clear, well-lit photos of your space. Avoid blurry or dark images for best results.'),
                  },
                  {
                    icon: 'images-outline',
                    color: '#8B5CF6',
                    bgColor: '#F5F3FF',
                    title: t('Multiple Angles'),
                    description: t('Upload photos from different angles to give AI a complete understanding of your space.'),
                  },
                  {
                    icon: 'sunny-outline',
                    color: '#F59E0B',
                    bgColor: '#FFF7ED',
                    title: t('Good Lighting'),
                    description: t('Natural daylight works best. Make sure the room is well-lit to capture all details.'),
                  },
                  {
                    icon: 'expand-outline',
                    color: '#10B981',
                    bgColor: '#F0FDF4',
                    title: t('Show Full Space'),
                    description: t('Try to capture the entire room or area. This helps AI understand dimensions and layout.'),
                  },
                  {
                    icon: 'text-outline',
                    color: '#EC4899',
                    bgColor: '#FDF2F8',
                    title: t('Detailed Description'),
                    description: t('Provide specific details about your vision, preferred styles, colors, and materials you want.'),
                  },
                ].map((tip, index) => (
                  <View
                    key={index}
                    style={{
                      flexDirection: 'row',
                      marginBottom: 20,
                      padding: 16,
                      backgroundColor: '#F9FAFB',
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: '#E5E7EB',
                    }}>
                    <View style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: tip.bgColor,
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginEnd: 12,
                      flexShrink: 0,
                    }}>
                      <Ionicons name={tip.icon} size={24} color={tip.color} />
                    </View>
                    <View style={{flex: 1}}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: 4,
                        lineHeight: 22,
                      }}>
                        {tip.title}
                      </Text>
                      <Text style={{
                        fontSize: 14,
                        lineHeight: 20,
                        color: '#6B7280',
                      }}>
                        {tip.description}
                      </Text>
                    </View>
                  </View>
                ))}
                
                {/* Кнопка закрытия */}
                <TouchableOpacity
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 24,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: '#F59E0B',
                    backgroundColor: '#FFF7ED',
                    alignItems: 'center',
                    marginTop: 8,
                  }}
                  onPress={() => setTipsSheetVisible(false)}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: '#F59E0B',
                  }}>
                    {t('Got it!')}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Все стили теперь inline - StyleSheet больше не нужен
