import React from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StatusBar,
  ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * Premium Dialog Component - Топовый диалог 2025
 * 
 * @param {boolean} visible - Видимость диалога
 * @param {string} title - Заголовок
 * @param {string} message - Сообщение
 * @param {string} icon - Иконка (ionicons name)
 * @param {string} iconColor - Цвет иконки
 * @param {string} iconBgColor - Цвет фона иконки
 * @param {Array} buttons - Массив кнопок [{text, onPress, style: 'primary'|'secondary'|'danger'}]
 * @param {function} onDismiss - Колбэк при закрытии
 * @param {function} onClose - Колбэк при закрытии (алиас для onDismiss)
 * @param {boolean} dismissable - Можно ли закрыть нажатием вне диалога
 * @param {ReactNode} children - Кастомное содержимое диалога
 */
const PremiumDialog = ({
  visible = false,
  title,
  message,
  icon,
  iconColor = '#3B82F6',
  iconBgColor = '#EFF6FF',
  buttons = [],
  onDismiss,
  onClose,
  dismissable = true,
  children,
}) => {
  const handleBackdropPress = () => {
    if (dismissable && (onDismiss || onClose)) {
      (onDismiss || onClose)();
    }
  };
  
  const handleClose = () => {
    if (onDismiss || onClose) {
      (onDismiss || onClose)();
    }
  };

  const getButtonStyle = (buttonStyle) => {
    switch (buttonStyle) {
      case 'primary':
        return {
          gradient: ['#3B82F6', '#2563EB'],
          textColor: '#FFFFFF',
          border: false,
        };
      case 'danger':
        return {
          gradient: ['#EF4444', '#DC2626'],
          textColor: '#FFFFFF',
          border: false,
        };
      case 'success':
        return {
          gradient: ['#10B981', '#059669'],
          textColor: '#FFFFFF',
          border: false,
        };
      case 'secondary':
      default:
        return {
          gradient: null,
          textColor: '#6B7280',
          border: true,
          borderColor: '#E5E7EB',
          bgColor: '#FFFFFF',
        };
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleBackdropPress}>
      <StatusBar
        backgroundColor="rgba(0, 0, 0, 0.5)"
        barStyle="light-content"
      />
      <TouchableWithoutFeedback onPress={handleBackdropPress}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}>
          <TouchableWithoutFeedback>
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 20,
                width: '100%',
                maxWidth: 400,
                maxHeight: '80%',
                shadowColor: '#000',
                shadowOffset: {width: 0, height: 8},
                shadowOpacity: 0.2,
                shadowRadius: 16,
                elevation: 8,
              }}>
              {/* Заголовок с кнопкой закрытия */}
              {(title || onClose || onDismiss) && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: children ? 16 : 12,
                    borderBottomWidth: children ? 1 : 0,
                    borderBottomColor: '#F3F4F6',
                  }}>
                  {title && (
                    <Text
                      style={{
                        fontSize: 18,
                        fontWeight: '700',
                        color: '#111827',
                        flex: 1,
                      }}>
                      {title}
                    </Text>
                  )}
                  {(onClose || onDismiss) && (
                    <TouchableOpacity
                      onPress={handleClose}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: '#F3F4F6',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginLeft: 12,
                      }}>
                      <Ionicons name="close" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* Кастомное содержимое */}
              {children ? (
                <ScrollView
                  style={{
                    maxHeight: 500,
                  }}
                  contentContainerStyle={{
                    padding: 20,
                  }}
                  showsVerticalScrollIndicator={false}>
                  {children}
                </ScrollView>
              ) : (
                <View style={{padding: 24}}>
                  {/* Иконка */}
                  {icon && (
                    <View
                      style={{
                        alignSelf: 'center',
                        marginBottom: 20,
                      }}>
                      <View
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 32,
                          backgroundColor: iconBgColor,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <Ionicons name={icon} size={32} color={iconColor} />
                      </View>
                    </View>
                  )}

                  {/* Сообщение */}
                  {message && (
                    <Text
                      style={{
                        fontSize: 15,
                        lineHeight: 22,
                        color: '#6B7280',
                        textAlign: 'center',
                        marginBottom: 24,
                      }}>
                      {message}
                    </Text>
                  )}

                  {/* Кнопки */}
                  {buttons.length > 0 && (
                    <View
                      style={{
                        flexDirection: buttons.length <= 2 ? 'row' : 'column',
                        gap: 12,
                      }}>
                      {buttons.map((button, index) => {
                        const btnStyle = getButtonStyle(button.style);

                        return (
                          <TouchableOpacity
                            key={index}
                            style={{
                              flex: buttons.length <= 2 ? 1 : undefined,
                              position: 'relative',
                              paddingVertical: 14,
                              paddingHorizontal: 20,
                              borderRadius: 12,
                              alignItems: 'center',
                              justifyContent: 'center',
                              overflow: 'hidden',
                              borderWidth: btnStyle.border ? 1.5 : 0,
                              borderColor: btnStyle.borderColor || 'transparent',
                              backgroundColor: btnStyle.bgColor || 'transparent',
                            }}
                            onPress={() => {
                              button.onPress && button.onPress();
                            }}>
                            {btnStyle.gradient && (
                              <LinearGradient
                                colors={btnStyle.gradient}
                                start={{x: 0, y: 0}}
                                end={{x: 1, y: 1}}
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  bottom: 0,
                                }}
                              />
                            )}
                            <Text
                              style={{
                                fontSize: 16,
                                fontWeight: '600',
                                color: btnStyle.textColor,
                              }}>
                              {button.text}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default PremiumDialog;

