import React, {useState, useEffect} from 'react';
import {View, ActivityIndicator} from 'react-native';
import {useSelector} from 'react-redux';
import MainWorker from './MainWorker';
import MainWorker2 from './MainWorker2';
import {
  checkAllOnboardingStepsCompleted,
} from '../utils/onboardingProgress';

/**
 * Wrapper компонент для выбора между MainWorker (онбординг) и MainWorker2 (main 2.0)
 * 
 * Проверяет статус онбординга и показывает соответствующий экран:
 * - MainWorker - если onboarding_completed = false
 * - MainWorker2 - если onboarding_completed = true
 * 
 * 🎯 ОПТИМИЗАЦИЯ (Event-Driven через WebSocket):
 * 1. Проверяем статус ТОЛЬКО 1 раз при монтировании (НЕ при каждом фокусе)
 * 2. Реагируем на изменения через WebSocket событие OnboardingCompleted
 * 3. Нет избыточных API запросов - WebSocket обновляет Redux моментально
 * 4. Spinner показывается ОЧЕНЬ кратковременно (< 100ms) - только чтение Redux
 */
const MainWorkerWrapper = ({navigation, route}: any) => {
  // ✅ ИСПРАВЛЕНИЕ: Объединяем состояния для атомарного обновления
  const [state, setState] = useState({
    loading: true,
    showMain2: false,
  });

  // ✅ Получаем данные из Redux (обновляются через WebSocket)
  const auth = useSelector((state: any) => state.auth);
  const userData = auth?.userData;
  
  const subscription = useSelector((state: any) => state.subscriptions);

  // Проверяем, загружены ли данные из Redux
  const isReduxReady = !!userData && subscription !== undefined;

  // ✅ ЕДИНСТВЕННАЯ проверка - при монтировании компонента
  const checkOnboardingStatus = async () => {
    try {
      if (!isReduxReady) {
        console.log('⏳ MainWorkerWrapper - Waiting for Redux to hydrate...');
        return;
      }

      console.log('✅ MainWorkerWrapper - Redux is ready, checking onboarding status...');

      // 🎯 Проверяем только один флаг из базы данных
      const result = await checkAllOnboardingStepsCompleted(userData);
      const allStepsCompleted = result.allCompleted;

      // ✅ ИСПРАВЛЕНИЕ: Атомарное обновление обоих состояний
      console.log(`🎯 MainWorkerWrapper - Setting state: { loading: false, showMain2: ${allStepsCompleted} }`);
      setState({
        loading: false,
        showMain2: allStepsCompleted,
      });
    } catch (error) {
      console.error('❌ MainWorkerWrapper - Error:', error);
      setState({
        loading: false,
        showMain2: false,
      });
    }
  };

  // ✅ Проверяем ТОЛЬКО при монтировании
  useEffect(() => {
    if (isReduxReady) {
      checkOnboardingStatus();
    }
  }, [isReduxReady]);

  // ✅ Реагируем на изменения onboarding_completed из Redux (через WebSocket)
  useEffect(() => {
    if (userData?.onboarding_completed === true && !state.showMain2 && !state.loading) {
      console.log('🎉 MainWorkerWrapper - Onboarding completed via WebSocket!');
      console.log('🔄 MainWorkerWrapper - Switching from MainWorker → MainWorker2');
      setState(prev => ({
        ...prev,
        showMain2: true,
      }));
    }
  }, [userData?.onboarding_completed, state.showMain2, state.loading]);

  // Показываем индикатор загрузки пока проверяем статус
  // ⚡ Это ОЧЕНЬ быстро (< 100ms) - только чтение Redux
  if (state.loading) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB'}}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  // Показываем соответствующий экран
  if (state.showMain2) {
    console.log('🎯 MainWorkerWrapper - Rendering MainWorker2 (main screen)');
    return <MainWorker2 navigation={navigation} route={route} />;
  }

  console.log('🎯 MainWorkerWrapper - Rendering MainWorker (onboarding)');
  return <MainWorker navigation={navigation} route={route} />;
};

export default MainWorkerWrapper;
