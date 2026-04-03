import {useState, useEffect} from 'react';
import {apiService} from '../services/index';

export function useWelcomeScreen(language = 'en-US') {
  const [setting, setSetting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, [language]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Получаем настройки приветственного экрана с API
      const response = await apiService.request({
        method: 'GET',
        url: `/welcome-screen/${language}`,
      });
      
      if (response.success && response.result) {
        setSetting(response.result);
      }
    } catch (err) {
      console.error('Error fetching welcome screen settings:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return {
    setting,
    loading,
    error,
    refresh: fetchSettings,
  };
}

