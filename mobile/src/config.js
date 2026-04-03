import { Platform } from 'react-native';
import Config from 'react-native-config';

// Используем переменные из .env файла (приоритет)
// Если не заданы - fallback на старые значения
const LOCAL_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const DEV_URL = `http://${LOCAL_HOST}:3000`;
const PROD_URL = 'https://buildlify.site';

// Читаем из .env или используем fallback
const API_URL = Config.API_URL || (__DEV__ ? DEV_URL : PROD_URL);
const API_BASE_URL = Config.API_BASE_URL || (API_URL + '/api');
const SITE_URL = Config.SITE_URL || (API_URL + '/');
const FILE_URL = Config.FILE_URL || (API_URL + '/storage');

// WebSocket конфигурация из .env
const PUSHER_KEY = Config.PUSHER_KEY || 'app-key'; // Читаем из .env, fallback на app-key
const PUSHER_CLUSTER = Config.PUSHER_CLUSTER || 'mt1';
const PUSHER_HOST = Config.PUSHER_HOST || (__DEV__ ? LOCAL_HOST : 'buildlify.site');
const PUSHER_PORT = parseInt(Config.PUSHER_PORT, 10) || (__DEV__ ? 6001 : 443);
const PUSHER_SCHEME = Config.PUSHER_SCHEME || (__DEV__ ? 'http' : 'https');

console.log('📡 Config loaded from .env:', {
  API_URL,
  API_BASE_URL,
  ENV_NAME: Config.ENV_NAME || 'not set',
  PUSHER_HOST,
});

const config = {
  apiUrl: API_URL,
  baseUrl: API_BASE_URL,
  siteUrl: SITE_URL,
  fileUrl: FILE_URL,
  aiServiceUrl: API_BASE_URL,

  // WebSocket configuration
  pusher: {
    key: PUSHER_KEY,
    cluster: PUSHER_CLUSTER,
    host: PUSHER_HOST,
    port: PUSHER_PORT,
    scheme: PUSHER_SCHEME,
  },

  links: [
    {
      name: 'Политика конфиденциальности',
      link: '',
    },
    {
      name: 'Программа лояльности',
      link: '',
    },
  ],
};

// Вспомогательная функция для формирования URL аватара
export const getAvatarUrl = avatarPath => {
  if (!avatarPath) return null;

  // Если уже полный URL
  if (avatarPath.startsWith('http')) {
    return avatarPath;
  }

  // Если путь начинается с /storage/, используем siteUrl
  if (avatarPath.startsWith('/storage/')) {
    return `${config.siteUrl.replace(/\/$/, '')}${avatarPath}`;
  }

  // Иначе используем fileUrl
  return `${config.fileUrl}${
    avatarPath.startsWith('/') ? '' : '/'
  }${avatarPath}`;
};

export default config;
