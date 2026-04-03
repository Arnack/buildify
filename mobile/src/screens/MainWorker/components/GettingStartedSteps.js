import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const GettingStartedSteps = ({
  onStepPress,
  completedSteps = {
    profile: false,
    license: false,
    portfolio: false,
    subscription: false,
    firstResponse: false,
  },
  licenseStatus = null, // Статус лицензии: null (не установлено), 0 (pending - на проверке), 1 (approved - одобрено), 2 (rejected - отклонено), 3 (not required - не требуется/не загружено), 4 (not uploaded - не загружено)
}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const steps = [
    {
      id: 'license',
      number: 1,
      icon: 'document-text-outline',
      iconColor: '#10B981',
      iconBg: '#D1FAE5',
      title: t('worker_onboarding_step2_title'),
      description: t('worker_onboarding_step2_desc'),
      disclaimer: t('worker_onboarding_step2_disclaimer'),
      disclaimerColor: 'blue',
      action: 'PersonalData',
    },
    {
      id: 'portfolio',
      number: 2,
      icon: 'images-outline',
      iconColor: '#8B5CF6',
      iconBg: '#EDE9FE',
      title: t('worker_onboarding_step3_title'),
      description: t('worker_onboarding_step3_desc'),
      disclaimer: t('worker_onboarding_step3_disclaimer'),
      disclaimerColor: 'blue',
      action: 'Portfolio',
    },
    {
      id: 'subscription',
      number: 3,
      icon: 'card-outline',
      iconColor: '#F59E0B',
      iconBg: '#FEF3C7',
      title: t('worker_onboarding_step4_title'),
      description: t('worker_onboarding_step4_desc'),
      action: 'Subscription',
    },
    {
      id: 'firstResponse',
      number: 4,
      icon: 'paper-plane-outline',
      iconColor: '#3B82F6',
      iconBg: '#EBF5FF',
      title: t('worker_onboarding_step5_title'),
      description: t('worker_onboarding_step5_desc'),
      action: 'AvailableOrders',
    },
  ];

  const renderStep = (step, index) => {
    const isCompleted = completedSteps[step.id];
    
    // Специальная логика для лицензии
    let stepState = 'incomplete'; // incomplete, pending, completed, rejected
    let statusText = null;
    let statusColor = null;
    
    if (step.id === 'license' && licenseStatus !== null) {
      if (licenseStatus === 1) {
        // Approved - лицензия верифицирована
        stepState = 'completed';
      } else if (licenseStatus === 0) {
        // Pending - лицензия загружена и ожидает проверки
        stepState = 'pending';
        statusText = t('Awaiting review');
        statusColor = '#F59E0B'; // Orange
      } else if (licenseStatus === 2) {
        // Rejected - лицензия отклонена
        stepState = 'rejected';
        statusText = t('Rejected');
        statusColor = '#EF4444'; // Red
      } else if (licenseStatus === 3 || licenseStatus === 4 || licenseStatus === null) {
        // NotRequired (3), NotUploaded (4), или null - лицензия не загружена
        stepState = 'incomplete';
      }
    } else if (isCompleted) {
      stepState = 'completed';
    }

    return (
      <TouchableOpacity
        key={step.id}
        onPress={() => onStepPress(step.action)}
        activeOpacity={0.7}
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          padding: 16,
          marginBottom: 12,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: 0.05,
          shadowRadius: 4,
          elevation: 2,
          borderWidth: 2,
          borderColor: 
            stepState === 'completed' ? '#10B981' : 
            stepState === 'pending' ? '#F59E0B' :
            stepState === 'rejected' ? '#EF4444' :
            '#F3F4F6',
        }}>
        <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
          {/* Номер шага или галочка */}
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 
                stepState === 'completed' ? '#10B981' : 
                stepState === 'pending' ? '#FEF3C7' :
                stepState === 'rejected' ? '#FEE2E2' :
                step.iconBg,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12,
            }}>
            {stepState === 'completed' ? (
              <Ionicons name="checkmark" size={24} color="#FFFFFF" />
            ) : stepState === 'pending' ? (
              <Ionicons name="time-outline" size={24} color="#F59E0B" />
            ) : stepState === 'rejected' ? (
              <Ionicons name="close-circle-outline" size={24} color="#EF4444" />
            ) : (
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: step.iconColor,
                }}>
                {step.number}
              </Text>
            )}
          </View>

          {/* Иконка */}
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: 
                stepState === 'completed' ? '#D1FAE5' : 
                stepState === 'pending' ? '#FEF3C7' :
                stepState === 'rejected' ? '#FEE2E2' :
                step.iconBg,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12,
            }}>
            <Ionicons 
              name={step.icon} 
              size={24} 
              color={
                stepState === 'completed' ? '#10B981' : 
                stepState === 'pending' ? '#F59E0B' :
                stepState === 'rejected' ? '#EF4444' :
                step.iconColor
              } 
            />
          </View>

          {/* Контент */}
          <View style={{flex: 1, paddingRight: 4}}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#111827',
                marginBottom: 4,
              }}>
              {step.title}
            </Text>
            
            {/* Статус для лицензии */}
            {statusText && (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 4,
                backgroundColor: stepState === 'pending' ? '#FFFBEB' : '#FEF2F2',
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                alignSelf: 'flex-start',
              }}>
                <Ionicons 
                  name={stepState === 'pending' ? 'time-outline' : 'alert-circle-outline'} 
                  size={14} 
                  color={statusColor} 
                  style={{marginRight: 4}}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: statusColor,
                  }}>
                  {statusText}
                </Text>
              </View>
            )}
            
            <Text
              style={{
                fontSize: 14,
                fontWeight: '400',
                color: '#6B7280',
                lineHeight: 20,
                marginBottom: step.disclaimer ? 12 : 0,
              }}>
              {step.description}
            </Text>
          </View>

          {/* Стрелка */}
          <Ionicons
            name="chevron-forward"
            size={20}
            color={
              stepState === 'completed' ? '#10B981' : 
              stepState === 'pending' ? '#F59E0B' :
              stepState === 'rejected' ? '#EF4444' :
              '#D1D5DB'
            }
            style={{marginLeft: 4}}
          />
        </View>

        {/* Disclaimer для шага 2 и 3 - внутри карточки на всю ширину */}
        {step.disclaimer && (
          <View
            style={{
              backgroundColor: step.disclaimerColor === 'blue' ? '#EBF5FF' : '#FEF3C7',
              borderLeftWidth: 3,
              borderLeftColor: step.disclaimerColor === 'blue' ? '#3B82F6' : '#F59E0B',
              borderRadius: 8,
              padding: 12,
              marginTop: 12,
              width: '100%',
            }}>
            <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
              <Ionicons
                name="information-circle"
                size={18}
                color={step.disclaimerColor === 'blue' ? '#3B82F6' : '#F59E0B'}
                style={{marginRight: 8, marginTop: 1}}
              />
              <Text
                style={{
                  flex: 1,
                  fontSize: 12,
                  fontWeight: '500',
                  color: step.disclaimerColor === 'blue' ? '#1E40AF' : '#92400E',
                  lineHeight: 18,
                }}>
                {step.disclaimer}
              </Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        marginHorizontal: 16,
        marginTop: 24,
        marginBottom: 8,
      }}>
      {/* Заголовок блока */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 12,
        }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: '#EBF5FF',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 12,
          }}>
          <Ionicons name="rocket" size={22} color="#3B82F6" />
        </View>
        <View style={{flex: 1}}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: '#111827',
            }}>
            {t('worker_onboarding_title')}
          </Text>
        </View>
      </View>

      {/* Прогресс бар */}
      <View
        style={{
          backgroundColor: '#F3F4F6',
          borderRadius: 8,
          padding: 16,
          marginBottom: 16,
        }}>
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
              fontWeight: '600',
              color: '#6B7280',
            }}>
            {t('worker_onboarding_progress')}
          </Text>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '700',
                    color: '#3B82F6',
                  }}>
                  {['license', 'portfolio', 'subscription', 'firstResponse'].filter(id => completedSteps[id]).length}/4
                </Text>
        </View>
        <View
          style={{
            height: 6,
            backgroundColor: '#E5E7EB',
            borderRadius: 3,
            overflow: 'hidden',
          }}>
                <View
                  style={{
                    height: 6,
                    width: `${
                      (['license', 'portfolio', 'subscription', 'firstResponse'].filter(id => completedSteps[id]).length / 4) * 100
                    }%`,
                    backgroundColor: '#3B82F6',
                    borderRadius: 3,
                  }}
                />
        </View>
      </View>

      {/* Шаги */}
      {steps.map((step, index) => renderStep(step, index))}
    </Animated.View>
  );
};

export default GettingStartedSteps;

