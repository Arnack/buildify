import React, {useState, useRef} from 'react';
import {View, TouchableOpacity, StyleSheet, Animated, Easing} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import PremiumCard from '../premium/PremiumCard';
import CardContent from '../premium/CardContent';

/**
 * CollapsibleInvoiceSection - сворачиваемая секция в форме инвойса
 * 
 * @param {string} title - заголовок секции
 * @param {string} icon - иконка Ionicons
 * @param {boolean} required - обязательная секция (показывает звездочку)
 * @param {boolean} defaultExpanded - развернута по умолчанию
 * @param {ReactNode} children - содержимое секции
 */
export default function CollapsibleInvoiceSection({
  title,
  icon = 'document-outline',
  required = false,
  defaultExpanded = false,
  children,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const rotateAnim = useRef(new Animated.Value(defaultExpanded ? 1 : 0)).current;

  const toggleExpanded = () => {
    const toValue = expanded ? 0 : 1;
    setExpanded(!expanded);

    Animated.timing(rotateAnim, {
      toValue,
      duration: 300,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start();
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });

  return (
    <PremiumCard>
      <View style={styles.container}>
        {/* Header */}
        <TouchableOpacity
          style={styles.header}
          onPress={toggleExpanded}
          activeOpacity={0.7}>
          <View style={styles.headerLeft}>
            <Ionicons name={icon} size={20} color="#3B82F6" />
            <Text style={styles.title}>
              {title}
              {required && <Text style={styles.required}> *</Text>}
            </Text>
          </View>
          <Animated.View style={{transform: [{rotate: rotation}]}}>
            <Ionicons name="chevron-forward" size={20} color="#6B7280" />
          </Animated.View>
        </TouchableOpacity>

        {/* Content */}
        {expanded && (
          <View style={styles.content}>
            <View style={styles.divider} />
            {children}
          </View>
        )}
      </View>
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  container: {
    // Container styles handled by PremiumCard
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  required: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    // Content wrapper
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
    marginBottom: 16,
  },
});








