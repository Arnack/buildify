/**
 * 🎨 Единая система статусов заказов для всего приложения
 * 
 * Цветовая прогрессия: от холодных (начало) к тёплым (завершение)
 * - Голубой → Синий → Жёлтый → Оранжевый → Зелёный
 * - Негативные статусы: Красный, Серый
 * 
 * @module orderStatuses
 */

/**
 * Конфигурация всех статусов заказов
 * Используется везде: карточки заказов, детальные страницы, для заказчиков и исполнителей
 */
export const ORDER_STATUSES = {
  // ============================================
  // АКТИВНЫЕ СТАТУСЫ (по порядку прогресса)
  // ============================================
  
  /**
   * 0 - Поиск исполнителя (SearchExecutor)
   * Самое начало - холодный голубой цвет
   */
  0: {
    key: 'SearchExecutor',
    translationKey: 'Searching for performer',
    gradient: ['#93C5FD', '#60A5FA'], // Голубой градиент
    color: '#60A5FA',
    backgroundColor: '#EFF6FF',
    icon: 'search-outline',
    progress: 10, // 10% прогресса
    category: 'active',
    description: 'Заказ создан, ищем исполнителя',
  },

  /**
   * 2 - Выбор исполнителя (SelectingExecutor)
   * Есть отклики - синий цвет
   */
  2: {
    key: 'SelectingExecutor',
    translationKey: 'Selecting executor',
    gradient: ['#60A5FA', '#3B82F6'], // Синий градиент
    color: '#3B82F6',
    backgroundColor: '#DBEAFE',
    icon: 'people-outline',
    progress: 30, // 30% прогресса
    category: 'active',
    description: 'Заказчик выбирает исполнителя из откликов',
  },

  /**
   * 3 - Исполнитель выбран (ExecutorSelected)
   * Исполнитель выбран - жёлто-оранжевый
   */
  3: {
    key: 'ExecutorSelected',
    translationKey: 'Executor selected',
    gradient: ['#FCD34D', '#FBBF24'], // Жёлтый градиент
    color: '#F59E0B',
    backgroundColor: '#FEF3C7',
    icon: 'checkmark-circle-outline',
    progress: 50, // 50% прогресса
    category: 'active',
    description: 'Исполнитель выбран, обмен контактами',
  },

  /**
   * 4 - В работе (InWork)
   * Работа идёт - оранжевый
   */
  4: {
    key: 'InWork',
    translationKey: 'In work',
    gradient: ['#FB923C', '#F97316'], // Оранжевый градиент
    color: '#F97316',
    backgroundColor: '#FFEDD5',
    icon: 'hammer-outline',
    progress: 70, // 70% прогресса
    category: 'active',
    description: 'Исполнитель работает над заказом',
  },

  /**
   * 5 - Ожидание подтверждения (AwaitingConfirmation)
   * Почти готово - светло-зелёный
   */
  5: {
    key: 'AwaitingConfirmation',
    translationKey: 'Awaiting confirmation',
    gradient: ['#6EE7B7', '#34D399'], // Светло-зелёный градиент
    color: '#10B981',
    backgroundColor: '#D1FAE5',
    icon: 'time-outline',
    progress: 90, // 90% прогресса
    category: 'active',
    description: 'Работа завершена, ждём подтверждения заказчика',
  },

  // ============================================
  // ЗАВЕРШЁННЫЕ СТАТУСЫ (успех)
  // ============================================

  /**
   * 7 - Закрыт (Closed)
   * Успешно завершён - зелёный
   */
  7: {
    key: 'Closed',
    translationKey: 'Closed',
    gradient: ['#34D399', '#10B981'], // Зелёный градиент
    color: '#10B981',
    backgroundColor: '#D1FAE5',
    icon: 'checkmark-done-outline',
    progress: 100, // 100% прогресса
    category: 'completed',
    description: 'Заказ успешно завершён',
  },

  /**
   * 8 - Завершён (Completed)
   * Успешно завершён - зелёный
   */
  8: {
    key: 'Completed',
    translationKey: 'Completed',
    gradient: ['#34D399', '#10B981'], // Зелёный градиент
    color: '#10B981',
    backgroundColor: '#D1FAE5',
    icon: 'checkmark-done-outline',
    progress: 100, // 100% прогресса
    category: 'completed',
    description: 'Заказ успешно завершён',
  },

  // ============================================
  // НЕГАТИВНЫЕ СТАТУСЫ
  // ============================================

  /**
   * 1 - Отменён (Cancelled)
   * Отменён заказчиком - серый
   */
  1: {
    key: 'Cancelled',
    translationKey: 'Cancelled',
    gradient: ['#D1D5DB', '#9CA3AF'], // Серый градиент
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    icon: 'close-circle-outline',
    progress: 0,
    category: 'cancelled',
    description: 'Заказ отменён заказчиком',
  },

  /**
   * 6 - Отклонён (Rejected)
   * Отклонён системой - красный
   */
  6: {
    key: 'Rejected',
    translationKey: 'Rejected',
    gradient: ['#FCA5A5', '#EF4444'], // Красный градиент
    color: '#EF4444',
    backgroundColor: '#FEE2E2',
    icon: 'close-circle-outline',
    progress: 0,
    category: 'rejected',
    description: 'Заказ отклонён',
  },

  /**
   * 9 - Удалён (Deleted)
   * Удалён из системы - тёмно-серый
   */
  9: {
    key: 'Deleted',
    translationKey: 'Deleted',
    gradient: ['#9CA3AF', '#6B7280'], // Тёмно-серый градиент
    color: '#4B5563',
    backgroundColor: '#E5E7EB',
    icon: 'trash-outline',
    progress: 0,
    category: 'deleted',
    description: 'Заказ удалён из системы',
  },

  // ============================================
  // СТАТУСЫ ПОСРЕДНИКА (Mediator)
  // ============================================

  /**
   * 10 - Посредник: Этап 1 - Уточнение деталей (MediatorStep1)
   */
  10: {
    key: 'MediatorStep1',
    translationKey: 'Mediator: Clarifying details',
    gradient: ['#93C5FD', '#60A5FA'], // Голубой (VIP)
    color: '#3B82F6',
    backgroundColor: '#EFF6FF',
    icon: 'document-text-outline',
    progress: 30,
    category: 'mediator',
    description: 'Посредник уточняет детали заказа',
    isMediator: true,
  },

  /**
   * 11 - Посредник: Этап 2 - Поиск исполнителя (MediatorStep2)
   */
  11: {
    key: 'MediatorStep2',
    translationKey: 'Mediator: Finding executor',
    gradient: ['#60A5FA', '#3B82F6'], // Синий (VIP)
    color: '#2563EB',
    backgroundColor: '#DBEAFE',
    icon: 'search-outline',
    progress: 50,
    category: 'mediator',
    description: 'Посредник ищет исполнителя',
    isMediator: true,
  },

  /**
   * 12 - Посредник: Этап 3 - Реализация проекта (MediatorStep3)
   */
  12: {
    key: 'MediatorStep3',
    translationKey: 'Mediator: Project realization',
    gradient: ['#FCD34D', '#FBBF24'], // Жёлто-золотой (VIP)
    color: '#F59E0B',
    backgroundColor: '#FEF3C7',
    icon: 'hammer-outline',
    progress: 80,
    category: 'mediator',
    description: 'Посредник координирует выполнение заказа',
    isMediator: true,
  },

  /**
   * 13 - Посредник: Архивирован (MediatorArchived)
   */
  13: {
    key: 'MediatorArchived',
    translationKey: 'Mediator: Archived',
    gradient: ['#34D399', '#10B981'], // Зелёный (завершён)
    color: '#10B981',
    backgroundColor: '#D1FAE5',
    icon: 'archive-outline',
    progress: 100,
    category: 'completed',
    description: 'Заказ завершён посредником и архивирован',
    isMediator: true,
  },
};

/**
 * Получить конфигурацию статуса по ID
 * @param {number} statusId - ID статуса
 * @returns {Object} Конфигурация статуса
 */
export const getOrderStatus = (statusId) => {
  return ORDER_STATUSES[statusId] || {
    key: 'Unknown',
    translationKey: 'Unknown status',
    gradient: ['#E5E7EB', '#D1D5DB'],
    color: '#9CA3AF',
    backgroundColor: '#F3F4F6',
    icon: 'help-circle-outline',
    progress: 0,
    category: 'unknown',
    description: 'Неизвестный статус',
  };
};

/**
 * Получить градиент для статуса
 * @param {number} statusId - ID статуса
 * @returns {Array<string>} Массив цветов градиента
 */
export const getStatusGradient = (statusId) => {
  return getOrderStatus(statusId).gradient;
};

/**
 * Получить иконку для статуса
 * @param {number} statusId - ID статуса
 * @returns {string} Название иконки Ionicons
 */
export const getStatusIcon = (statusId) => {
  return getOrderStatus(statusId).icon;
};

/**
 * Получить основной цвет статуса
 * @param {number} statusId - ID статуса
 * @returns {string} Hex цвет
 */
export const getStatusColor = (statusId) => {
  return getOrderStatus(statusId).color;
};

/**
 * Получить цвет фона для статуса
 * @param {number} statusId - ID статуса
 * @returns {string} Hex цвет
 */
export const getStatusBackgroundColor = (statusId) => {
  return getOrderStatus(statusId).backgroundColor;
};

/**
 * Получить процент прогресса заказа
 * @param {number} statusId - ID статуса
 * @returns {number} Процент от 0 до 100
 */
export const getStatusProgress = (statusId) => {
  return getOrderStatus(statusId).progress;
};

/**
 * Проверить, является ли статус активным
 * @param {number} statusId - ID статуса
 * @returns {boolean}
 */
export const isActiveStatus = (statusId) => {
  const status = getOrderStatus(statusId);
  return status.category === 'active' || status.category === 'mediator';
};

/**
 * Проверить, является ли статус завершённым
 * @param {number} statusId - ID статуса
 * @returns {boolean}
 */
export const isCompletedStatus = (statusId) => {
  return getOrderStatus(statusId).category === 'completed';
};

/**
 * Проверить, является ли статус негативным
 * @param {number} statusId - ID статуса
 * @returns {boolean}
 */
export const isNegativeStatus = (statusId) => {
  const status = getOrderStatus(statusId);
  return ['cancelled', 'rejected', 'deleted'].includes(status.category);
};

/**
 * Проверить, является ли заказ с посредником
 * @param {number} statusId - ID статуса
 * @returns {boolean}
 */
export const isMediatorOrder = (statusId) => {
  return getOrderStatus(statusId).isMediator === true;
};

/**
 * Получить все активные статусы
 * @returns {Array<Object>}
 */
export const getActiveStatuses = () => {
  return Object.entries(ORDER_STATUSES)
    .filter(([_, config]) => config.category === 'active' || config.category === 'mediator')
    .map(([id, config]) => ({id: parseInt(id), ...config}));
};

/**
 * Получить все завершённые статусы
 * @returns {Array<Object>}
 */
export const getCompletedStatuses = () => {
  return Object.entries(ORDER_STATUSES)
    .filter(([_, config]) => config.category === 'completed')
    .map(([id, config]) => ({id: parseInt(id), ...config}));
};

/**
 * Цветовая легенда для визуализации прогресса
 */
export const STATUS_COLOR_LEGEND = {
  start: {
    label: 'Начало работы',
    colors: ['#93C5FD', '#60A5FA', '#3B82F6'], // Голубой → Синий
    statuses: [0, 2],
  },
  progress: {
    label: 'В процессе',
    colors: ['#FCD34D', '#FBBF24', '#FB923C', '#F97316'], // Жёлтый → Оранжевый
    statuses: [3, 4],
  },
  finishing: {
    label: 'Завершение',
    colors: ['#6EE7B7', '#34D399', '#10B981'], // Светло-зелёный → Зелёный
    statuses: [5, 7, 8],
  },
  negative: {
    label: 'Негативные',
    colors: ['#D1D5DB', '#9CA3AF', '#FCA5A5', '#EF4444'], // Серый, Красный
    statuses: [1, 6, 9],
  },
  mediator: {
    label: 'VIP сопровождение',
    colors: ['#93C5FD', '#60A5FA', '#FCD34D'], // Голубой → Золотой
    statuses: [10, 11, 12, 13],
  },
};

export default {
  ORDER_STATUSES,
  getOrderStatus,
  getStatusGradient,
  getStatusIcon,
  getStatusColor,
  getStatusBackgroundColor,
  getStatusProgress,
  isActiveStatus,
  isCompletedStatus,
  isNegativeStatus,
  isMediatorOrder,
  getActiveStatuses,
  getCompletedStatuses,
  STATUS_COLOR_LEGEND,
};


