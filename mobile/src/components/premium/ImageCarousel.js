import React, {useState, useRef} from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import Text from '../Text';

/**
 * Универсальная карусель изображений с точками навигации
 * 
 * @component
 * @example
 * <ImageCarousel
 *   images={imageFiles}
 *   getImageUrl={(item) => item.url}
 *   onImagePress={(images, index, getImageUrl) => openViewer(images, index, getImageUrl)}
 *   title="Images"
 *   showTitle={true}
 *   height={200}
 * />
 */
export default function ImageCarousel({
  images = [],
  getImageUrl,
  onImagePress,
  title,
  showTitle = true,
  height = 200,
  paddingLeft = 4,
  paddingRight = 16,
  gap = 12,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef(null);
  const screenWidth = Dimensions.get('window').width;

  if (images.length === 0) return null;

  const cardWidth = screenWidth - 42; // Ширина с учетом отступов

  const renderPaginationDots = () => {
    if (images.length <= 1) return null;

    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 12,
          marginBottom: 8,
        }}>
        {images.map((_, index) => (
          <View
            key={index}
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor:
                index === currentIndex ? '#3579F5' : '#E0E0E0',
              marginHorizontal: 3,
            }}
          />
        ))}
      </View>
    );
  };

  const onScroll = event => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / (cardWidth + gap));
    setCurrentIndex(Math.max(0, Math.min(index, images.length - 1)));
  };

  // Рассчитываем позиции для центрирования каждой карточки
  const snapPoints = images.map((_, index) => index * (cardWidth + gap));

  return (
    <View style={{marginBottom: 16}}>
      {showTitle && title && (
        <Text
          style={{
            fontSize: 18,
            fontWeight: '500',
            color: '#1A1A1A',
            marginBottom: 12,
            paddingHorizontal: 16,
          }}>
          {title} ({images.length})
        </Text>
      )}
      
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
          paddingLeft,
          paddingRight,
          gap,
        }}>
        {images.map((item, index) => {
          const imageUrl = getImageUrl(item);
          
          return (
            <TouchableOpacity
              key={item.id?.toString() || index.toString()}
              onPress={() => {
                if (onImagePress) {
                  onImagePress(images, index, getImageUrl);
                }
              }}
              style={{
                width: cardWidth,
                height,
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


