import React from 'react';
import {TouchableOpacity, StyleSheet, View, Dimensions, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const {width: screenWidth} = Dimensions.get('window');
const bannerWidth = screenWidth - 32; // минус отступы
const imageHeight = (bannerWidth * 200) / 393; // пропорция изображения

const AIDesignBanner = ({onPress}) => {
  const {t} = useTranslation();
  const [imageError, setImageError] = React.useState(false);

  return (
    <TouchableOpacity
      style={localStyles.container}
      onPress={onPress}
      activeOpacity={0.9}>
      {/* Изображение сверху */}
      {!imageError ? (
        <Image
          source={require('../../../images/ai-design-bg.png')}
          style={localStyles.image}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <View style={[localStyles.image, localStyles.imagePlaceholder]}>
          <Ionicons name="image-outline" size={48} color="#D1D5DB" />
        </View>
      )}

      {/* Текстовая часть снизу на белом фоне */}
      <View style={localStyles.content}>
        {/* Заголовок с иконкой */}
        <View style={localStyles.titleRow}>
          <Ionicons name="sparkles" size={20} color="#F59E0B" />
          <Text style={localStyles.title}>{t('home_ai_banner_title')}</Text>
        </View>

        {/* Описание */}
        <Text style={localStyles.description}>
          {t('home_ai_banner_desc')}
        </Text>

        {/* Кнопка */}
        <TouchableOpacity 
          style={localStyles.button} 
          activeOpacity={0.8}
          onPress={onPress}>
          <Text style={localStyles.buttonText}>{t('home_ai_banner_cta')}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const localStyles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    // Shadow
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  image: {
    width: bannerWidth,
    height: imageHeight,
  },
  imagePlaceholder: {
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginStart: 8,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  button: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#F59E0B',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default AIDesignBanner;


