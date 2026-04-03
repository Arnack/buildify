import React, {useState} from 'react';
import {
  Modal,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  StyleSheet,
  StatusBar,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

/**
 * Модальное окно для полноэкранного просмотра изображений с перелистыванием
 * 
 * @component
 * @example
 * <ImageViewerModal
 *   visible={isVisible}
 *   images={imageFiles}
 *   initialIndex={0}
 *   getImageUrl={(item) => item.url}
 *   onClose={() => setIsVisible(false)}
 * />
 */
export default function ImageViewerModal({
  visible,
  images = [],
  initialIndex = 0,
  getImageUrl,
  onClose,
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const onScroll = event => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / screenWidth);
    setCurrentIndex(index);
  };

  if (!visible || images.length === 0) return null;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}>
      <StatusBar hidden />
      <View style={styles.container}>
        {/* Кнопка закрытия */}
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Ionicons name="close" size={30} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Счетчик */}
        {images.length > 1 && (
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {currentIndex + 1} / {images.length}
            </Text>
          </View>
        )}

        {/* Карусель изображений */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentOffset={{x: initialIndex * screenWidth, y: 0}}>
          {images.map((item, index) => {
            const imageUrl = getImageUrl(item);
            return (
              <View key={index} style={styles.imageContainer}>
                <Image
                  source={{uri: imageUrl}}
                  style={styles.image}
                  resizeMode="contain"
                />
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counter: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  imageContainer: {
    width: screenWidth,
    height: screenHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: screenWidth,
    height: screenHeight,
  },
});


