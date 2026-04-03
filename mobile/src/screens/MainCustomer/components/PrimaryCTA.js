import React from 'react';
import {TouchableOpacity, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import {useTranslation} from 'react-i18next';

const PrimaryCTA = ({onPress}) => {
  const {t} = useTranslation();

  return (
    <TouchableOpacity
      style={localStyles.container}
      onPress={onPress}
      activeOpacity={0.9}>
      <LinearGradient
        colors={['#10B981', '#059669']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={localStyles.gradient}>
        <Ionicons name="add-circle" size={24} color="#FFFFFF" />
        <Text style={localStyles.text}>{t('home_cta_create_order')}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const localStyles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 24,
    borderRadius: 16,
    // Shadow with green tint
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  gradient: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  text: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginStart: 12,
  },
});

export default PrimaryCTA;

