import React from 'react';
import {View} from 'react-native';
import Text from '../Text';

/**
 * ProgressBar - Компонент прогресс-бара для отображения прогресса заполнения
 * 
 * @param {number} currentStep - текущий шаг (1, 2, 3)
 * @param {number} totalSteps - всего шагов
 * @param {number} progress - процент 0-100
 * @param {string} color - цвет прогресса (default: #3B82F6)
 * @param {string} backgroundColor - цвет фона (default: #E5E7EB)
 * @param {number} height - высота бара (default: 6)
 * @param {boolean} showPercentage - показывать процент (default: true)
 * @param {boolean} showStepText - показывать текст "Step X of Y" (default: true)
 * @param {object} style - дополнительные стили
 */
export default function ProgressBar({
  currentStep = 1,
  totalSteps = 3,
  progress = 0,
  color = '#3B82F6',
  backgroundColor = '#E5E7EB',
  height = 6,
  showPercentage = true,
  showStepText = true,
  style,
}) {
  // Ограничиваем progress от 0 до 100
  const safeProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <View style={[styles.container, style]}>
      {/* Step Text */}
      {showStepText && (
        <View style={styles.textRow}>
          <Text style={styles.stepText}>
            Step {currentStep} of {totalSteps}
          </Text>
          {showPercentage && (
            <Text style={styles.percentageText}>
              {Math.round(safeProgress)}%
            </Text>
          )}
        </View>
      )}

      {/* Progress Bar */}
      <View
        style={[
          styles.barBackground,
          {
            height,
            backgroundColor,
          },
        ]}>
        <View
          style={[
            styles.barFill,
            {
              width: `${safeProgress}%`,
              backgroundColor: color,
              height,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = {
  container: {
    width: '100%',
  },
  textRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  percentageText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B82F6',
  },
  barBackground: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    borderRadius: 999,
  },
};
