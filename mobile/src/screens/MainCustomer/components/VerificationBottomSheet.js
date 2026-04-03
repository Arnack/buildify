import React, { useEffect, useRef } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';
import { useTranslation } from 'react-i18next';

const { height: screenHeight } = Dimensions.get('window');

const VerificationBottomSheet = ({ visible, onClose }) => {
  const { t } = useTranslation();
  const slideAnim = useRef(new Animated.Value(screenHeight)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Анимация появления
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Анимация закрытия
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: screenHeight,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const verificationSteps = [
    {
      icon: 'document-text',
      iconColor: '#3B82F6',
      iconBg: '#EFF6FF',
      title: 'License Verification',
      description: 'All workers provide valid UAE trade licenses verified by our team',
    },
    {
      icon: 'shield-checkmark',
      iconColor: '#10B981',
      iconBg: '#ECFDF5',
      title: 'Background Check',
      description: 'Professional history and customer reviews are carefully checked',
    },
    {
      icon: 'star',
      iconColor: '#F59E0B',
      iconBg: '#FEF3C7',
      title: 'Quality Guarantee',
      description: 'Only professionals with ratings 4.5+ and proven work experience',
    },
    {
      icon: 'people',
      iconColor: '#8B5CF6',
      iconBg: '#F3E8FF',
      title: 'Insurance Coverage',
      description: 'All projects are covered by our comprehensive insurance policy',
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={[
            localStyles.overlay,
            {
              opacity: fadeAnim,
            },
          ]}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                localStyles.container,
                {
                  transform: [{ translateY: slideAnim }],
                },
              ]}>
              {/* Ручка */}
              <View style={localStyles.handle} />

              {/* Заголовок */}
              <View style={localStyles.header}>
                <View style={localStyles.headerIcon}>
                  <Ionicons name="shield-checkmark" size={28} color="#10B981" />
                </View>
                <Text style={localStyles.headerTitle}>
                  Verified Professionals
                </Text>
                <Text style={localStyles.headerSubtitle}>
                  Your safety and quality is our priority
                </Text>
              </View>

              {/* Контент */}
              <ScrollView
                style={localStyles.content}
                showsVerticalScrollIndicator={false}>
                {verificationSteps.map((step, index) => (
                  <View key={index} style={localStyles.stepCard}>
                    <View
                      style={[
                        localStyles.stepIcon,
                        { backgroundColor: step.iconBg },
                      ]}>
                      <Ionicons
                        name={step.icon}
                        size={24}
                        color={step.iconColor}
                      />
                    </View>
                    <View style={localStyles.stepContent}>
                      <Text style={localStyles.stepTitle}>{step.title}</Text>
                      <Text style={localStyles.stepDescription}>
                        {step.description}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>

              {/* Кнопка закрытия */}
              <TouchableOpacity
                style={localStyles.closeButton}
                onPress={onClose}
                activeOpacity={0.8}>
                <Text style={localStyles.closeButtonText}>Got it</Text>
              </TouchableOpacity>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const localStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: screenHeight * 0.85,
    paddingBottom: 20,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#D1D5DB',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 24,
    maxHeight: screenHeight * 0.5,
  },
  stepCard: {
    flexDirection: 'row',
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  stepIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 12,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  closeButton: {
    marginHorizontal: 24,
    marginTop: 16,
    height: 52,
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    // Shadow
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  closeButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default VerificationBottomSheet;

