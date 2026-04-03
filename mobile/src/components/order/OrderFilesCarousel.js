import React, {useState, useRef} from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import Text from '../Text';

/**
 * Компонент карусели изображений заказа
 * Извлечен из Order.js (строки 308-418)
 * 
 * @param {array} imageFiles - массив файлов изображений
 * @param {function} getImageUrl - функция получения URL изображения
 * @param {function} onViewFile - обработчик просмотра файла
 */
export default function OrderFilesCarousel({
  imageFiles = [],
  getImageUrl,
  onViewFile,
}) {
  const {t} = useTranslation();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const scrollViewRef = useRef(null);
  const screenWidth = Dimensions.get('window').width;

  if (imageFiles.length === 0) return null;

  const renderPaginationDots = () => {
    if (imageFiles.length <= 1) return null;

    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 12,
          marginBottom: 8,
        }}>
        {imageFiles.map((_, index) => (
          <View
            key={index}
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor:
                index === currentImageIndex ? '#3579F5' : '#E0E0E0',
              marginHorizontal: 3,
            }}
          />
        ))}
      </View>
    );
  };

  const cardWidth = screenWidth - 42; // Ширина уменьшена на 10px (по 5px с каждой стороны)
  const GAP = 12; // Пробел между фото

  const onScroll = event => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / (cardWidth + GAP));
    setCurrentImageIndex(Math.max(0, Math.min(index, imageFiles.length - 1)));
  };

  // Рассчитываем позиции для центрирования каждой карточки
  const snapPoints = imageFiles.map((_, index) => {
    // Позиция центра карточки минус половина экрана для центрирования
    return index * (cardWidth + GAP);
  });

  return (
    <View style={{marginBottom: 16}}>
      <Text
        style={{
          fontSize: 18,
          fontWeight: '500',
          color: '#1A1A1A',
          marginBottom: 12,
          paddingHorizontal: 16,
        }}>
        {t('Images')} ({imageFiles.length})
      </Text>
      
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToOffsets={snapPoints}
        snapToAlignment="center"
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingLeft: 4,  // Сдвиг влево на 12px (было 16, стало 4)
          paddingRight: 16,
          gap: GAP,
        }}>
        {imageFiles.map((item, index) => {
          const imageUrl = getImageUrl(item);
          
          return (
            <TouchableOpacity
              key={item.id?.toString() || index.toString()}
              onPress={() => {
                // Передаем весь массив изображений и текущий индекс для полноэкранного просмотра с перелистыванием
                onViewFile(imageFiles, index, getImageUrl);
              }}
              style={{
                width: cardWidth,
                height: 200,
                borderRadius: 12,
                overflow: 'hidden',
                backgroundColor: '#f0f0f0',
              }}>
              <Image
                source={{uri: imageUrl}}
                style={{
                  width: '100%',
                  height: '100%',
                }}
                resizeMode="cover"
              />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      
      {renderPaginationDots()}
    </View>
  );
}

