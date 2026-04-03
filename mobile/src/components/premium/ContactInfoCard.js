import React from 'react';
import {View, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import PremiumCard from './PremiumCard';
import CardTitle from './CardTitle';
import CardContent from './CardContent';

/**
 * Карточка контактной информации исполнителя
 * 
 * @component
 * @example
 * <ContactInfoCard
 *   contactsAvailable={true}
 *   phone="+971501234567"
 *   email="executor@example.com"
 *   onCall={() => handleCall()}
 *   onMessage={() => handleMessage()}
 *   t={(key) => translate(key)}
 * />
 */
export default function ContactInfoCard({
  contactsAvailable = false,
  phone,
  email,
  onCall,
  onMessage,
  onReport,
  t = key => key,
}) {
  return (
    <PremiumCard>
      <CardTitle title={t('Contact Information')} />

      <CardContent>
        {contactsAvailable ? (
          <>
            {/* Телефон */}
            {phone && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 12,
                }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#EFF6FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name="call" size={20} color="#3B82F6" />
                </View>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: '#111827',
                    fontWeight: '500',
                  }}>
                  {phone}
                </Text>
              </View>
            )}

            {/* Email */}
            {email && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 12,
                }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#EFF6FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name="mail" size={20} color="#3B82F6" />
                </View>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: '#111827',
                    fontWeight: '500',
                  }}>
                  {email}
                </Text>
              </View>
            )}

            {/* Кнопки Call и Message */}
            {phone && (
              <View style={{flexDirection: 'row', gap: 10}}>
                <TouchableOpacity
                  style={{flex: 1}}
                  onPress={onCall}
                  activeOpacity={0.8}>
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                    style={{
                      paddingVertical: 12,
                      borderRadius: 10,
                      alignItems: 'center',
                      flexDirection: 'row',
                      justifyContent: 'center',
                      gap: 8,
                      shadowColor: '#10B981',
                      shadowOffset: {width: 0, height: 4},
                      shadowOpacity: 0.25,
                      shadowRadius: 8,
                      elevation: 4,
                    }}>
                    <Ionicons name="call" size={18} color="#FFFFFF" />
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontWeight: '600',
                        fontSize: 14,
                      }}>
                      {t('Call')}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{flex: 1}}
                  onPress={onMessage}
                  activeOpacity={0.8}>
                  <View
                    style={{
                      paddingVertical: 12,
                      borderRadius: 10,
                      alignItems: 'center',
                      flexDirection: 'row',
                      justifyContent: 'center',
                      gap: 8,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1.5,
                      borderColor: '#10B981',
                    }}>
                    <Ionicons name="chatbubble" size={18} color="#10B981" />
                    <Text
                      style={{
                        color: '#10B981',
                        fontWeight: '600',
                        fontSize: 14,
                      }}>
                      {t('Message')}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </>
        ) : (
          /* Предупреждение о недоступности контактов */
          <View
            style={{
              backgroundColor: '#FEF3C7',
              borderRadius: 10,
              padding: 14,
              borderWidth: 1,
              borderColor: '#FDE68A',
              flexDirection: 'row',
              gap: 12,
              alignItems: 'center',
            }}>
            <Ionicons name="lock-closed" size={20} color="#D97706" />
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                color: '#78350F',
                fontWeight: '500',
                lineHeight: 18,
              }}>
              {t('Executor contacts will be available after customer sends their contacts')}
            </Text>
          </View>
        )}
      </CardContent>

      {/* Кнопка Report */}
      {onReport && (
        <CardContent style={{paddingTop: 0}}>
          <TouchableOpacity
            style={{
              paddingVertical: 12,
              borderRadius: 10,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FEE2E2',
            }}
            onPress={onReport}
            activeOpacity={0.8}>
            <Ionicons name="flag" size={18} color="#EF4444" />
            <Text
              style={{
                color: '#EF4444',
                fontWeight: '600',
                fontSize: 14,
              }}>
              {t('Report')}
            </Text>
          </TouchableOpacity>
        </CardContent>
      )}
    </PremiumCard>
  );
}


