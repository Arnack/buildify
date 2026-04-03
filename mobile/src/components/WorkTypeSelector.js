import React, {useState, useEffect} from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Text from './Text';
import {useTranslation} from 'react-i18next';
import {notifyError} from '../services/notify';
import {unifiedApi} from '../services/unified-api';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {getWorkDirectionName, getWorkTypeName} from '../utils/workTranslations';

const WorkTypeSelector = ({
  currentWorkSettings = [],
  onWorkSettingsChange,
  isEdit = false,
  editData = {},
  onEditDataChange,
  loading: externalLoading = false,
}) => {
  const {t} = useTranslation();
  const [loading, setLoading] = useState(false);
  const [directions, setDirections] = useState([]);
  const [selectedDirection, setSelectedDirection] = useState(null);

  useEffect(() => {
    // Загружаем все доступные типы работ (нужно для отображения названий)
    loadAppSettings();
  }, []);

  useEffect(() => {
    // Определяем текущее выбранное направление
    const workSettingsToUse =
      isEdit && editData.workSettings
        ? editData.workSettings
        : currentWorkSettings;

    if (workSettingsToUse && workSettingsToUse.length > 0 && workSettingsToUse[0].direction) {
      // Берем первое направление (теперь может быть только одно)
      const directionValue = workSettingsToUse[0].direction;
      console.log('🔍 WorkTypeSelector: Loading existing direction:', directionValue);
      setSelectedDirection(directionValue);
    } else {
      console.log('🔍 WorkTypeSelector: No existing direction found');
      setSelectedDirection(null);
    }
  }, [currentWorkSettings, isEdit, editData.workSettings]);

  const loadAppSettings = async () => {
    setLoading(true);
    try {
      const response = await unifiedApi.user.getAppSettings();
      if (response.success) {
        const directionsData = response.result.direction_work || [];

        // Преобразуем данные в нужный формат
        const formattedDirections = Array.isArray(directionsData)
          ? directionsData
          : Object.values(directionsData);

        setDirections(formattedDirections);
      } else {
        notifyError(t('Error'), t('Failed to load work directions'));
      }
    } catch (error) {
      console.error('Error loading app settings:', error);
      notifyError(t('Error'), t('Failed to load work directions'));
    } finally {
      setLoading(false);
    }
  };

  const selectDirection = (directionKey) => {
    if (!isEdit) return;

    setSelectedDirection(directionKey);

    // Преобразуем в формат для API (только направление, без типов)
    const workSettings = [{
      direction: directionKey,
      types: [] // Пустой массив типов
    }];
    
    console.log('📝 WorkTypeSelector: Selected direction:', directionKey);
    console.log('📝 WorkTypeSelector: Work settings to save:', workSettings);
    
    if (onEditDataChange) {
      onEditDataChange('workSettings', workSettings);
    }
  };

  const getDirectionName = directionKey => {
    // Ищем направление по ключу и возвращаем его имя
    const direction = directions.find(d => d.key === directionKey);
    if (direction && direction.name) {
      return direction.name;
    }
    // Fallback на функцию перевода
    return getWorkDirectionName(directionKey);
  };

  if (loading || externalLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.fieldLabelContainer}>
          <Text style={styles.fieldLabel}>{t('Work Direction')}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3579F5" />
          <Text style={styles.loadingText}>{t('Loading...')}</Text>
        </View>
      </View>
    );
  }

  // В режиме просмотра показываем только выбранное направление
  if (!isEdit) {
    if (!currentWorkSettings || currentWorkSettings.length === 0 || !selectedDirection) {
      return (
        <View style={styles.container}>
          <View style={styles.fieldLabelContainer}>
            <Text style={styles.fieldLabel}>{t('Work Direction')}</Text>
          </View>
          <Text style={styles.emptyText}>{t('No work direction selected')}</Text>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <View style={styles.fieldLabelContainer}>
          <Text style={styles.fieldLabel}>{t('Work Direction')}</Text>
        </View>
        <View style={styles.selectedDirectionContainer}>
          <Text style={styles.selectedDirectionText}>
            {getDirectionName(selectedDirection)}
          </Text>
        </View>
      </View>
    );
  }

  // В режиме редактирования показываем все доступные направления с радиокнопками
  return (
    <View style={styles.container}>
      <View style={styles.fieldLabelContainer}>
        <Text style={styles.fieldLabel}>{t('Work Direction')}</Text>
      </View>
      <ScrollView
        style={styles.editContainer}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled={true}>
        {directions.map(direction => (
          <TouchableOpacity
            key={direction.key || direction.id}
            style={styles.directionRow}
            onPress={() => selectDirection(direction.key)}>
            <View style={styles.radioButton}>
              {selectedDirection === direction.key && (
                <View style={styles.radioButtonInner} />
              )}
            </View>
            <Text style={styles.directionText}>
              {direction.name || getDirectionName(direction.key)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  fieldLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#323232',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#8A94A0',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#8A94A0',
    lineHeight: 24,
    letterSpacing: -0.006,
    textAlign: 'center',
    paddingVertical: 8,
  },
  selectedDirectionContainer: {
    backgroundColor: '#E7EFFF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  selectedDirectionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#3579F5',
    lineHeight: 22,
  },
  editContainer: {
    maxHeight: 300,
    paddingBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  radioButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#3579F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3579F5',
  },
  directionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    lineHeight: 22,
    flex: 1,
  },
});

export default WorkTypeSelector;
