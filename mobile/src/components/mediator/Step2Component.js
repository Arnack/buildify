import React, {useState, useEffect, useRef} from 'react';
import {View, TouchableOpacity, Animated, ScrollView, TextInput, ActivityIndicator} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import {formatPrice} from '../../utils/orderUtils';
import {
  PremiumCard,
  CardContent,
  SectionDivider,
  PremiumAlertDialog,
  PremiumConfirmDialog,
} from '../premium';

export default function Step2Component({
  orderData,
  stepData,
  updateStepData,
  onNextStep,
  openModal,
  navigation,
  t,
}) {
  const [executorName, setExecutorName] = useState(() => {
    return stepData[2]?.executor_contact_name || '';
  });
  const [executorPhone, setExecutorPhone] = useState(() => {
    return stepData[2]?.executor_contact_phone || '';
  });
  const [executorCost, setExecutorCost] = useState(() => {
    return stepData[2]?.executor_cost?.toString() || '';
  });
  const [margin, setMargin] = useState(0);
  const [notes, setNotes] = useState(() => {
    return stepData[2]?.notes || '';
  });
  const [isSaving, setIsSaving] = useState(false);
  
  // Состояния для премиум диалогов
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showWarningDialog, setShowWarningDialog] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [pendingSave, setPendingSave] = useState(false);
  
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

  // Автоматический расчет маржи
  useEffect(() => {
    const cost = parseFloat(executorCost) || 0;
    const budget = orderData?.max_amount || 0;
    const calculatedMargin = budget - cost;
    setMargin(calculatedMargin);
  }, [executorCost, orderData?.max_amount]);

  const handleSaveData = async () => {
    // Валидация
    if (!executorName.trim()) {
      setErrorMessage(t('Executor name is required'));
      setShowErrorDialog(true);
      return false;
    }
    if (!executorPhone.trim()) {
      setErrorMessage(t('Executor phone is required'));
      setShowErrorDialog(true);
      return false;
    }
    if (!executorCost.trim()) {
      setErrorMessage(t('Executor cost is required'));
      setShowErrorDialog(true);
      return false;
    }

    const cost = parseFloat(executorCost);
    if (isNaN(cost) || cost <= 0) {
      setErrorMessage(t('Please enter valid executor cost'));
      setShowErrorDialog(true);
      return false;
    }

    if (cost >= (orderData?.max_amount || 0)) {
      setWarningMessage(t('Executor cost is equal or higher than budget. Continue?'));
      setShowWarningDialog(true);
      setPendingSave(true);
      return false;
    }

    return await saveData();
  };

  const saveData = async () => {
    setIsSaving(true);
    const success = await updateStepData(2, {
      executor_contact_name: executorName.trim(),
      executor_contact_phone: executorPhone.trim(),
      executor_cost: parseFloat(executorCost),
      notes,
    });
    setIsSaving(false);
    return success;
  };

  const handleNextStep = async () => {
    const success = await handleSaveData();
    if (success) {
      onNextStep();
    }
  };

  const handleCostChange = text => {
    setExecutorCost(text);
  };

  const handleNameChange = text => {
    setExecutorName(text);
  };

  const handlePhoneChange = text => {
    setExecutorPhone(text);
  };

  const handleNotesChange = text => {
    setNotes(text);
  };

  const handleSearchExecutors = () => {
    // Навигация к экрану поиска исполнителей
    navigation.navigate('MediatorExecutorSearch', {
      orderId: orderData.id,
      orderData: orderData,
      onSelectExecutor: executor => {
        setExecutorName(executor.name);
        setExecutorPhone(executor.phone);
        // Автоматически сохраняем данные при выборе исполнителя
        updateStepData(2, {
          executor_contact_name: executor.name,
          executor_contact_phone: executor.phone,
        });
      },
    });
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
            backgroundColor: '#FEF3C7',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 12,
            marginBottom: 20,
            borderLeftWidth: 4,
            borderLeftColor: '#F59E0B',
          }}>
          <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 10}}>
            <Ionicons name="bulb" size={20} color="#D97706" />
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                color: '#92400E',
                lineHeight: 18,
              }}>
              💡 {t('Find an executor and negotiate the price. Your margin will be calculated automatically')}
            </Text>
          </View>
        </View>

        {/* Информация из предыдущего шага - Compact */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent style={{padding: 12}}>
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

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}>
              <Ionicons name="person" size={16} color="#6B7280" />
              <Text
                style={{
                  fontSize: 13,
                  color: '#6B7280',
                  lineHeight: 18,
                }}>
                {t('Customer')}: {orderData.customer?.name}
              </Text>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Кнопка поиска исполнителя - Premium */}
        <TouchableOpacity
          onPress={handleSearchExecutors}
          style={{
            position: 'relative',
            overflow: 'hidden',
            marginBottom: 20,
          }}>
          <LinearGradient
            colors={['#10B981', '#059669']}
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
              shadowColor: '#10B981',
              shadowOffset: {width: 0, height: 4},
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            }}>
            <Ionicons name="search" size={22} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 15,
                fontWeight: '700',
                color: '#FFFFFF',
                letterSpacing: 0.3,
              }}>
              {t('Search in App')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Форма исполнителя - Premium Inputs */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent style={{padding: 16}}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: '#111827',
                marginBottom: 16,
              }}>
              {t('Executor Information')}
            </Text>

            {/* Executor Name */}
            <View style={{marginBottom: 16}}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: '#6B7280',
                  marginBottom: 8,
                }}>
                {t('Executor Name')} <Text style={{color: '#EF4444'}}>*</Text>
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1,
                  borderColor: executorName ? '#3B82F6' : '#E5E7EB',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 4,
                }}>
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={executorName ? '#3B82F6' : '#9CA3AF'}
                />
                <TextInput
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: '#111827',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                  }}
                  placeholder={t('Enter executor full name')}
                  placeholderTextColor="#9CA3AF"
                  value={executorName}
                  onChangeText={handleNameChange}
                />
              </View>
            </View>

            {/* Executor Phone */}
            <View style={{marginBottom: 16}}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: '#6B7280',
                  marginBottom: 8,
                }}>
                {t('Executor Phone')} <Text style={{color: '#EF4444'}}>*</Text>
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1,
                  borderColor: executorPhone ? '#3B82F6' : '#E5E7EB',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 4,
                }}>
                <Ionicons
                  name="call-outline"
                  size={20}
                  color={executorPhone ? '#3B82F6' : '#9CA3AF'}
                />
                <TextInput
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: '#111827',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                  }}
                  placeholder={t('Enter executor phone number')}
                  placeholderTextColor="#9CA3AF"
                  value={executorPhone}
                  onChangeText={handlePhoneChange}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            {/* Executor Cost */}
            <View>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: '#6B7280',
                  marginBottom: 8,
                }}>
                {t('Executor Cost')} <Text style={{color: '#EF4444'}}>*</Text>
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1,
                  borderColor: executorCost ? '#3B82F6' : '#E5E7EB',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 4,
                }}>
                <Ionicons
                  name="cash-outline"
                  size={20}
                  color={executorCost ? '#3B82F6' : '#9CA3AF'}
                />
                <TextInput
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: '#111827',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                  }}
                  placeholder={t('Enter executor cost in AED')}
                  placeholderTextColor="#9CA3AF"
                  value={executorCost}
                  onChangeText={handleCostChange}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Расчет маржи - Premium Card */}
        <PremiumCard style={{marginBottom: 16}}>
          <CardContent style={{padding: 16}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 16,
                gap: 8,
              }}>
              <Ionicons name="calculator" size={20} color="#3B82F6" />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: '#111827',
                }}>
                {t('Margin Calculation')}
              </Text>
            </View>

            {/* Order Budget */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}>
              <Text
                style={{
                  fontSize: 14,
                  color: '#6B7280',
                  lineHeight: 20,
                }}>
                {t('Order Budget')}:
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: '#111827',
                  lineHeight: 20,
                }}>
                {formatPrice(orderData.max_amount)}
              </Text>
            </View>

            {/* Executor Cost */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}>
              <Text
                style={{
                  fontSize: 14,
                  color: '#6B7280',
                  lineHeight: 20,
                }}>
                {t('Executor Cost')}:
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: '#EF4444',
                  lineHeight: 20,
                }}>
                -{formatPrice(parseFloat(executorCost) || 0)}
              </Text>
            </View>

            <SectionDivider style={{marginVertical: 12}} />

            {/* Your Margin - Premium Highlight */}
            <View
              style={{
                backgroundColor: margin >= 0 ? '#F0FDF4' : '#FEE2E2',
                borderRadius: 10,
                padding: 12,
                borderWidth: 2,
                borderColor: margin >= 0 ? '#BBF7D0' : '#FECACA',
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <Ionicons
                    name={margin >= 0 ? 'trending-up' : 'trending-down'}
                    size={20}
                    color={margin >= 0 ? '#10B981' : '#EF4444'}
                  />
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '700',
                      color: '#111827',
                    }}>
                    {t('Your Margin')}:
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: margin >= 0 ? '#10B981' : '#EF4444',
                  }}>
                  {formatPrice(margin)}
                </Text>
              </View>
            </View>
          </CardContent>
        </PremiumCard>

        {/* Заметки - Premium Input */}
        <PremiumCard style={{marginBottom: 20}}>
          <CardContent style={{padding: 16}}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '600',
                color: '#6B7280',
                marginBottom: 8,
              }}>
              {t('Notes')}
            </Text>
            <View
              style={{
                backgroundColor: '#F9FAFB',
                borderWidth: 1,
                borderColor: notes ? '#3B82F6' : '#E5E7EB',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}>
              <TextInput
                style={{
                  fontSize: 14,
                  color: '#111827',
                  minHeight: 80,
                  textAlignVertical: 'top',
                }}
                placeholder={t('Add notes about executor negotiation...')}
                placeholderTextColor="#9CA3AF"
                value={notes}
                onChangeText={handleNotesChange}
                multiline
                numberOfLines={3}
              />
            </View>
          </CardContent>
        </PremiumCard>

        {/* Кнопки действий - Premium */}
        <View style={{gap: 12, marginBottom: 20}}>
          {/* Return to App & Archive */}
          <View style={{flexDirection: 'row', gap: 12}}>
            <TouchableOpacity
              onPress={() => openModal('returnToApp')}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FFFFFF',
                borderWidth: 2,
                borderColor: '#3B82F6',
                borderRadius: 12,
                paddingVertical: 12,
                paddingHorizontal: 16,
                gap: 6,
                shadowColor: '#3B82F6',
                shadowOffset: {width: 0, height: 2},
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
              }}>
              <Ionicons name="arrow-back-circle-outline" size={20} color="#3B82F6" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#3B82F6',
                }}>
                {t('Return to App')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => openModal('archive')}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FFFFFF',
                borderWidth: 2,
                borderColor: '#EF4444',
                borderRadius: 12,
                paddingVertical: 12,
                paddingHorizontal: 16,
                gap: 6,
                shadowColor: '#EF4444',
                shadowOffset: {width: 0, height: 2},
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
              }}>
              <Ionicons name="archive-outline" size={20} color="#EF4444" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#EF4444',
                }}>
                {t('Archive')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Next Step Button */}
          <TouchableOpacity
            onPress={handleNextStep}
            disabled={isSaving}
            style={{
              position: 'relative',
              overflow: 'hidden',
              opacity: isSaving ? 0.6 : 1,
            }}>
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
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
                shadowColor: '#3B82F6',
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
              }}>
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
              )}
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: '#FFFFFF',
                  letterSpacing: 0.3,
                }}>
                {isSaving ? t('Saving...') : t('Next Step')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Premium Dialogs */}
      <PremiumAlertDialog
        visible={showErrorDialog}
        title={t('Error')}
        message={errorMessage}
        onDismiss={() => setShowErrorDialog(false)}
      />

      <PremiumConfirmDialog
        visible={showWarningDialog}
        title={t('Warning')}
        message={warningMessage}
        onConfirm={async () => {
          setShowWarningDialog(false);
          if (pendingSave) {
            setPendingSave(false);
            await saveData();
          }
        }}
        onCancel={() => {
          setShowWarningDialog(false);
          setPendingSave(false);
        }}
        confirmText={t('Continue')}
        cancelText={t('Cancel')}
      />
    </Animated.View>
  );
}

