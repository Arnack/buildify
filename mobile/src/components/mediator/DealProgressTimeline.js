import React from 'react';
import {View, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';

/**
 * DealProgressTimeline - визуализация прогресса сделки
 * 
 * @param {Array} steps - массив шагов [{id, label, completed, active}]
 */
export default function DealProgressTimeline({steps = []}) {
  if (!steps || steps.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.timeline}>
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const iconName = step.completed
            ? 'checkmark-circle'
            : step.active
            ? 'ellipse'
            : 'ellipse-outline';

          const iconColor = step.completed
            ? '#10B981'
            : step.active
            ? '#3B82F6'
            : '#9CA3AF';

          const lineColor = step.completed ? '#10B981' : '#E5E7EB';

          return (
            <View key={step.id} style={styles.stepContainer}>
              {/* Step Icon */}
              <View style={styles.iconContainer}>
                <Ionicons name={iconName} size={24} color={iconColor} />
              </View>

              {/* Step Label */}
              <View style={styles.labelContainer}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[
                    styles.stepLabel,
                    step.completed && styles.stepLabelCompleted,
                    step.active && styles.stepLabelActive,
                  ]}>
                  {step.label}
                </Text>
              </View>

              {/* Connecting Line */}
              {!isLast && (
                <View
                  style={[
                    styles.line,
                    {backgroundColor: lineColor},
                    step.completed ? styles.lineSolid : styles.lineDashed,
                  ]}
                />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  timeline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stepContainer: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  iconContainer: {
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 2,
    zIndex: 10,
  },
  labelContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 2,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 10,
    minWidth: 50,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  stepLabelCompleted: {
    color: '#10B981',
    fontWeight: '600',
  },
  stepLabelActive: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  line: {
    position: 'absolute',
    top: 14,
    left: '50%',
    right: '-50%',
    height: 2,
    zIndex: 1,
  },
  lineSolid: {
    // solid line
  },
  lineDashed: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 0,
    backgroundColor: 'transparent',
  },
});

