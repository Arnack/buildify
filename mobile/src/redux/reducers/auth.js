const initialState = {
  logged: false,
  token: null,
  refreshToken: null,
  userData: null,
  categories: [],
};

export const auth = (state = initialState, action) => {
  switch (action.type) {
    case 'LOG_IN':
      return {
        ...state,
        logged: true,
        token: action.payload.token,
        userData: action.payload.userData,
      };

    case 'LOG_OUT':
      return {
        ...initialState,
      };

    case 'SET_USERDATA':
      // 📊 DEBUG: Подробное логирование для отладки
      console.log('🔄 [Redux] SET_USERDATA action received');
      console.log('📥 [Redux] CURRENT userData:', {
        verification_status: state.userData?.verification_status,
        license_file_path: state.userData?.license_file_path,
        verification_comment: state.userData?.verification_comment,
      });
      console.log('📤 [Redux] NEW payload:', {
        verification_status: action.payload?.verification_status,
        license_file_path: action.payload?.license_file_path,
        verification_comment: action.payload?.verification_comment,
      });
      
      // ✅ ИСПРАВЛЕНИЕ: Заменяем userData полностью, а не мержим
      // Это предотвращает сохранение старых вложенных объектов
      const newState = {
        ...state,
        userData: action.payload,
      };
      
      console.log('✅ [Redux] FINAL userData after update:', {
        verification_status: newState.userData?.verification_status,
        license_file_path: newState.userData?.license_file_path,
        verification_comment: newState.userData?.verification_comment,
      });
      
      return newState;

    case 'SET_CATEGORIES':
      return {
        ...state,
        categories: action.payload,
      };
    default:
      return state;
  }
};
