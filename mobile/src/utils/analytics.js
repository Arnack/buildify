/**
 * Утилита для аналитики событий
 * Интегрируется с Firebase Analytics и Mixpanel
 */

// Функция для логирования событий
export const logEvent = (eventName, params = {}) => {
  try {
    console.log(`[Analytics] ${eventName}`, params);
    
    // TODO: Подключить Firebase Analytics
    // analytics().logEvent(eventName, params);
    
    // TODO: Подключить Mixpanel
    // mixpanel.track(eventName, params);
  } catch (error) {
    console.error('[Analytics] Error logging event:', error);
  }
};

// Специфичные события для главного экрана заказчика
export const MainScreenEvents = {
  SCREEN_VIEW: 'main_customer_screen_view',
  NOTIFICATION_CLICK: 'main_notification_click',
  AVATAR_CLICK: 'main_avatar_click',
  VERIFICATION_INFO_OPEN: 'main_verification_info_open',
  AI_DESIGN_CLICK: 'main_ai_design_click',
  QUICK_SEARCH_CLICK: 'main_quick_search_click',
  CREATE_ORDER_CLICK: 'main_create_order_click',
  AI_BANNER_CLICK: 'main_ai_banner_click',
  CATEGORY_CLICK: 'main_category_click',
  VIEW_ALL_CATEGORIES: 'main_view_all_categories',
  CREATE_ORDER_IN_CATEGORY: 'main_create_order_in_category',
  VIEW_WORKERS_IN_CATEGORY: 'main_view_workers_in_category',
  SCREEN_REFRESH: 'main_screen_refresh',
};

// Обертка для трекинга навигации
export const trackScreenView = (screenName, params = {}) => {
  logEvent('screen_view', {
    screen_name: screenName,
    ...params,
  });
};

// Обертка для трекинга кнопок
export const trackButtonClick = (buttonName, params = {}) => {
  logEvent('button_click', {
    button_name: buttonName,
    ...params,
  });
};

