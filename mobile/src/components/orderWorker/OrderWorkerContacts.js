import React from 'react';
import {View, TouchableOpacity, Alert, Linking} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import {PremiumCard, CardTitle, CardContent, SectionDivider} from '../premium';

/**
 * Компонент для отображения секции контактов заказчика
 * или кнопки отправки контактов исполнителя
 * 
 * @param {Object} props
 * @param {Object} props.author - Данные заказчика
 * @param {number} props.responseStatus - Статус отклика исполнителя
 * @param {boolean} props.processingAction - Флаг обработки действия
 * @param {boolean} props.contactsViewed - Флаг просмотра контактов
 * @param {boolean} props.executorArchived - Флаг архивации заказа исполнителем
 * @param {Function} props.onSendContacts - Обработчик отправки контактов
 * @param {Function} props.onArchive - Обработчик архивации заказа
 * @param {Function} props.t - Функция перевода
 */
const OrderWorkerContacts = ({
  author,
  responseStatus,
  processingAction,
  contactsViewed,
  executorArchived,
  onSendContacts,
  onArchive,
  t,
}) => {
  // Если исполнитель не откликался, не показываем секцию
  if (!responseStatus || responseStatus < 1) {
    return null;
  }

  // Если контакты еще не обменены (status < 3), показываем кнопку отправки контактов
  if (responseStatus < 3) {
    return (
      <PremiumCard>
        <CardTitle>{t('Exchange contacts')}</CardTitle>
        <CardContent>
          <Text
            style={{
              fontSize: 15,
              color: '#6B7280',
              marginBottom: 12,
              lineHeight: 22,
            }}>
            {t('Send your contacts to the customer to proceed with the order')}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: '#3B82F6',
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
              opacity: processingAction || contactsViewed ? 0.6 : 1,
            }}
            onPress={onSendContacts}
            disabled={processingAction || contactsViewed}
            activeOpacity={0.8}>
            {processingAction ? (
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: '600',
                  lineHeight: 20,
                }}>
                {t('Sending')}...
              </Text>
            ) : (
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: '600',
                  lineHeight: 20,
                }}>
                {t('Send contacts')}
              </Text>
            )}
          </TouchableOpacity>
        </CardContent>
      </PremiumCard>
    );
  }

  // Если контакты обменены (status >= 3), показываем контакты заказчика
  if (!author) return null;

  return (
    <PremiumCard>
      <CardTitle>{t('Customer contacts')}</CardTitle>
      <CardContent>
        {/* Телефон */}
        {author.phone && (
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#F3F4F6',
            }}
            onPress={() => {
              Linking.openURL(`tel:${author.phone}`).catch(() => {
                Alert.alert(t('Error'), t('Unable to make a call'));
              });
            }}
            activeOpacity={0.7}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: '#EFF6FF',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
              <Ionicons name="call" size={20} color="#3B82F6" />
            </View>
            <View style={{flex: 1}}>
              <Text
                style={{
                  fontSize: 13,
                  color: '#6B7280',
                  marginBottom: 2,
                  lineHeight: 16,
                }}>
                {t('Phone')}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '500',
                  color: '#111827',
                  lineHeight: 20,
                }}>
                {author.phone}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}

        {/* Email */}
        {author.email && (
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
            }}
            onPress={() => {
              Linking.openURL(`mailto:${author.email}`).catch(() => {
                Alert.alert(t('Error'), t('Unable to send email'));
              });
            }}
            activeOpacity={0.7}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: '#EFF6FF',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
              <Ionicons name="mail" size={20} color="#3B82F6" />
            </View>
            <View style={{flex: 1}}>
              <Text
                style={{
                  fontSize: 13,
                  color: '#6B7280',
                  marginBottom: 2,
                  lineHeight: 16,
                }}>
                {t('Email')}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '500',
                  color: '#111827',
                  lineHeight: 20,
                }}>
                {author.email}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}

        {/* Кнопка архивации */}
        {!executorArchived && onArchive && (
          <>
            <SectionDivider marginVertical={12} />
            <TouchableOpacity
              style={{
                backgroundColor: '#F3F4F6',
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
              }}
              onPress={onArchive}
              activeOpacity={0.8}>
              <Text
                style={{
                  color: '#6B7280',
                  fontSize: 15,
                  fontWeight: '600',
                  lineHeight: 20,
                }}>
                {t('Move to Archive')}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </CardContent>
    </PremiumCard>
  );
};

export default OrderWorkerContacts;


