/**
 * Утилита для логирования с поддержкой production/development режимов
 * 
 * Использование:
 * import {logger} from './utils/logger';
 * 
 * logger.debug('Debug message', {data}); // Только в development
 * logger.info('Info message', {data}); // Всегда
 * logger.warn('Warning message', {data}); // Всегда
 * logger.error('Error message', error); // Всегда
 * logger.optimization('TAG', {data}); // Для мониторинга оптимизаций
 */

const isDevelopment = __DEV__;

export const logger = {
  /**
   * Debug логи (только в development)
   * Используется для отладки в процессе разработки
   */
  debug: (...args) => {
    if (isDevelopment) {
      console.log('[DEBUG]', ...args);
    }
  },

  /**
   * Info логи (всегда)
   * Используется для важных информационных сообщений
   */
  info: (...args) => {
    console.log('[INFO]', ...args);
  },

  /**
   * Warning логи (всегда)
   * Используется для предупреждений о потенциальных проблемах
   */
  warn: (...args) => {
    console.warn('[WARN]', ...args);
  },

  /**
   * Error логи (всегда)
   * Используется для отслеживания ошибок
   */
  error: (...args) => {
    console.error('[ERROR]', ...args);
  },

  /**
   * Логирование для мониторинга оптимизаций
   * Используется для отслеживания эффективности оптимизаций
   * 
   * @param {string} tag - Тег оптимизации (например, 'AUTH_TOKEN_SET', 'CACHE_HIT')
   * @param {object} data - Данные для логирования
   */
  optimization: (tag, data) => {
    console.log(`[OPTIMIZATION:${tag}]`, data);
  },
};

