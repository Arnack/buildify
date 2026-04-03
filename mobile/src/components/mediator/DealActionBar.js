import React from 'react';
import {View, StyleSheet} from 'react-native';
import ActionButton from '../premium/ActionButton';
import StickyActionBar from '../premium/StickyActionBar';

/**
 * DealActionBar - sticky панель с действиями завершения сделки
 * 
 * @param {boolean} canCloseSuccessfully - можно ли закрыть успешно
 * @param {boolean} canCloseUnsuccessfully - можно ли закрыть неуспешно
 * @param {boolean} isCompleted - шаг уже завершен
 * @param {Function} onArchive - архивировать
 * @param {Function} onCloseSuccess - закрыть успешно
 * @param {Function} onCloseFailure - закрыть неуспешно
 * @param {boolean} loading - загрузка
 */
export default function DealActionBar({
  canCloseSuccessfully = false,
  canCloseUnsuccessfully = false,
  isCompleted = false,
  onArchive,
  onCloseSuccess,
  onCloseFailure,
  loading = false,
  t = (key) => key,
}) {
  return (
    <StickyActionBar>
      {/* Archive Button */}
      <ActionButton
        title={t('Archive')}
        icon="archive"
        variant="secondary"
        size="large"
        onPress={onArchive}
        fullWidth
      />

      {/* Close Buttons */}
      <View style={styles.closeButtons}>
        <ActionButton
          title={isCompleted ? t('Completed') : t('Unsuccessful')}
          icon={isCompleted ? 'checkmark' : 'close-circle'}
          variant="danger"
          size="medium"
          onPress={onCloseFailure}
          disabled={!canCloseUnsuccessfully || loading || isCompleted}
          flex={1}
        />
        <ActionButton
          title={isCompleted ? t('Completed') : t('Successful')}
          icon="checkmark"
          variant="success"
          size="medium"
          onPress={onCloseSuccess}
          disabled={!canCloseSuccessfully || loading || isCompleted}
          loading={loading}
          flex={1}
        />
      </View>
    </StickyActionBar>
  );
}

const styles = StyleSheet.create({
  closeButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
    width: '100%',
  },
});

