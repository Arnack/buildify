import React from 'react';
import {View, TouchableOpacity, Animated} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const QuickActionsWorker = ({
  wallet = {},
  portfolioCount = 0,
  onWalletPress,
  onPortfolioPress,
}) => {
  const {t} = useTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  const balance = wallet?.balance || 0;
  const hasPortfolio = portfolioCount > 0;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      delay: 1400,
      useNativeDriver: true,
    }).start();

    // Pulse если портфолио не заполнено
    if (!hasPortfolio) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.03,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [hasPortfolio]);

  return (
    <Animated.View
      style={{
        marginHorizontal: 16,
        marginTop: 32,
        marginBottom: 24,
        opacity: fadeAnim,
      }}>
      {/* Заголовок секции */}
      <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12}}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: '#FEF3C7',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 8,
          }}>
          <Ionicons name="flash" size={18} color="#F59E0B" />
        </View>
        <Text
          style={{
            fontSize: 18,
            fontWeight: '700',
            color: '#111827',
          }}>
          {t('worker_quick_actions')}
        </Text>
      </View>

      {/* Карточки */}
      <View
        style={{
          flexDirection: 'row',
          gap: 12,
        }}>
        {/* Карточка 1: Кошелек */}
        <TouchableOpacity
          onPress={onWalletPress}
          activeOpacity={0.8}
          style={{
            flex: 1,
            backgroundColor: '#FFFFFF',
            borderRadius: 14,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            padding: 16,
            height: 88,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1},
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 2,
          }}>
          {/* Иконка + Заголовок */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 8,
            }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                backgroundColor: '#F0FDF4',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Ionicons name="wallet" size={16} color="#10B981" />
            </View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '500',
                color: '#6B7280',
                marginLeft: 8,
              }}>
              {t('worker_wallet')}
            </Text>
          </View>

          {/* Баланс + Стрелка */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: '700',
                color: '#111827',
              }}>
              {balance.toFixed(0)} AED
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
          </View>
        </TouchableOpacity>

        {/* Карточка 2: Портфолио */}
        <Animated.View
          style={{
            flex: 1,
            transform: [{scale: !hasPortfolio ? pulseAnim : 1}],
          }}>
          <TouchableOpacity
            onPress={onPortfolioPress}
            activeOpacity={0.8}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 14,
              borderWidth: 1,
              borderColor: hasPortfolio ? '#E5E7EB' : '#F59E0B',
              padding: 16,
              height: 88,
              shadowColor: '#000',
              shadowOffset: {width: 0, height: 1},
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 2,
            }}>
            {/* Иконка + Заголовок */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 8,
              }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  backgroundColor: '#F5F3FF',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <Ionicons name="images" size={16} color="#8B5CF6" />
              </View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: '#6B7280',
                  marginLeft: 8,
                }}>
                {t('worker_portfolio')}
              </Text>
            </View>

            {/* Счетчик + Стрелка */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
              {hasPortfolio ? (
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: '#111827',
                  }}>
                  {t('worker_portfolio_count', {count: portfolioCount})}
                </Text>
              ) : (
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '700',
                    color: '#EF4444',
                  }}>
                  {t('worker_portfolio_empty')}
                </Text>
              )}
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

export default QuickActionsWorker;

