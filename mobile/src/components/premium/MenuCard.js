import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../Text';
import PremiumCard from './PremiumCard';
import CardContent from './CardContent';

/**
 * Карточка с меню (Portfolio, Rating and reviews и т.д.)
 * 
 * @component
 * @example
 * <MenuCard
 *   items={[
 *     {title: 'Portfolio', onPress: () => navigate('Portfolio')},
 *     {title: 'Rating and reviews', onPress: () => navigate('Reviews')}
 *   ]}
 * />
 */
export default function MenuCard({items = []}) {
  if (items.length === 0) return null;

  return (
    <PremiumCard>
      <CardContent style={{padding: 0}}>
        {items.map((item, index) => {
          const isLogout = item.title.toLowerCase().includes('log out') || 
                          item.title.toLowerCase().includes('выйти') ||
                          item.title.toLowerCase().includes('выход');
          
          if (isLogout) {
            // Красная карточка для Log out
            return (
              <View
                key={index}
                style={{
                  borderRadius: 0,
                  overflow: 'hidden',
                }}>
                <LinearGradient
                  colors={['#F87171', '#EF4444', '#DC2626']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}>
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 16,
                      paddingHorizontal: 14,
                    }}
                    onPress={item.onPress}
                    activeOpacity={0.7}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '600',
                        color: '#FFFFFF',
                        flex: 1,
                      }}>
                      {item.title}
                    </Text>
                    <Ionicons name="log-out" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            );
          }

          // Обычный item
          return (
            <TouchableOpacity
              key={index}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 16,
                paddingHorizontal: 14,
                borderBottomWidth: index < items.length - 1 ? 1 : 0,
                borderBottomColor: '#F3F4F6',
              }}
              onPress={item.onPress}
              activeOpacity={0.7}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '500',
                  color: '#111827',
                  flex: 1,
                }}>
                {item.title}
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          );
        })}
      </CardContent>
    </PremiumCard>
  );
}

