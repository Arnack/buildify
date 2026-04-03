import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../../../components/Text';

const ErrorMessage = ({message, onRetry}) => {
  return (
    <View style={localStyles.container}>
      <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
      <Text style={localStyles.title}>Oops! Something went wrong</Text>
      <Text style={localStyles.message}>{message || 'Network error'}</Text>
      <TouchableOpacity style={localStyles.button} onPress={onRetry} activeOpacity={0.8}>
        <Ionicons name="refresh" size={20} color="#FFFFFF" />
        <Text style={localStyles.buttonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
};

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginStart: 8,
  },
});

export default ErrorMessage;

