import React, {useState, useEffect, useRef} from 'react';
import {View, TouchableOpacity, Linking, ActivityIndicator, Animated, ScrollView} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import {formatPrice} from '../../utils/orderUtils';
import {notifySuccess, notifyError} from '../../services/notify';
import {
  PremiumCard,
  CardContent,
  CardTitle,
  ActionButton,
  InfoBadge,
  SectionDivider,
  PriceDisplay,
} from '../premium';

export default function Step1Component({
  orderData,
  stepData,
  updateStepData,
  onNextStep,
  openModal,
  navigation,
  t,
  currentStep,
  activeTab,
}) {
  const [notes, setNotes] = useState(() => {
    return stepData[1]?.notes || '';
  });
  const [isSaving, setIsSaving] = useState(false);
  const [savedStatus, setSavedStatus] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const savedTimeoutRef = useRef(null);
  
  // Анимации для премиум эффектов
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Анимация появления компонента
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Определяем, заблокирована ли кнопка Next Step
  const isStepCompleted = currentStep > activeTab;
  const isButtonDisabled = isStepCompleted || isSaving;

  const handleSaveNotes = async () => {
    console.log('Step1Component: Saving notes:', notes);
    setIsSaving(true);
    setSavedStatus(false);
    
    try {
      const success = await updateStepData(1, {notes});
      console.log('Step1Component: Save result:', success);
      
      if (success) {
        setSavedStatus(true);
        setHasUnsavedChanges(false);
        notifySuccess(t('Success'), t('Comment saved successfully'));
        
        // Скрываем индикатор "Сохранено" через 3 секунды
        if (savedTimeoutRef.current) {
          clearTimeout(savedTimeoutRef.current);
        }
        savedTimeoutRef.current = setTimeout(() => {
          setSavedStatus(false);
        }, 3000);
      } else {
        notifyError(t('Error'), t('Failed to save comment'));
      }
    } catch (error) {
      console.error('Step1Component: Error saving notes:', error);
      notifyError(t('Error'), t('Failed to save comment'));
    } finally {
      setIsSaving(false);
    }
    
    return success;
  };

  // Очистка таймера при unmount
  useEffect(() => {
    return () => {
      if (savedTimeoutRef.current) {
        clearTimeout(savedTimeoutRef.current);
      }
    };
  }, []);

  const handleNextStep = async () => {
    console.log('Step1Component: Next step clicked, current notes:', notes);

    // Пытаемся сохранить заметки, но не блокируем переход при ошибке
    try {
      await handleSaveNotes();
      console.log('Step1Component: Notes saved successfully');
    } catch (error) {
      console.log(
        'Step1Component: Failed to save notes, but proceeding anyway:',
        error,
      );
    }

    console.log('Step1Component: Calling onNextStep');
    onNextStep();
  };

  const handleNotesChange = text => {
    console.log('Step1Component: Notes changed to:', text);
    setNotes(text);
    setHasUnsavedChanges(true);
    setSavedStatus(false);
  };

  const handleCallCustomer = () => {
    if (orderData.customer?.phone) {
      Linking.openURL(`tel:${orderData.customer.phone}`);
    }
  };

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: fadeAnim,
        transform: [{scale: scaleAnim}, {translateY: slideAnim}],
      }}>
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}>
        
        {/* Подсказка для пользователя */}
        <View
          style={{
            backgroundColor: '#EFF6FF',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 12,
            marginBottom: 20,
            borderLeftWidth: 4,
            borderLeftColor: '#3B82F6',
          }}>
          <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 10}}>
            <Ionicons name="information-circle" size={20} color="#3B82F6" />
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                color: '#1E40AF',
                lineHeight: 18,
              }}>
              💡 {t('Review order details and contact the customer to clarify requirements')}
            </Text>
          </View>
        </View>

        {/* Кнопка просмотра полной информации о заказе - Premium */}
        <TouchableOpacity
          onPress={() => navigation.navigate('MediatorOrderDetails', {
            orderId: orderData.id,
            isAvailable: false,
          })}
          style={{
            position: 'relative',
            overflow: 'hidden',
            marginBottom: 20,
          }}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 14,
              paddingHorizontal: 20,
              borderRadius: 12,
              gap: 8,
              shadowColor: '#3B82F6',
              shadowOffset: {width: 0, height: 4},
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            }}>
            <Ionicons name="eye-outline" size={22} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 15,
                fontWeight: '700',
                color: '#FFFFFF',
                letterSpacing: 0.3,
              }}>
              {t('View Order Details')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Информация о заказе - Compact Premium Card */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent style={{padding: 12}}>
            {/* Title - компактный */}
            <View style={{marginBottom: 10}}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: '#111827',
                  lineHeight: 22,
                  marginBottom: 8,
                }}>
                {orderData.title}
              </Text>
            </View>

            {/* Budget - компактный */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 8,
                gap: 8,
              }}>
              <Ionicons name="cash-outline" size={16} color="#3B82F6" />
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: '#3B82F6',
                  lineHeight: 20,
                }}>
                {t('Budget')}: {formatPrice(orderData.max_amount)}
              </Text>
            </View>

            {/* Location - компактный */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: orderData.description ? 8 : 0,
                gap: 8,
              }}>
              <Ionicons name="location" size={16} color="#EF4444" />
              <Text
                style={{
                  flex: 1,
                  fontSize: 13,
                  color: '#6B7280',
                  lineHeight: 18,
                }}
                numberOfLines={1}>
                {orderData.city}, {orderData.address}
              </Text>
            </View>

            {/* Description - компактный */}
            {orderData.description && (
              <View
                style={{
                  marginTop: 8,
                  paddingTop: 8,
                  borderTopWidth: 1,
                  borderTopColor: '#F3F4F6',
                }}>
                <Text
                  style={{
                    fontSize: 13,
                    color: '#6B7280',
                    lineHeight: 18,
                  }}
                  numberOfLines={2}>
                  {orderData.description}
                </Text>
              </View>
            )}
          </CardContent>
        </PremiumCard>

        {/* Контакты заказчика - Compact Premium Card */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent style={{padding: 12}}>
            {/* Name - компактный */}
            <View style={{marginBottom: 10}}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '700',
                  color: '#111827',
                  lineHeight: 20,
                }}>
                👤 {orderData.customer?.name || t('Customer')}
              </Text>
            </View>

            {/* Phone - компактный */}
            <TouchableOpacity
              onPress={handleCallCustomer}
              disabled={!orderData.customer?.phone}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: orderData.customer?.email ? 8 : 0,
                gap: 8,
              }}>
              <Ionicons name="call" size={16} color="#3B82F6" />
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#3B82F6',
                  lineHeight: 18,
                }}
                numberOfLines={1}>
                {orderData.customer?.phone || t('Phone not available')}
              </Text>
              {orderData.customer?.phone && (
                <Ionicons name="chevron-forward" size={16} color="#3B82F6" />
              )}
            </TouchableOpacity>

            {/* Email - компактный */}
            {orderData.customer?.email && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}>
                <Ionicons name="mail" size={16} color="#6B7280" />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13,
                    color: '#6B7280',
                    lineHeight: 18,
                  }}
                  numberOfLines={1}>
                  {orderData.customer.email}
                </Text>
              </View>
            )}
          </CardContent>
        </PremiumCard>

        {/* Кнопки действий - Premium */}
        <View style={{gap: 12, marginBottom: 20}}>
          {/* Return to App */}
          <TouchableOpacity
            onPress={() => openModal('returnToApp')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              paddingVertical: 14,
              paddingHorizontal: 20,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: '#3B82F6',
              gap: 8,
              shadowColor: '#3B82F6',
              shadowOffset: {width: 0, height: 2},
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 3,
            }}>
            <Ionicons name="arrow-undo" size={20} color="#3B82F6" />
            <Text
              style={{
                fontSize: 15,
                fontWeight: '600',
                color: '#3B82F6',
              }}>
              {t('Return to App')}
            </Text>
          </TouchableOpacity>

          {/* Archive */}
          <TouchableOpacity
            onPress={() => openModal('archive')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              paddingVertical: 14,
              paddingHorizontal: 20,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: '#EF4444',
              gap: 8,
              shadowColor: '#EF4444',
              shadowOffset: {width: 0, height: 2},
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 3,
            }}>
            <Ionicons name="archive" size={20} color="#EF4444" />
            <Text
              style={{
                fontSize: 15,
                fontWeight: '600',
                color: '#EF4444',
              }}>
              {t('Archive')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Next Step Button - Premium */}
        <TouchableOpacity
          onPress={() => {
            if (!isButtonDisabled) {
              handleNextStep();
            }
          }}
          disabled={isButtonDisabled}
          style={{
            position: 'relative',
            overflow: 'hidden',
            opacity: isButtonDisabled ? 0.6 : 1,
          }}>
          <LinearGradient
            colors={isStepCompleted ? ['#10B981', '#059669'] : ['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 12,
              gap: 10,
              shadowColor: isStepCompleted ? '#10B981' : '#3B82F6',
              shadowOffset: {width: 0, height: 4},
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            }}>
            {isSaving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: '#FFFFFF',
                    letterSpacing: 0.3,
                  }}>
                  {isStepCompleted ? t('Step Completed') : t('Next Step')}
                </Text>
                <Ionicons
                  name={isStepCompleted ? 'checkmark-circle' : 'arrow-forward'}
                  size={24}
                  color="#FFFFFF"
                />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </Animated.View>
  );
}

