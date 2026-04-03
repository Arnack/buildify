import React from 'react';
import {View, Image} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';

export default function AccountProfileCard({
  t = key => key,
}) {
  return (
    <View
      style={{
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#60A5FA',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 8,
      }}>
      <LinearGradient
        colors={['#60A5FA', '#3B82F6', '#2563EB']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={{
          padding: 16,
          borderRadius: 12,
        }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          {/* Статичный placeholder с логотипом */}
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#F3F4F6',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Image
              source={require('../../images/homeicon.png')}
              style={{
                width: 38,
                height: 38,
                opacity: 0.7, // Немного прозрачный для эффекта placeholder
              }}
              resizeMode="contain"
            />
          </View>

          {/* Статичный текст */}
          <View style={{flex: 1}}>
            <Text
              style={{
                fontSize: 17,
                fontWeight: '600',
                color: '#FFFFFF',
              }}>
              {t('Personal data')}
            </Text>
          </View>

          {/* Chevron */}
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </View>
      </LinearGradient>
    </View>
  );
}

