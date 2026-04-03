import React, {useState, useEffect} from 'react';
import {ScrollView, RefreshControl, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useMainScreenCustomer} from './hooks/useMainScreenCustomer';
import {logEvent, MainScreenEvents, trackScreenView} from '../../utils/analytics';

// Компоненты блоков
import WelcomeHeader from './components/WelcomeHeader';
import HeroSection from './components/HeroSection';
import PrimaryCTA from './components/PrimaryCTA';
import AIDesignBanner from './components/AIDesignBanner';
import CategoriesGrid from './components/CategoriesGrid';
import VerificationBottomSheet from './components/VerificationBottomSheet';
import FadeInView from './components/FadeInView';
import ErrorMessage from './components/ErrorMessage';

// Модалка для выбора категории
import BottomSheet from '../../components/BottomSheet';
import Text from '../../components/Text';
import {TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';

export default function MainCustomer({navigation}) {
  const insets = useSafeAreaInsets();
  const {
    loading,
    refreshing,
    error,
    userData,
    notificationsCount,
    handleRefresh,
    retry,
  } = useMainScreenCustomer(navigation);

  // State для bottom sheet категории
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categorySheetVisible, setCategorySheetVisible] = useState(false);
  
  // State для bottom sheet верификации
  const [verificationSheetVisible, setVerificationSheetVisible] = useState(false);

  // Трекинг открытия экрана
  useEffect(() => {
    trackScreenView('MainCustomer', {
      user_type: 'customer',
    });
    logEvent(MainScreenEvents.SCREEN_VIEW);
  }, []);

  // Обработчики навигации
  const handleNotificationsPress = () => {
    logEvent(MainScreenEvents.NOTIFICATION_CLICK);
    navigation.navigate('Notifications');
  };

  const handleAvatarPress = () => {
    logEvent(MainScreenEvents.AVATAR_CLICK);
    navigation.navigate('ProfileScreen');
  };

  const handleCreateOrderPress = () => {
    logEvent(MainScreenEvents.CREATE_ORDER_CLICK);
    navigation.navigate('CreateOrder');
  };

  const handleAIDesignPress = () => {
    logEvent(MainScreenEvents.AI_DESIGN_CLICK);
    navigation.navigate('DesignGeneration');
  };

  const handleVerificationPress = () => {
    logEvent(MainScreenEvents.VERIFICATION_INFO_OPEN);
    setVerificationSheetVisible(true);
  };

  const handleQuickSearchPress = () => {
    logEvent(MainScreenEvents.QUICK_SEARCH_CLICK);
    navigation.navigate('SearchOrder');
  };

  const handleCategoryPress = category => {
    logEvent(MainScreenEvents.CATEGORY_CLICK, {
      category_id: category.id,
      category_name: category.name,
    });
    // Сразу переходим на создание заказа с предвыбранной категорией
    navigation.navigate('CreateOrder', {
      preselectedCategoryId: category.id,
    });
  };

  const handleViewAllCategories = () => {
    logEvent(MainScreenEvents.VIEW_ALL_CATEGORIES);
    // TODO: Показать все категории в bottom sheet
    console.log('Show all categories');
  };

  const handleCreateOrderInCategory = () => {
    logEvent(MainScreenEvents.CREATE_ORDER_IN_CATEGORY, {
      category_id: selectedCategory?.id,
      category_name: selectedCategory?.name,
    });
    setCategorySheetVisible(false);
    // Переход на создание заказа с предвыбранной категорией
    navigation.navigate('CreateOrder', {
      categoryId: selectedCategory?.id,
    });
  };

  const handleViewWorkersInCategory = () => {
    logEvent(MainScreenEvents.VIEW_WORKERS_IN_CATEGORY, {
      category_id: selectedCategory?.id,
      category_name: selectedCategory?.name,
    });
    setCategorySheetVisible(false);
    // Переход на поиск исполнителей с фильтром по категории
    navigation.navigate('SearchOrder', {
      categoryId: selectedCategory?.id,
    });
  };

  // Если есть ошибка и не идет обновление - показываем экран ошибки
  if (error && !refreshing) {
    return (
      <View style={{flex: 1}}>
        <ErrorMessage message={error} onRetry={retry} />
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{paddingBottom: insets.bottom + 80}}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#3B82F6"
            colors={['#3B82F6']}
          />
        }>
        {/* Блок 1: Welcome Header */}
        <FadeInView delay={0}>
          <WelcomeHeader
            userData={userData}
            notificationsCount={notificationsCount}
            onNotificationsPress={handleNotificationsPress}
            onAvatarPress={handleAvatarPress}
          />
        </FadeInView>

        {/* Блок 3: Hero Section */}
        <FadeInView delay={100}>
          <HeroSection
            onVerificationPress={handleVerificationPress}
            onAIDesignPress={handleAIDesignPress}
            onQuickSearchPress={handleQuickSearchPress}
          />
        </FadeInView>

        {/* Блок 4: Primary CTA */}
        <FadeInView delay={200}>
          <PrimaryCTA onPress={handleCreateOrderPress} />
        </FadeInView>

        {/* Блок 5: AI Design Banner */}
        <FadeInView delay={300}>
          <AIDesignBanner onPress={handleAIDesignPress} />
        </FadeInView>

        {/* Блок 6: Categories Grid */}
        <FadeInView delay={400}>
          <CategoriesGrid
            onCategoryPress={handleCategoryPress}
            onViewAllPress={handleViewAllCategories}
          />
        </FadeInView>

        {/* Дополнительный отступ внизу */}
        <View style={{height: 32}} />
      </ScrollView>

      {/* Bottom Sheet для выбора действия с категорией */}
      <BottomSheet
        visible={categorySheetVisible}
        onClose={() => setCategorySheetVisible(false)}
        height={380}>
        <View style={localStyles.sheetContent}>
          {/* Иконка категории */}
          <View style={localStyles.sheetIconContainer}>
            <Ionicons
              name={selectedCategory?.icon || 'briefcase'}
              size={40}
              color="#111827"
            />
          </View>

          {/* Название категории */}
          <Text style={localStyles.sheetTitle}>
            {selectedCategory?.name || ''}
          </Text>

          {/* Описание */}
          <Text style={localStyles.sheetDescription}>
            Найдите проверенных исполнителей или создайте заказ в этой
            категории
          </Text>

          {/* Кнопка "Создать заказ" */}
          <TouchableOpacity
            style={localStyles.sheetButton}
            onPress={handleCreateOrderInCategory}
            activeOpacity={0.9}>
            <LinearGradient
              colors={['#10B981', '#059669']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={localStyles.sheetButtonGradient}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={localStyles.sheetButtonText}>Создать заказ</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Кнопка "Смотреть исполнителей" */}
          <TouchableOpacity
            style={localStyles.sheetButtonOutline}
            onPress={handleViewWorkersInCategory}
            activeOpacity={0.7}>
            <Ionicons name="people" size={20} color="#3B82F6" />
            <Text style={localStyles.sheetButtonOutlineText}>
              Смотреть исполнителей
            </Text>
          </TouchableOpacity>

          {/* Кнопка "Закрыть" */}
          <TouchableOpacity
            style={localStyles.sheetCloseButton}
            onPress={() => setCategorySheetVisible(false)}
            activeOpacity={0.7}>
            <Text style={localStyles.sheetCloseButtonText}>Закрыть</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      {/* Bottom Sheet для информации о верификации */}
      <VerificationBottomSheet
        visible={verificationSheetVisible}
        onClose={() => setVerificationSheetVisible(false)}
      />
    </View>
  );
}

const localStyles = StyleSheet.create({
  sheetContent: {
    padding: 24,
    alignItems: 'center',
  },
  sheetIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  sheetDescription: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  sheetButton: {
    width: '100%',
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  sheetButtonGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  sheetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  sheetButtonOutline: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  sheetButtonOutlineText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
    marginLeft: 8,
  },
  sheetCloseButton: {
    paddingVertical: 12,
  },
  sheetCloseButtonText: {
    fontSize: 15,
    color: '#6B7280',
  },
});

