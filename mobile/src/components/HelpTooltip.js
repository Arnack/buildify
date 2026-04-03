import React, {useState} from 'react';
import {
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  ScrollView,
  Dimensions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from './Text';
import LinearGradient from 'react-native-linear-gradient';

const {width} = Dimensions.get('window');

const HelpTooltip = ({title, content, examples = []}) => {
  const [visible, setVisible] = useState(false);

  return (
    <>
      {/* Иконка помощи */}
      <TouchableOpacity
        onPress={() => setVisible(true)}
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: '#EFF6FF',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Ionicons name="help-circle-outline" size={18} color="#3B82F6" />
      </TouchableOpacity>

      {/* Модальное окно */}
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}>
        {/* Затемненный фон */}
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}>
          {/* Прозрачная область для закрытия */}
          <TouchableWithoutFeedback onPress={() => setVisible(false)}>
            <View style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
          </TouchableWithoutFeedback>
          
          {/* Контент модального окна */}
          <View
            style={{
              width: width - 40,
              maxHeight: '80%',
              backgroundColor: '#FFFFFF',
              borderRadius: 20,
              shadowColor: '#000',
              shadowOffset: {width: 0, height: 10},
              shadowOpacity: 0.3,
              shadowRadius: 20,
              elevation: 10,
              overflow: 'hidden',
            }}>
            {/* Заголовок с градиентом */}
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={{
                paddingHorizontal: 20,
                paddingVertical: 20,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
              }}>
              <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: 'rgba(255, 255, 255, 0.2)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name="bulb" size={20} color="#FFFFFF" />
                </View>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: '#FFFFFF',
                    flex: 1,
                    marginLeft: 12,
                  }}
                  numberOfLines={1}>
                  {title}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setVisible(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </LinearGradient>

            {/* Контент */}
            <ScrollView
              showsVerticalScrollIndicator={true}
              contentContainerStyle={{
                padding: 20,
              }}
              bounces={true}
              nestedScrollEnabled={true}>
              {/* Описание */}
              <View style={{marginBottom: 8}}>
                <Text
                  style={{
                    fontSize: 14,
                    lineHeight: 22,
                    color: '#374151',
                  }}>
                  {content}
                </Text>
              </View>

              {/* Примеры */}
              {examples.length > 0 && (
                <View style={{marginBottom: 12}}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginBottom: 12,
                    }}>
                    <Ionicons name="sparkles" size={16} color="#10B981" />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '600',
                        color: '#111827',
                        marginLeft: 8,
                      }}>
                      Examples
                    </Text>
                  </View>

                  {examples.map((example, index) => (
                    <View
                      key={index}
                      style={{
                        backgroundColor: '#F9FAFB',
                        borderLeftWidth: 3,
                        borderLeftColor: '#10B981',
                        borderRadius: 8,
                        padding: 12,
                        marginBottom: 12,
                      }}>
                      {example.label && (
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: '#10B981',
                            marginBottom: 6,
                          }}>
                          {example.label}
                        </Text>
                      )}
                      <Text
                        style={{
                          fontSize: 13,
                          lineHeight: 20,
                          color: '#4B5563',
                          fontStyle: 'italic',
                        }}>
                        "{example.text}"
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Кнопка закрытия */}
              <TouchableOpacity
                onPress={() => setVisible(false)}
                style={{
                  marginTop: 8,
                  marginBottom: 20,
                  paddingVertical: 14,
                  paddingHorizontal: 24,
                  borderRadius: 12,
                  backgroundColor: '#EFF6FF',
                  alignItems: 'center',
                }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: '#3B82F6',
                  }}>
                  Got it!
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default HelpTooltip;

