import {createStore, applyMiddleware} from 'redux';
import {thunk} from 'redux-thunk';
import logger from 'redux-logger';
import {persistStore, persistReducer, createTransform} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import rootReducer from '../reducers/index.js';
import {setApiToken} from '../../services/index';
import {logger as appLogger} from '../../utils/logger';

// Трансформ для преобразования Set в Array и обратно
const SetTransform = createTransform(
  // При сохранении: Set -> Array
  (inboundState, key) => {
    if (key === 'notifications') {
      return {
        ...inboundState,
        viewed_orders: Array.from(inboundState.viewed_orders || new Set()),
      };
    }
    return inboundState;
  },
  // При загрузке: Array -> Set
  (outboundState, key) => {
    if (key === 'notifications') {
      return {
        ...outboundState,
        viewed_orders: new Set(outboundState.viewed_orders || []),
      };
    }
    return outboundState;
  },
  {whitelist: ['notifications']},
);

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['auth', 'notifications'],
  transforms: [SetTransform],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = createStore(persistedReducer, applyMiddleware(thunk));

const rehydrationCallback = () => {};

export const persistor = persistStore(store, null, rehydrationCallback);

// 🔧 ОПТИМИЗАЦИЯ: Кеш для предыдущего токена, чтобы не вызывать setApiToken при каждом Redux update
let previousToken = null;

store.subscribe(() => {
  const state = store.getState();
  console.log('Redux store updated, auth state:', state.auth); // ✅ Отладочное логирование
  
  // 🔧 ОПТИМИЗАЦИЯ: Устанавливаем токен ТОЛЬКО если он изменился
  const currentToken = (state.auth && state.auth.logged && state.auth.token) ? state.auth.token : null;
  
  if (currentToken !== previousToken) {
    appLogger.optimization('AUTH_TOKEN_SET', {
      file: 'redux/store/dev.js',
      previousToken: previousToken ? previousToken.substring(0, 20) + '...' : null,
      currentToken: currentToken ? currentToken.substring(0, 20) + '...' : null,
      changed: true,
    });
    
    if (currentToken) {
      console.log('Setting token from Redux store:', currentToken); // ✅ Отладочное логирование
      setApiToken(currentToken);
    } else {
      console.log('Clearing token from Redux store'); // ✅ Отладочное логирование
      setApiToken(null);
    }
    
    previousToken = currentToken;
  } else {
    appLogger.debug('Token unchanged, skipping setApiToken call');
  }

  // Логгирование изменений в состоянии подписок
  if (state.subscriptions && state.subscriptions.tariff) {
    console.log(
      'Redux store updated, subscription state:',
      state.subscriptions,
    );
  }

  // Логгирование изменений в состоянии уведомлений
  if (state.notifications) {
    console.log('unreadCount', state.notifications.unread_count);
  }
});
