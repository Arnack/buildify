import React, {useState} from 'react';
import {View, Text, TouchableOpacity, Modal, StyleSheet, Dimensions} from 'react-native';
import PropTypes from 'prop-types';
import LinearGradient from 'react-native-linear-gradient';

/**
 * InfoTooltip - Компонент для отображения информационных подсказок
 * 
 * Features:
 * - Модальное окно с подробной информацией
 * - Премиум дизайн
 * - Поддержка кастомного контента
 */
const InfoTooltip = ({
  iconSize = 20,
  iconColor = '#6366F1',
  title,
  content,
  children,
}) => {
  const [visible, setVisible] = useState(false);

  const handleOpen = () => setVisible(true);
  const handleClose = () => setVisible(false);

  return (
    <>
      {/* Trigger Icon */}
      <TouchableOpacity
        onPress={handleOpen}
        style={styles.iconContainer}
        activeOpacity={0.7}>
        <View style={[styles.icon, {width: iconSize, height: iconSize}]}>
          <Text style={[styles.iconText, {fontSize: iconSize * 0.7, color: iconColor}]}>
            ⓘ
          </Text>
        </View>
      </TouchableOpacity>

      {/* Tooltip Modal */}
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}>
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={handleClose}>
          <TouchableOpacity
            style={styles.modalContainer}
            activeOpacity={1}
            onPress={e => e.stopPropagation()}>
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={styles.gradient}>
              <View style={styles.content}>
                {/* Header */}
                <View style={styles.header}>
                  <Text style={styles.title}>{title}</Text>
                  <TouchableOpacity
                    onPress={handleClose}
                    style={styles.closeButton}
                    hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                    <Text style={styles.closeIcon}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Body */}
                <View style={styles.body}>
                  {typeof content === 'string' ? (
                    <Text style={styles.text}>{content}</Text>
                  ) : (
                    children || content
                  )}
                </View>

                {/* Footer */}
                <TouchableOpacity
                  style={styles.button}
                  onPress={handleClose}>
                  <LinearGradient
                    colors={['#6366F1', '#8B5CF6']}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                    style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>Got it!</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

InfoTooltip.propTypes = {
  iconSize: PropTypes.number,
  iconColor: PropTypes.string,
  title: PropTypes.string.isRequired,
  content: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  children: PropTypes.node,
};

const {width} = Dimensions.get('window');

const styles = StyleSheet.create({
  iconContainer: {
    padding: 4,
  },
  icon: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 50,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  iconText: {
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: Math.min(width - 40, 400),
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#6366F1',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  gradient: {
    padding: 2,
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
  body: {
    marginBottom: 20,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4B5563',
  },
  button: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default InfoTooltip;

