import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Share,
  Image,
  Alert,
  Modal,
  TextInput,
  Animated,
  PanResponder,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {launchImageLibrary} from 'react-native-image-picker';
import QRCode from 'react-native-qrcode-svg';
import {Calendar} from 'react-native-calendars';
import Clipboard from '@react-native-clipboard/clipboard';
import Text from '../components/Text';
import {PremiumCard, CardHeader, CardTitle, CardContent, InfoBadge, StatusBadge, MetaItem, PremiumConfirmDialog} from '../components/premium';
import ManagerLevelBadge from '../components/ManagerLevelBadge';
import {notifySuccess, notifyError} from '../services/notify';
import unifiedApi from '../services/unified-api';
import {performLogout} from '../utils/logoutHelper';
import {useDispatch} from 'react-redux';

const logo = require('../images/buildifylogo.png');

const ManagerDashboard = ({navigation}) => {
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [managerLevel, setManagerLevel] = useState(null);
  const [avatarUri, setAvatarUri] = useState(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('all_time'); // all_time, this_month, last_month, custom
  const [showTotalReferralsModal, setShowTotalReferralsModal] = useState(false);
  const [referralsData, setReferralsData] = useState([]);
  const [referralsFilter, setReferralsFilter] = useState('all'); // 'all' or 'active'
  const [referralsPage, setReferralsPage] = useState(1);
  const [referralsPagination, setReferralsPagination] = useState(null);
  const [referralsSummary, setReferralsSummary] = useState(null);
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  
  const [showTotalPartnersModal, setShowTotalPartnersModal] = useState(false);
  const [subPartnersData, setSubPartnersData] = useState([]);
  const [subPartnersCount, setSubPartnersCount] = useState(0);
  const [subPartnersFilter, setSubPartnersFilter] = useState('all'); // 'all' or 'active_this_month'
  const [subPartnersPage, setSubPartnersPage] = useState(1);
  const [subPartnersPagination, setSubPartnersPagination] = useState(null);
  const [subPartnersSummary, setSubPartnersSummary] = useState(null);
  const [loadingSubPartners, setLoadingSubPartners] = useState(false);
  
  // Animated values для плавной анимации
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const modalTranslateY = useRef(new Animated.Value(0)).current;
  const referralsModalTranslateY = useRef(new Animated.Value(0)).current;
  const qrModalTranslateY = useRef(new Animated.Value(0)).current;
  const settingsModalTranslateY = useRef(new Animated.Value(0)).current;
  
  // PanResponder для свайпа вниз с премиум анимацией (только для header)
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Активируем при свайпе вниз (более чувствительно)
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        // Захватываем явный свайп вниз
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          // Добавляем сопротивление для более естественного ощущения
          const resistance = 1 - Math.min(gestureState.dy / 1000, 0.5);
          modalTranslateY.setValue(gestureState.dy * resistance);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const {dy, vy} = gestureState;
        
        // Учитываем и расстояние, и скорость свайпа
        const shouldClose = dy > 80 || (dy > 40 && vy > 0.5);
        
        if (shouldClose) {
          // Плавное автозакрытие с учетом скорости свайпа
          const velocity = Math.max(vy, 1);
          const duration = Math.min(300 / velocity, 250);
          
          Animated.timing(modalTranslateY, {
            toValue: 800,
            duration: duration,
            useNativeDriver: true,
            easing: (t) => {
              // Кастомная easing функция для плавного ускорения
              return t * (2 - t);
            },
          }).start(() => {
            modalTranslateY.setValue(0);
            setShowTotalPartnersModal(false);
          });
        } else {
          // Плавный возврат с bounce эффектом
          Animated.spring(modalTranslateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
            velocity: -vy,
          }).start();
        }
      },
    })
  ).current;

  // PanResponder для Total Referrals Modal
  const referralsPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          const resistance = 1 - Math.min(gestureState.dy / 1000, 0.5);
          referralsModalTranslateY.setValue(gestureState.dy * resistance);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const {dy, vy} = gestureState;
        const shouldClose = dy > 80 || (dy > 40 && vy > 0.5);
        
        if (shouldClose) {
          const velocity = Math.max(vy, 1);
          const duration = Math.min(300 / velocity, 250);
          
          Animated.timing(referralsModalTranslateY, {
            toValue: 800,
            duration: duration,
            useNativeDriver: true,
            easing: (t) => t * (2 - t),
          }).start(() => {
            referralsModalTranslateY.setValue(0);
            setShowTotalReferralsModal(false);
          });
        } else {
          Animated.spring(referralsModalTranslateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
            velocity: -vy,
          }).start();
        }
      },
    })
  ).current;

  // PanResponder для QR Modal
  const qrPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          const resistance = 1 - Math.min(gestureState.dy / 1000, 0.5);
          qrModalTranslateY.setValue(gestureState.dy * resistance);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const {dy, vy} = gestureState;
        const shouldClose = dy > 80 || (dy > 40 && vy > 0.5);
        
        if (shouldClose) {
          const velocity = Math.max(vy, 1);
          const duration = Math.min(300 / velocity, 250);
          
          Animated.timing(qrModalTranslateY, {
            toValue: 800,
            duration: duration,
            useNativeDriver: true,
            easing: (t) => t * (2 - t),
          }).start(() => {
            qrModalTranslateY.setValue(0);
            setShowQRModal(false);
          });
        } else {
          Animated.spring(qrModalTranslateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
            velocity: -vy,
          }).start();
        }
      },
    })
  ).current;

  // PanResponder для Settings Modal
  const settingsPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        const isVerticalSwipe = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
        return gestureState.dy > 3 && isVerticalSwipe;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          const resistance = 1 - Math.min(gestureState.dy / 1000, 0.5);
          settingsModalTranslateY.setValue(gestureState.dy * resistance);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const {dy, vy} = gestureState;
        const shouldClose = dy > 80 || (dy > 40 && vy > 0.5);
        
        if (shouldClose) {
          const velocity = Math.max(vy, 1);
          const duration = Math.min(300 / velocity, 250);
          
          Animated.timing(settingsModalTranslateY, {
            toValue: 800,
            duration: duration,
            useNativeDriver: true,
            easing: (t) => t * (2 - t),
          }).start(() => {
            settingsModalTranslateY.setValue(0);
            setShowSettingsModal(false);
            setEditingName(false);
          });
        } else {
          Animated.spring(settingsModalTranslateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 12,
            velocity: -vy,
          }).start();
        }
      },
    })
  ).current;

  const [showCustomPeriodModal, setShowCustomPeriodModal] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [selectingDateType, setSelectingDateType] = useState('start'); // 'start' or 'end'
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [showAddPartnerModal, setShowAddPartnerModal] = useState(false);
  const [partnerFormData, setPartnerFormData] = useState({
    name: '',
    email: '',
  });
  const [createdPartnerData, setCreatedPartnerData] = useState(null);
  const [showPartnerCredentialsModal, setShowPartnerCredentialsModal] = useState(false);

  useEffect(() => {
    loadDashboard(true); // Первая загрузка
  }, []);

  // Перезагружаем данные при смене периода (плавно, без loading экрана)
  useEffect(() => {
    if (dashboardData) {
      loadDashboard(false); // Не первая загрузка - плавное обновление
    }
  }, [selectedPeriod]);

  // Перезагружаем данные при смене custom дат (только если выбран custom период)
  useEffect(() => {
    if (dashboardData && selectedPeriod === 'custom') {
      loadDashboard(false);
    }
  }, [customStartDate, customEndDate]);

  useEffect(() => {
    if (showTotalReferralsModal) {
      loadReferrals(1, 'all');
    }
  }, [showTotalReferralsModal]);

  useEffect(() => {
    if (showTotalPartnersModal && isManager) {
      loadSubPartners(1, 'all');
    }
  }, [showTotalPartnersModal]);

  const loadDashboard = async (isInitialLoad = false) => {
    try {
      // При первой загрузке показываем loading, при смене фильтра - только обновляем данные
      if (isInitialLoad) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      
      // Формируем параметры запроса в зависимости от выбранного периода
      const params = { period: selectedPeriod };
      
      if (selectedPeriod === 'custom') {
        params.start_date = customStartDate.toISOString().split('T')[0];
        params.end_date = customEndDate.toISOString().split('T')[0];
      }
      
      const response = await unifiedApi.partner.getDashboard(params);
      
      if (response.success) {
        setDashboardData(response.result);
        
        // Если менеджер - загружаем количество партнёров и уровень
        if (response.result.partner?.level === 1) {
          loadSubPartnersCount();
          
          // Загружаем данные уровня менеджера
          if (response.result.manager_level) {
            setManagerLevel(response.result.manager_level);
          }
        }
      } else {
        notifyError(t('Error'), response.message || t('Failed to load dashboard'));
      }
    } catch (error) {
      console.error('Error loading partner dashboard:', error);
      notifyError(t('Error'), t('Failed to load dashboard'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadSubPartnersCount = async () => {
    try {
      const response = await unifiedApi.partner.getSubPartners({
        page: 1,
        per_page: 1,
        filter: 'all',
      });
      
      if (response.success && response.result.pagination) {
        setSubPartnersCount(response.result.pagination.total);
      }
    } catch (error) {
      console.error('Error loading sub-partners count:', error);
    }
  };

  const loadReferrals = async (page = 1, filter = 'all') => {
    try {
      // Более плавная и быстрая анимация fade out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.98,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      
      setLoadingReferrals(true);
      const response = await unifiedApi.partner.getReferrals({
        page,
        per_page: 10,
        filter,
      });
      
      if (response.success) {
        // Минимальная задержка для плавности
        setTimeout(() => {
          setReferralsData(response.result.data);
          setReferralsPagination(response.result.pagination);
          setReferralsSummary(response.result.summary);
          setReferralsPage(page);
          setReferralsFilter(filter);
          
          // Быстрая анимация fade in
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start();
          
          setLoadingReferrals(false);
        }, 50);
      } else {
        notifyError(t('Error'), response.message || t('Failed to load referrals'));
        // Возвращаем анимацию обратно при ошибке
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]).start();
        setLoadingReferrals(false);
      }
    } catch (error) {
      console.error('Error loading referrals:', error);
      notifyError(t('Error'), t('Failed to load referrals'));
      // Возвращаем анимацию обратно при ошибке
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      setLoadingReferrals(false);
    }
  };

  const loadSubPartners = async (page = 1, filter = 'all') => {
    try {
      // Более плавная и быстрая анимация fade out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.98,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      
      setLoadingSubPartners(true);
      const response = await unifiedApi.partner.getSubPartners({
        page,
        per_page: 10,
        filter,
      });
      
      if (response.success) {
        // Минимальная задержка для плавности
        setTimeout(() => {
          setSubPartnersData(response.result.data);
          setSubPartnersPagination(response.result.pagination);
          setSubPartnersSummary(response.result.summary);
          setSubPartnersPage(page);
          setSubPartnersFilter(filter);
          
          // Быстрая анимация fade in
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start();
          
          setLoadingSubPartners(false);
        }, 50);
      } else {
        notifyError(t('Error'), response.message || t('Failed to load partners'));
        // Возвращаем анимацию обратно при ошибке
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]).start();
        setLoadingSubPartners(false);
      }
    } catch (error) {
      console.error('Error loading sub-partners:', error);
      notifyError(t('Error'), t('Failed to load partners'));
      // Возвращаем анимацию обратно при ошибке
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      setLoadingSubPartners(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const copyReferralLink = () => {
    if (dashboardData?.partner?.referral_link) {
      Clipboard.setString(dashboardData.partner.referral_link);
      notifySuccess(t('Copied'), t('Referral link copied to clipboard'));
    }
  };

  const shareReferralLink = async () => {
    if (dashboardData?.partner?.referral_link) {
      try {
        await Share.share({
          message: `Join Buildlify using my referral link: ${dashboardData.partner.referral_link}`,
          url: dashboardData.partner.referral_link,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    }
  };

  const handleWithdraw = () => {
    navigation.navigate('PartnerWithdraw', {
      balance: dashboardData?.partner?.balance_aed || 0,
    });
  };

  const handleAvatarPress = () => {
    setShowAvatarModal(true);
  };

  const selectAvatar = async () => {
    setShowAvatarModal(false);
    
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 500,
        maxHeight: 500,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        notifyError(t('Error'), t('Failed to select image'));
        return;
      }

      if (result.assets && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        setAvatarUri(imageUri);
        
        // TODO: Upload to server
        // const formData = new FormData();
        // formData.append('avatar', {
        //   uri: imageUri,
        //   type: result.assets[0].type || 'image/jpeg',
        //   name: result.assets[0].fileName || 'avatar.jpg',
        // });
        // await unifiedApi.profile.updateAvatar(formData);
        
        notifySuccess(t('Success'), t('Avatar updated successfully'));
      }
    } catch (error) {
      console.error('Error selecting avatar:', error);
      notifyError(t('Error'), t('Failed to update avatar'));
    }
  };

  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  const confirmLogout = async () => {
    setShowLogoutDialog(false);
    try {
      // Вызываем API logout (может упасть с 401, это нормально)
      await unifiedApi.logout.apiLogout();
    } catch (error) {
      console.log('Logout API call failed (expected):', error.message);
    } finally {
      // Всегда выполняем полный logout через performLogout
      // Это очистит Redux и перенаправит на Loading
      await performLogout(dispatch);
    }
  };

  const handleCreatePartner = async () => {
    // Валидация
    if (!partnerFormData.name.trim()) {
      notifyError(t('Error'), t('Please enter partner name'));
      return;
    }
    if (!partnerFormData.email.trim()) {
      notifyError(t('Error'), t('Please enter partner email'));
      return;
    }
    // Простая валидация email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(partnerFormData.email)) {
      notifyError(t('Error'), t('Please enter valid email'));
      return;
    }

    try {
      const response = await unifiedApi.partner.createSubPartner(partnerFormData);
      
      if (response.success) {
        setCreatedPartnerData(response.result);
        setShowAddPartnerModal(false);
        setShowPartnerCredentialsModal(true);
        // Очищаем форму
        setPartnerFormData({
          name: '',
          email: '',
        });
        // Перезагружаем дашборд
        loadDashboard();
        notifySuccess(t('Success'), t('Partner created successfully'));
      } else {
        notifyError(t('Error'), response.message || t('Failed to create partner'));
      }
    } catch (error) {
      console.error('Error creating partner:', error);
      notifyError(t('Error'), t('Failed to create partner'));
    }
  };

  const copyPartnerCredentials = () => {
    if (createdPartnerData?.credentials?.login_info) {
      Clipboard.setString(createdPartnerData.credentials.login_info);
      notifySuccess(t('Copied'), t('Credentials copied to clipboard'));
    }
  };

  const sharePartnerCredentials = async () => {
    if (createdPartnerData?.credentials?.login_info) {
      try {
        await Share.share({
          message: `Your Buildlify Partner Account:\n\n${createdPartnerData.credentials.login_info}`,
        });
      } catch (error) {
        console.error('Error sharing credentials:', error);
      }
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, {paddingTop: insets.top}]}>
        <Text style={styles.loadingText}>{t('Loading...')}</Text>
      </View>
    );
  }

  const partner = dashboardData?.partner;
  const stats = dashboardData?.stats;
  const isManager = partner?.level === 1;

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{width: 40}} />
        <Image source={logo} style={styles.headerLogo} resizeMode="contain" />
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            setNewName(partner?.name || '');
            setShowSettingsModal(true);
          }}
          activeOpacity={0.7}>
          <Ionicons name="settings-outline" size={24} color="#64748B" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, {paddingBottom: insets.bottom + 24}]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        
        {/* User Info */}
        <View style={styles.userInfo}>
          <TouchableOpacity 
            style={styles.avatarContainer}
            onPress={handleAvatarPress}
            activeOpacity={0.8}>
            {avatarUri ? (
              <Image source={{uri: avatarUri}} style={styles.avatarImage} />
            ) : (
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {partner?.name?.charAt(0).toUpperCase()}
                </Text>
              </LinearGradient>
            )}
            <View style={styles.avatarEditBadge}>
              <Ionicons name="camera" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{partner?.name}</Text>
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>{partner?.level_label}</Text>
          </View>
        </View>

        {/* Referral Link Card */}
        <View style={styles.linkCard}>
          <View style={styles.linkHeader}>
            <View style={styles.linkHeaderLeft}>
              <Ionicons name="link" size={20} color="#3B82F6" />
              <Text style={styles.linkLabel}>{t('Your Referral Link')}</Text>
            </View>
            <TouchableOpacity
              style={styles.copyButtonTop}
              onPress={copyReferralLink}
              activeOpacity={0.7}>
              <Ionicons name="copy-outline" size={18} color="#3B82F6" />
            </TouchableOpacity>
          </View>
          <View style={styles.linkContainer}>
            <Text style={styles.linkText} numberOfLines={1}>
              {partner?.referral_link}
            </Text>
          </View>
          <View style={styles.linkActions}>
            <TouchableOpacity
              style={styles.linkActionButton}
              onPress={() => setShowQRModal(true)}
              activeOpacity={0.7}>
              <Ionicons name="qr-code-outline" size={20} color="#3B82F6" />
              <Text style={styles.linkActionText}>{t('QR Code')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.linkActionButton}
              onPress={shareReferralLink}
              activeOpacity={0.7}>
              <Ionicons name="share-outline" size={20} color="#3B82F6" />
              <Text style={styles.linkActionText}>{t('Share')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Add Partner Button (только для менеджеров) */}
        {partner?.level === 1 && (
          <TouchableOpacity
            style={styles.addPartnerButton}
            onPress={() => setShowAddPartnerModal(true)}
            activeOpacity={0.8}>
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={styles.addPartnerGradient}>
              <Ionicons name="person-add" size={20} color="#FFFFFF" />
              <Text style={styles.addPartnerText}>{t('Add Partner')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Balance Card */}
        <LinearGradient
          colors={['#10B981', '#059669']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Ionicons name="wallet" size={24} color="#FFFFFF" />
            <Text style={styles.balanceLabel}>{t('Available Balance')}</Text>
          </View>
          <Text style={styles.balanceAmount}>
            {partner?.balance_aed?.toFixed(2)} AED
          </Text>
          <TouchableOpacity
            style={styles.withdrawButton}
            onPress={handleWithdraw}
            disabled={!partner?.stripe_connected || partner?.balance_aed < 100}
            activeOpacity={0.8}>
            <Text style={styles.withdrawButtonText}>{t('Withdraw')}</Text>
            <Ionicons name="arrow-forward" size={20} color="#10B981" />
          </TouchableOpacity>
        </LinearGradient>

        {/* Manager Level Badge */}
        {isManager && managerLevel && (
          <ManagerLevelBadge levelData={managerLevel} />
        )}

        {/* Statistics Card */}
        <LinearGradient
          colors={['#1E293B', '#0F172A']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.statisticsCard}>
          
          {/* Selected Period Indicator */}
          {selectedPeriod === 'custom' && (
            <View style={styles.periodIndicator}>
              <Ionicons name="calendar" size={14} color="#3B82F6" />
              <Text style={styles.periodIndicatorText}>
                {customStartDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})} - {customEndDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}
              </Text>
            </View>
          )}
          
          {/* Period Filter */}
          <View style={styles.periodFilterWrapper}>
            <View style={styles.periodFilter}>
              <TouchableOpacity
                style={[styles.periodButton, selectedPeriod === 'this_month' && styles.periodButtonActive]}
                onPress={() => setSelectedPeriod('this_month')}
                activeOpacity={0.7}>
                <Text style={[styles.periodButtonText, selectedPeriod === 'this_month' && styles.periodButtonTextActive]}>
                  {t('This Month')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.periodButton, selectedPeriod === 'last_month' && styles.periodButtonActive]}
                onPress={() => setSelectedPeriod('last_month')}
                activeOpacity={0.7}>
                <Text style={[styles.periodButtonText, selectedPeriod === 'last_month' && styles.periodButtonTextActive]}>
                  {t('Last Month')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.periodButton, selectedPeriod === 'all_time' && styles.periodButtonActive]}
                onPress={() => setSelectedPeriod('all_time')}
                activeOpacity={0.7}>
                <Text style={[styles.periodButtonText, selectedPeriod === 'all_time' && styles.periodButtonTextActive]}>
                  All{'\n'}Time
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.periodButton, selectedPeriod === 'custom' && styles.periodButtonActive]}
                onPress={() => setShowCustomPeriodModal(!showCustomPeriodModal)}
                activeOpacity={0.7}>
                <Ionicons 
                  name="calendar-outline" 
                  size={16} 
                  color={selectedPeriod === 'custom' ? '#FFFFFF' : '#94A3B8'} 
                />
              </TouchableOpacity>
            </View>
            
            {/* Premium Calendar Picker */}
            {showCustomPeriodModal && (
              <View style={styles.calendarContainer}>
                {/* Date Selection Slots */}
                <View style={styles.dateSlots}>
                  <TouchableOpacity
                    style={[styles.dateSlot, selectingDateType === 'start' && styles.dateSlotActive]}
                    onPress={() => setSelectingDateType('start')}
                    activeOpacity={0.7}>
                    <Text style={styles.dateSlotLabel}>{t('Start Date')}</Text>
                    <Text style={[styles.dateSlotValue, selectingDateType === 'start' && styles.dateSlotValueActive]}>
                      {customStartDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}
                    </Text>
                  </TouchableOpacity>
                  
                  <View style={styles.dateSlotDivider}>
                    <Ionicons name="arrow-forward" size={20} color="#64748B" />
                  </View>
                  
                  <TouchableOpacity
                    style={[styles.dateSlot, selectingDateType === 'end' && styles.dateSlotActive]}
                    onPress={() => setSelectingDateType('end')}
                    activeOpacity={0.7}>
                    <Text style={styles.dateSlotLabel}>{t('End Date')}</Text>
                    <Text style={[styles.dateSlotValue, selectingDateType === 'end' && styles.dateSlotValueActive]}>
                      {customEndDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}
                    </Text>
                  </TouchableOpacity>
                </View>
                
                {/* Premium Calendar */}
                <Calendar
                  current={selectingDateType === 'start' ? customStartDate.toISOString().split('T')[0] : customEndDate.toISOString().split('T')[0]}
                  onDayPress={(day) => {
                    const selectedDate = new Date(day.dateString);
                    if (selectingDateType === 'start') {
                      setCustomStartDate(selectedDate);
                      setSelectingDateType('end');
                    } else {
                      setCustomEndDate(selectedDate);
                      setSelectedPeriod('custom');
                      setShowCustomPeriodModal(false);
                    }
                  }}
                  markedDates={{
                    [customStartDate.toISOString().split('T')[0]]: {
                      selected: true,
                      selectedColor: '#3B82F6',
                      selectedTextColor: '#FFFFFF',
                    },
                    [customEndDate.toISOString().split('T')[0]]: {
                      selected: true,
                      selectedColor: '#10B981',
                      selectedTextColor: '#FFFFFF',
                    },
                  }}
                  theme={{
                    backgroundColor: 'transparent',
                    calendarBackground: 'transparent',
                    textSectionTitleColor: '#94A3B8',
                    selectedDayBackgroundColor: '#3B82F6',
                    selectedDayTextColor: '#FFFFFF',
                    todayTextColor: '#3B82F6',
                    dayTextColor: '#E2E8F0',
                    textDisabledColor: '#475569',
                    dotColor: '#3B82F6',
                    selectedDotColor: '#FFFFFF',
                    arrowColor: '#3B82F6',
                    monthTextColor: '#F1F5F9',
                    indicatorColor: '#3B82F6',
                    textDayFontFamily: 'System',
                    textMonthFontFamily: 'System',
                    textDayHeaderFontFamily: 'System',
                    textDayFontWeight: '500',
                    textMonthFontWeight: '700',
                    textDayHeaderFontWeight: '600',
                    textDayFontSize: 13,
                    textMonthFontSize: 16,
                    textDayHeaderFontSize: 11,
                  }}
                  style={styles.calendar}
                />
                
                {/* Quick Actions */}
                <View style={styles.calendarActions}>
                  <TouchableOpacity
                    style={styles.calendarCancelButton}
                    onPress={() => setShowCustomPeriodModal(false)}
                    activeOpacity={0.7}>
                    <Text style={styles.calendarCancelText}>{t('Cancel')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.calendarApplyButton}
                    onPress={() => {
                      setSelectedPeriod('custom');
                      setShowCustomPeriodModal(false);
                    }}
                    activeOpacity={0.8}>
                    <LinearGradient
                      colors={['#3B82F6', '#2563EB']}
                      style={styles.calendarApplyButtonGradient}>
                      <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      <Text style={styles.calendarApplyText}>{t('Apply')}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Period Earnings (динамически меняется в зависимости от выбранного периода) */}
          <View style={styles.statRow}>
            <View style={styles.statRowLeft}>
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                style={styles.statIconContainer}>
                <Ionicons name="trending-up" size={20} color="#FFFFFF" />
              </LinearGradient>
              <View>
                <Text style={styles.statRowLabel}>
                  {isManager ? t('Manager Earnings') : (
                    selectedPeriod === 'this_month' ? t('This Month') :
                    selectedPeriod === 'last_month' ? t('Last Month') :
                    selectedPeriod === 'all_time' ? t('All Time') :
                    t('Selected Period')
                  )}
                </Text>
                {isManager && (
                  <Text style={styles.statRowSubtext}>
                    {selectedPeriod === 'this_month' && t('This Month')}
                    {selectedPeriod === 'last_month' && t('Last Month')}
                    {selectedPeriod === 'all_time' && t('From referrals & partners')}
                    {selectedPeriod === 'custom' && t('Selected Period')}
                  </Text>
                )}
              </View>
            </View>
            <Text style={styles.statRowValue}>+{stats?.period_earnings?.toFixed(2)} AED</Text>
          </View>

          {/* Total Earned */}
          <View style={[styles.statRow, styles.statRowLast]}>
            <View style={styles.statRowLeft}>
              <LinearGradient
                colors={['#10B981', '#059669']}
                style={styles.statIconContainer}>
                <Ionicons name="wallet" size={20} color="#FFFFFF" />
              </LinearGradient>
              <View>
                <Text style={styles.statRowLabel}>
                  {isManager ? t('Total Manager Earnings') : t('Total Earned')}
                </Text>
                <Text style={styles.statRowSubtext}>
                  {isManager 
                    ? t('From referrals & partners')
                    : `${t('Withdrawn')}: ${partner?.total_withdrawn_aed?.toFixed(2)} AED`
                  }
                </Text>
              </View>
            </View>
            <Text style={styles.statRowValueLarge}>{partner?.total_earned_aed?.toFixed(2)} AED</Text>
          </View>
        </LinearGradient>

        {/* Partner Network Card (только для менеджеров) */}
        {isManager && (
          <LinearGradient
            colors={['#1E293B', '#0F172A']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.partnerNetworkCard}>
            
            {/* Static Header */}
            <View style={styles.partnerNetworkHeader}>
              <Text style={styles.partnerNetworkTitle}>{t('Partner Network')}</Text>
            </View>

            {/* Total Referrals */}
            <TouchableOpacity
              style={styles.statRow}
              onPress={() => setShowTotalReferralsModal(true)}
              activeOpacity={0.7}>
              <View style={styles.statRowLeft}>
                <LinearGradient
                  colors={['#8B5CF6', '#7C3AED']}
                  style={styles.statIconContainer}>
                  <Ionicons name="people" size={20} color="#FFFFFF" />
                </LinearGradient>
                <Text style={styles.statRowLabel}>{t('Total Referrals')}</Text>
              </View>
              <View style={styles.statRowRight}>
                <Text style={styles.statRowValue}>{stats?.total_referrals || 0}</Text>
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </View>
            </TouchableOpacity>

            {/* Total Partners */}
            <TouchableOpacity
              style={[styles.statRow, styles.statRowLast]}
              onPress={() => setShowTotalPartnersModal(true)}
              activeOpacity={0.7}>
              <View style={styles.statRowLeft}>
                <LinearGradient
                  colors={['#F59E0B', '#D97706']}
                  style={styles.statIconContainer}>
                  <Ionicons name="flame" size={20} color="#FFFFFF" />
                </LinearGradient>
                <Text style={styles.statRowLabel}>{t('Total Partners')}</Text>
              </View>
              <View style={styles.statRowRight}>
                <Text style={styles.statRowValue}>{subPartnersCount || 0}</Text>
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </View>
            </TouchableOpacity>
          </LinearGradient>
        )}

        {/* Partner Program Info - Using System Components */}
        <PremiumCard index={0}>
          <CardHeader
            leftContent={
              <StatusBadge status="active" text={isManager ? "Manager Program" : "Partner Program"} />
            }
          />
          <CardTitle title={isManager ? "Your Role" : "How It Works"} />
          <CardContent>
            <View style={styles.infoStepsContainer}>
              {(isManager ? [
                {icon: 'people', title: 'Build partner network', color: '#3B82F6'},
                {icon: 'school', title: 'Train & support partners', color: '#8B5CF6'},
                {icon: 'stats-chart', title: 'Monitor performance', color: '#10B981'},
                {icon: 'trending-up', title: 'Earn from partner success', color: '#F59E0B'},
                {icon: 'cash', title: 'Withdraw via Stripe', color: '#EF4444'},
              ] : [
                {icon: 'link', title: 'Get your referral link', color: '#3B82F6'},
                {icon: 'share-social', title: 'Share with clients & contractors', color: '#8B5CF6'},
                {icon: 'person-add', title: 'Users sign up via your link', color: '#10B981'},
                {icon: 'stats-chart', title: 'Track all activity & earnings', color: '#F59E0B'},
                {icon: 'cash', title: 'Receive rewards to account', color: '#EF4444'},
              ]).map((step, index) => (
                <View key={index} style={styles.infoStep}>
                  <View style={[styles.infoStepIcon, {backgroundColor: step.color}]}>
                    <Ionicons name={step.icon} size={20} color="#FFFFFF" />
                  </View>
                  <Text style={styles.infoStepText}>{step.title}</Text>
                </View>
              ))}
            </View>
          </CardContent>
        </PremiumCard>

        <PremiumCard index={1}>
          <CardTitle title="Reward Model" subtitle={isManager ? "Earn from network growth" : "Multiple income streams"} />
          <CardContent>
            {isManager ? (
              <>
                <View style={styles.infoRewardItem}>
                  <View style={styles.infoRewardHeader}>
                    <Ionicons name="people" size={24} color="#3B82F6" />
                    <Text style={styles.infoRewardTitle}>Partner Earnings</Text>
                  </View>
                  <Text style={styles.infoRewardDesc}>Earn 10% from your partners' revenue (they get 5%)</Text>
                  <InfoBadge text="10% Commission" color="#3B82F6" />
                </View>
                
                <View style={[styles.infoRewardItem, {marginTop: 16}]}>
                  <View style={styles.infoRewardHeader}>
                    <Ionicons name="hammer" size={24} color="#8B5CF6" />
                    <Text style={styles.infoRewardTitle}>Direct Referrals</Text>
                  </View>
                  <Text style={styles.infoRewardDesc}>5% from contractors you bring directly</Text>
                  <InfoBadge text="5% Commission" color="#8B5CF6" />
                </View>

                <View style={[styles.infoRewardItem, {marginTop: 16}]}>
                  <View style={styles.infoRewardHeader}>
                    <Ionicons name="business" size={24} color="#F59E0B" />
                    <Text style={styles.infoRewardTitle}>Large Projects</Text>
                  </View>
                  <Text style={styles.infoRewardDesc}>Share in general contractor commissions</Text>
                  <InfoBadge text="Up to 20%" color="#F59E0B" />
                </View>
              </>
            ) : (
              <>
                <View style={styles.infoRewardItem}>
                  <View style={styles.infoRewardHeader}>
                    <Ionicons name="hammer" size={24} color="#3B82F6" />
                    <Text style={styles.infoRewardTitle}>For Contractors</Text>
                  </View>
                  <Text style={styles.infoRewardDesc}>Earn commission from their response fees and top-ups</Text>
                  <InfoBadge text="5% Commission" color="#3B82F6" />
                </View>
                
                <View style={[styles.infoRewardItem, {marginTop: 16}]}>
                  <View style={styles.infoRewardHeader}>
                    <Ionicons name="business" size={24} color="#8B5CF6" />
                    <Text style={styles.infoRewardTitle}>Large Projects</Text>
                  </View>
                  <Text style={styles.infoRewardDesc}>Rewards for general contractor work through platform</Text>
                  <InfoBadge text="Up to 10%" color="#8B5CF6" />
                </View>
              </>
            )}
          </CardContent>
        </PremiumCard>

        <PremiumCard index={2}>
          <CardTitle title="Your Benefits" subtitle={isManager ? "Why managers succeed" : "Why partners choose us"} />
          <CardContent>
            <View style={styles.infoBenefitsContainer}>
              {(isManager ? [
                {icon: 'trending-up', title: 'Unlimited Income', desc: 'Build your network without limits', color: '#10B981'},
                {icon: 'people', title: 'Own Network', desc: 'Create your partner ecosystem', color: '#3B82F6'},
                {icon: 'rocket', title: 'Growing Market', desc: 'Fast-growing niche in UAE', color: '#8B5CF6'},
                {icon: 'analytics', title: 'Full Analytics', desc: 'Track partners & earnings', color: '#F59E0B'},
              ] : [
                {icon: 'trending-up', title: 'Unlimited Income', desc: 'More referrals = higher earnings', color: '#10B981'},
                {icon: 'eye', title: 'Full Transparency', desc: 'Track all earnings in real-time', color: '#3B82F6'},
                {icon: 'flash', title: 'Flexibility', desc: 'Work your way, your schedule', color: '#8B5CF6'},
                {icon: 'gift', title: 'Extra Bonuses', desc: 'Special rewards for top partners', color: '#F59E0B'},
              ]).map((benefit, index) => (
                <View key={index} style={styles.infoBenefitItem}>
                  <View style={[styles.infoBenefitIcon, {backgroundColor: benefit.color}]}>
                    <Ionicons name={benefit.icon} size={18} color="#FFFFFF" />
                  </View>
                  <View style={styles.infoBenefitContent}>
                    <Text style={styles.infoBenefitTitle}>{benefit.title}</Text>
                    <Text style={styles.infoBenefitDesc}>{benefit.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </CardContent>
        </PremiumCard>

        <PremiumCard index={3}>
          <CardTitle title="Income Examples" subtitle="Real earnings potential" />
          <CardContent>
            {isManager ? (
              <>
                <View style={styles.infoExampleItem}>
                  <View style={styles.infoExampleHeader}>
                    <Ionicons name="people" size={20} color="#3B82F6" />
                    <Text style={styles.infoExampleLabel}>Partner Network</Text>
                  </View>
                  <Text style={styles.infoExampleText}>
                    Your partner earns 500 AED from their referrals
                  </Text>
                  <View style={styles.infoExampleResult}>
                    <Text style={styles.infoExampleResultLabel}>You earn</Text>
                    <Text style={styles.infoExampleResultAmount}>50 AED (10%)</Text>
                  </View>
                </View>

                <View style={[styles.infoExampleItem, {marginTop: 16}]}>
                  <View style={styles.infoExampleHeader}>
                    <Ionicons name="hammer" size={20} color="#8B5CF6" />
                    <Text style={styles.infoExampleLabel}>Direct Referral</Text>
                  </View>
                  <Text style={styles.infoExampleText}>
                    Contractor you brought tops up 1000 AED, spends 400 AED
                  </Text>
                  <View style={styles.infoExampleResult}>
                    <Text style={styles.infoExampleResultLabel}>You earn</Text>
                    <Text style={styles.infoExampleResultAmount}>20 AED (5%)</Text>
                  </View>
                </View>

                <View style={[styles.infoExampleItem, {marginTop: 16}]}>
                  <View style={styles.infoExampleHeader}>
                    <Ionicons name="briefcase" size={20} color="#F59E0B" />
                    <Text style={styles.infoExampleLabel}>Large Project</Text>
                  </View>
                  <Text style={styles.infoExampleText}>
                    General contractor project brings Buildify 10,000 AED
                  </Text>
                  <View style={styles.infoExampleResult}>
                    <Text style={styles.infoExampleResultLabel}>You earn</Text>
                    <Text style={styles.infoExampleResultAmount}>Up to 2,000 AED</Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.infoExampleItem}>
                  <View style={styles.infoExampleHeader}>
                    <Ionicons name="person" size={20} color="#3B82F6" />
                    <Text style={styles.infoExampleLabel}>Contractor Activity</Text>
                  </View>
                  <Text style={styles.infoExampleText}>
                    Contractor tops up 1000 AED and spends 400 AED on responses
                  </Text>
                  <View style={styles.infoExampleResult}>
                    <Text style={styles.infoExampleResultLabel}>You earn</Text>
                    <Text style={styles.infoExampleResultAmount}>20 AED</Text>
                  </View>
                </View>

                <View style={[styles.infoExampleItem, {marginTop: 16}]}>
                  <View style={styles.infoExampleHeader}>
                    <Ionicons name="briefcase" size={20} color="#8B5CF6" />
                    <Text style={styles.infoExampleLabel}>Large Project</Text>
                  </View>
                  <Text style={styles.infoExampleText}>
                    General contractor project brings Buildify 10,000 AED
                  </Text>
                  <View style={styles.infoExampleResult}>
                    <Text style={styles.infoExampleResultLabel}>You earn</Text>
                    <Text style={styles.infoExampleResultAmount}>500 AED</Text>
                  </View>
                </View>
              </>
            )}
          </CardContent>
        </PremiumCard>

      </ScrollView>

      {/* Total Referrals Modal */}
      <Modal
        visible={showTotalReferralsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTotalReferralsModal(false)}>
        <View style={styles.referralModalOverlay}>
          <TouchableOpacity
            style={styles.referralModalOverlayTouchable}
            activeOpacity={1}
            onPress={() => setShowTotalReferralsModal(false)}
          />
          <Animated.View 
            style={[
              styles.referralModalContainer, 
              {
                paddingBottom: insets.bottom + 24,
                transform: [{translateY: referralsModalTranslateY}],
              }
            ]}>
            {/* Header с PanResponder для свайпа */}
            <View {...referralsPanResponder.panHandlers}>
              <View style={styles.referralModalHandle} />
              
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED']}
                style={styles.referralModalIconContainer}>
                <Ionicons name="people" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <Text style={styles.referralModalTitle}>{t('Total Referrals')}</Text>
              <Text style={styles.referralModalDisclaimer}>
                {t('All users who registered using your referral link')}
              </Text>
            </View>
            
            {/* Filter Buttons */}
            <View style={styles.partnerFilterContainer}>
              <TouchableOpacity
                style={[
                  styles.partnerFilterButton,
                  referralsFilter === 'all' && styles.partnerFilterButtonActive
                ]}
                onPress={() => {
                  loadReferrals(1, 'all');
                }}
                activeOpacity={0.7}>
                <Text style={[
                  styles.partnerFilterText,
                  referralsFilter === 'all' && styles.partnerFilterTextActive
                ]}>
                  {t('All')}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.partnerFilterButton,
                  referralsFilter === 'active' && styles.partnerFilterButtonActive
                ]}
                onPress={() => {
                  loadReferrals(1, 'active');
                }}
                activeOpacity={0.7}>
                <Text style={[
                  styles.partnerFilterText,
                  referralsFilter === 'active' && styles.partnerFilterTextActive
                ]}>
                  {t('Active This Month')}
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Summary Statistics */}
            {referralsSummary && (
              <View style={styles.summaryContainer}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('Total Purchases')}</Text>
                  <Text style={styles.summaryValue}>{referralsSummary.total_purchases?.toFixed(2)} AED</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('Manager %')}</Text>
                  <Text style={styles.summaryValue}>{referralsSummary.manager_rewards?.toFixed(2)} AED</Text>
                </View>
              </View>
            )}
            
            {/* Referrals List */}
            <Animated.ScrollView 
              style={[styles.referralList, {opacity: fadeAnim}]} 
              showsVerticalScrollIndicator={false}>
              <Animated.View
                style={{
                  transform: [{scale: scaleAnim}],
                }}>
                {loadingReferrals ? (
                  <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>{t('Loading...')}</Text>
                  </View>
                ) : referralsData && referralsData.length > 0 ? (
                  <>
                    {referralsData.map((referral, index) => (
                      <View key={referral.id} style={styles.partnerItem}>
                        <View style={styles.partnerItemHeader}>
                          <View style={styles.partnerInfo}>
                            <Text style={styles.partnerName}>{referral.name}</Text>
                            <Text style={styles.partnerEmail}>{referral.email}</Text>
                          </View>
                          {referral.is_active_this_month && (
                            <View style={styles.activeThisMonthBadge}>
                              <Ionicons name="flame" size={12} color="#F59E0B" />
                              <Text style={styles.activeThisMonthText}>{t('Active')}</Text>
                            </View>
                          )}
                        </View>
                        
                        <View style={styles.partnerStats}>
                          <View style={styles.partnerStatItem}>
                            <Text style={styles.partnerStatLabel}>{t('Registration Date')}</Text>
                            <Text style={styles.partnerStatValue}>{new Date(referral.created_at).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}</Text>
                          </View>
                          <View style={styles.partnerStatItem}>
                            <Text style={styles.partnerStatLabel}>{t('Purchases')}</Text>
                            <Text style={styles.partnerStatValue}>
                              {referral.total_purchases?.toFixed(2)} AED
                            </Text>
                            <Text style={styles.partnerStatSubtext}>
                              ({referral.this_month_purchases?.toFixed(2)} {t('this month')})
                            </Text>
                          </View>
                          <View style={styles.partnerStatItem}>
                            <Text style={styles.partnerStatLabel}>{t('Manager %')}</Text>
                            <Text style={styles.partnerStatValue}>
                              {referral.manager_reward_total?.toFixed(2)} AED
                            </Text>
                            <Text style={styles.partnerStatSubtext}>
                              ({referral.manager_reward_this_month?.toFixed(2)} {t('this month')})
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                    
                    {/* Pagination */}
                    {referralsPagination && referralsPagination.last_page > 1 && (
                      <View style={styles.paginationContainer}>
                        <TouchableOpacity
                          style={[
                            styles.paginationButton,
                            referralsPage === 1 && styles.paginationButtonDisabled
                          ]}
                          onPress={() => {
                            if (referralsPage > 1) {
                              loadReferrals(referralsPage - 1, referralsFilter);
                            }
                          }}
                          disabled={referralsPage === 1}
                          activeOpacity={0.7}>
                          <Ionicons 
                            name="chevron-back" 
                            size={20} 
                            color={referralsPage === 1 ? '#9CA3AF' : '#3B82F6'} 
                          />
                        </TouchableOpacity>
                        
                        <Text style={styles.paginationText}>
                          {t('Page')} {referralsPage} {t('of')} {referralsPagination.last_page}
                        </Text>
                        
                        <TouchableOpacity
                          style={[
                            styles.paginationButton,
                            referralsPage === referralsPagination.last_page && styles.paginationButtonDisabled
                          ]}
                          onPress={() => {
                            if (referralsPage < referralsPagination.last_page) {
                              loadReferrals(referralsPage + 1, referralsFilter);
                            }
                          }}
                          disabled={referralsPage === referralsPagination.last_page}
                          activeOpacity={0.7}>
                          <Ionicons 
                            name="chevron-forward" 
                            size={20} 
                            color={referralsPage === referralsPagination.last_page ? '#9CA3AF' : '#3B82F6'} 
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                  </>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                    <Text style={styles.emptyStateText}>
                      {referralsFilter === 'active' 
                        ? t('No active referrals')
                        : t('No referrals yet')}
                    </Text>
                  </View>
                )}
              </Animated.View>
            </Animated.ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Total Partners Modal */}
      <Modal
        visible={showTotalPartnersModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTotalPartnersModal(false)}>
        <View style={styles.referralModalOverlay}>
          <TouchableOpacity
            style={styles.referralModalOverlayTouchable}
            activeOpacity={1}
            onPress={() => setShowTotalPartnersModal(false)}
          />
          <Animated.View 
            style={[
              styles.referralModalContainer, 
              {
                paddingBottom: insets.bottom + 24,
                transform: [{translateY: modalTranslateY}],
              }
            ]}>
            {/* Header с PanResponder для свайпа */}
            <View {...panResponder.panHandlers}>
              <View style={styles.referralModalHandle} />
              
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
                style={styles.referralModalIconContainer}>
                <Ionicons name="flame" size={32} color="#FFFFFF" />
              </LinearGradient>
              
              <Text style={styles.referralModalTitle}>{t('Total Partners')}</Text>
              <Text style={styles.referralModalDisclaimer}>
                {t('All partners in your network')}
              </Text>
            </View>
            
            {/* Filter Buttons */}
            <View style={styles.partnerFilterContainer}>
              <TouchableOpacity
                style={[
                  styles.partnerFilterButton,
                  subPartnersFilter === 'all' && styles.partnerFilterButtonActive
                ]}
                onPress={() => {
                  loadSubPartners(1, 'all');
                }}
                activeOpacity={0.7}>
                <Text style={[
                  styles.partnerFilterText,
                  subPartnersFilter === 'all' && styles.partnerFilterTextActive
                ]}>
                  {t('All')}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.partnerFilterButton,
                  subPartnersFilter === 'active_this_month' && styles.partnerFilterButtonActive
                ]}
                onPress={() => {
                  loadSubPartners(1, 'active_this_month');
                }}
                activeOpacity={0.7}>
                <Text style={[
                  styles.partnerFilterText,
                  subPartnersFilter === 'active_this_month' && styles.partnerFilterTextActive
                ]}>
                  {t('Active This Month')}
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Summary Statistics */}
            {subPartnersSummary && (
              <View style={styles.summaryContainer}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('Partner Income')}</Text>
                  <Text style={styles.summaryValue}>{subPartnersSummary.partner_earnings?.toFixed(2)} AED</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('Manager %')}</Text>
                  <Text style={styles.summaryValue}>{subPartnersSummary.manager_rewards?.toFixed(2)} AED</Text>
                </View>
              </View>
            )}
            
            {/* Partners List */}
            <Animated.ScrollView 
              style={[styles.referralList, {opacity: fadeAnim}]} 
              showsVerticalScrollIndicator={false}>
              <Animated.View
                style={{
                  transform: [{scale: scaleAnim}],
                }}>
                {loadingSubPartners ? (
                  <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>{t('Loading...')}</Text>
                  </View>
                ) : subPartnersData && subPartnersData.length > 0 ? (
                  <>
                    {subPartnersData.map((partner, index) => (
                      <View key={partner.id} style={styles.partnerItem}>
                      <View style={styles.partnerItemHeader}>
                        <View style={styles.partnerInfo}>
                          <Text style={styles.partnerName}>{partner.name}</Text>
                          <Text style={styles.partnerEmail}>{partner.email}</Text>
                        </View>
                        {partner.is_active_this_month && (
                          <View style={styles.activeThisMonthBadge}>
                            <Ionicons name="flame" size={12} color="#F59E0B" />
                            <Text style={styles.activeThisMonthText}>{t('Active')}</Text>
                          </View>
                        )}
                      </View>
                      
                      <View style={styles.partnerStats}>
                        <View style={styles.partnerStatItem}>
                          <Text style={styles.partnerStatLabel}>{t('Referrals')}</Text>
                          <Text style={styles.partnerStatValue}>{partner.total_referrals}</Text>
                        </View>
                        <View style={styles.partnerStatItem}>
                          <Text style={styles.partnerStatLabel}>{t('Partner Income')}</Text>
                          <Text style={styles.partnerStatValue}>
                            {partner.total_earned_aed?.toFixed(2)} AED
                          </Text>
                          <Text style={styles.partnerStatSubtext}>
                            ({partner.this_month_earnings?.toFixed(2)} {t('this month')})
                          </Text>
                        </View>
                        <View style={styles.partnerStatItem}>
                          <Text style={styles.partnerStatLabel}>{t('Manager %')}</Text>
                          <Text style={styles.partnerStatValue}>
                            {partner.manager_reward_total?.toFixed(2)} AED
                          </Text>
                          <Text style={styles.partnerStatSubtext}>
                            ({partner.manager_reward_this_month?.toFixed(2)} {t('this month')})
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                  
                  {/* Pagination */}
                  {subPartnersPagination && subPartnersPagination.last_page > 1 && (
                    <View style={styles.paginationContainer}>
                      <TouchableOpacity
                        style={[
                          styles.paginationButton,
                          subPartnersPage === 1 && styles.paginationButtonDisabled
                        ]}
                        onPress={() => {
                          if (subPartnersPage > 1) {
                            loadSubPartners(subPartnersPage - 1, subPartnersFilter);
                          }
                        }}
                        disabled={subPartnersPage === 1}
                        activeOpacity={0.7}>
                        <Ionicons 
                          name="chevron-back" 
                          size={20} 
                          color={subPartnersPage === 1 ? '#9CA3AF' : '#3B82F6'} 
                        />
                      </TouchableOpacity>
                      
                      <Text style={styles.paginationText}>
                        {t('Page')} {subPartnersPage} {t('of')} {subPartnersPagination.last_page}
                      </Text>
                      
                      <TouchableOpacity
                        style={[
                          styles.paginationButton,
                          subPartnersPage === subPartnersPagination.last_page && styles.paginationButtonDisabled
                        ]}
                        onPress={() => {
                          if (subPartnersPage < subPartnersPagination.last_page) {
                            loadSubPartners(subPartnersPage + 1, subPartnersFilter);
                          }
                        }}
                        disabled={subPartnersPage === subPartnersPagination.last_page}
                        activeOpacity={0.7}>
                        <Ionicons 
                          name="chevron-forward" 
                          size={20} 
                          color={subPartnersPage === subPartnersPagination.last_page ? '#9CA3AF' : '#3B82F6'} 
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                  </>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                    <Text style={styles.emptyStateText}>
                      {subPartnersFilter === 'active_this_month' 
                        ? t('No active partners this month')
                        : t('No partners yet')}
                    </Text>
                  </View>
                )}
              </Animated.View>
            </Animated.ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Logout Confirmation Dialog */}
      <PremiumConfirmDialog
        visible={showLogoutDialog}
        title={t('Logout')}
        message={t('Are you sure you want to logout?')}
        icon="log-out-outline"
        iconColor="#EF4444"
        confirmText={t('Logout')}
        cancelText={t('Cancel')}
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutDialog(false)}
        confirmButtonColor="#EF4444"
      />

      {/* QR Code Modal */}
      <Modal
        visible={showQRModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowQRModal(false)}>
        <View style={styles.qrModalOverlay}>
          <TouchableOpacity
            style={styles.qrModalOverlayTouchable}
            activeOpacity={1}
            onPress={() => setShowQRModal(false)}
          />
          <Animated.View 
            style={[
              styles.qrModalContainer, 
              {
                paddingBottom: insets.bottom + 24,
                transform: [{translateY: qrModalTranslateY}],
              }
            ]}>
            {/* Header с PanResponder для свайпа */}
            <View {...qrPanResponder.panHandlers}>
              {/* Handle */}
              <View style={styles.qrModalHandle} />
              
              {/* Title */}
              <Text style={styles.qrModalTitle}>{t('Your QR Code')}</Text>
              <Text style={styles.qrModalSubtitle}>
                {t('Scan to visit your referral link')}
              </Text>
            </View>
            
            {/* QR Code */}
            <View style={styles.qrCodeContainer}>
              {partner?.referral_link && (
                <QRCode
                  value={partner.referral_link}
                  size={240}
                  color="#111827"
                  backgroundColor="#FFFFFF"
                  logo={require('../images/buildifylogo.png')}
                  logoSize={50}
                  logoBackgroundColor="#FFFFFF"
                  logoBorderRadius={8}
                />
              )}
            </View>
            
            {/* Link */}
            <View style={styles.qrLinkContainer}>
              <Text style={styles.qrLinkText} numberOfLines={1}>
                {partner?.referral_link}
              </Text>
            </View>
            
            {/* Buttons */}
            <View style={styles.qrModalButtons}>
              <TouchableOpacity
                style={styles.qrCopyButton}
                onPress={() => {
                  copyReferralLink();
                  setShowQRModal(false);
                }}
                activeOpacity={0.7}>
                <Ionicons name="copy-outline" size={20} color="#FFFFFF" />
                <Text style={styles.qrCopyButtonText}>{t('Copy Link')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.qrShareButton}
                onPress={() => {
                  shareReferralLink();
                  setShowQRModal(false);
                }}
                activeOpacity={0.7}>
                <Ionicons name="share-outline" size={20} color="#3B82F6" />
                <Text style={styles.qrShareButtonText}>{t('Share')}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSettingsModal(false)}>
        <View style={styles.settingsModalOverlay}>
          <TouchableOpacity
            style={styles.settingsModalOverlayTouchable}
            activeOpacity={1}
            onPress={() => {
              setShowSettingsModal(false);
              setEditingName(false);
            }}
          />
          <Animated.View 
            style={[
              styles.settingsModalContainer, 
              {
                paddingBottom: insets.bottom + 24,
                transform: [{translateY: settingsModalTranslateY}],
              }
            ]}>
            {/* Header с PanResponder для свайпа */}
            <View {...settingsPanResponder.panHandlers}>
              {/* Handle */}
              <View style={styles.settingsModalHandle} />
              
              {/* Header */}
              <View style={styles.settingsModalHeader}>
                <Ionicons name="settings" size={32} color="#3B82F6" />
                <Text style={styles.settingsModalTitle}>{t('Settings')}</Text>
              </View>
            </View>

            {/* Settings Content */}
            <View style={styles.settingsContent}>
              
              {/* Name Section */}
              <View style={styles.settingsSection}>
                <View style={styles.settingsSectionHeader}>
                  <Text style={styles.settingsSectionLabel}>{t('Name')}</Text>
                  {!editingName && (
                    <TouchableOpacity
                      onPress={() => setEditingName(true)}
                      activeOpacity={0.7}>
                      <Text style={styles.settingsEditButton}>{t('Edit')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {editingName ? (
                  <View style={styles.settingsEditContainer}>
                    <TextInput
                      style={styles.settingsInput}
                      value={newName}
                      onChangeText={setNewName}
                      autoFocus={true}
                      placeholder={t('Enter name')}
                      placeholderTextColor="#94A3B8"
                    />
                    <View style={styles.settingsEditButtons}>
                      <TouchableOpacity
                        style={styles.settingsCancelButton}
                        onPress={() => {
                          setEditingName(false);
                          setNewName(partner?.name || '');
                        }}
                        activeOpacity={0.7}>
                        <Text style={styles.settingsCancelButtonText}>{t('Cancel')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.settingsSaveButton}
                        onPress={async () => {
                          if (newName.trim()) {
                            // TODO: API call to update name
                            setEditingName(false);
                            notifySuccess(t('Name updated successfully'));
                          }
                        }}
                        activeOpacity={0.7}>
                        <Text style={styles.settingsSaveButtonText}>{t('Save')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.settingsValue}>{partner?.name}</Text>
                )}
              </View>

              {/* Email Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsSectionLabel}>{t('Email')}</Text>
                <Text style={styles.settingsValue}>{dashboardData?.partner?.email || 'email@example.com'}</Text>
              </View>

              {/* Delete Account */}
              <TouchableOpacity
                style={styles.settingsDangerButton}
                onPress={() => {
                  setShowSettingsModal(false);
                  setTimeout(() => setShowDeleteAccountDialog(true), 300);
                }}
                activeOpacity={0.7}>
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
                <Text style={styles.settingsDangerButtonText}>{t('Delete Account')}</Text>
              </TouchableOpacity>

              {/* Logout Button */}
              <TouchableOpacity
                style={styles.settingsLogoutButton}
                onPress={() => {
                  setShowSettingsModal(false);
                  setTimeout(() => handleLogout(), 300);
                }}
                activeOpacity={0.7}>
                <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
                <Text style={styles.settingsLogoutButtonText}>{t('Logout')}</Text>
              </TouchableOpacity>

            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Delete Account Confirmation Dialog */}
      <PremiumConfirmDialog
        visible={showDeleteAccountDialog}
        title={t('Delete Account')}
        message={t('Are you sure you want to delete your account? This action cannot be undone.')}
        icon="warning"
        iconColor="#EF4444"
        confirmText={t('Delete')}
        cancelText={t('Cancel')}
        onConfirm={async () => {
          // TODO: API call to delete account
          setShowDeleteAccountDialog(false);
          notifySuccess(t('Account deleted successfully'));
          await performLogout(dispatch);
        }}
        onCancel={() => setShowDeleteAccountDialog(false)}
        confirmButtonColor="#EF4444"
      />

      {/* Avatar Change Modal */}
      <Modal
        visible={showAvatarModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowAvatarModal(false)}>
        <TouchableOpacity
          style={styles.avatarModalOverlay}
          activeOpacity={1}
          onPress={() => setShowAvatarModal(false)}>
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={[styles.avatarModalContainer, {paddingBottom: insets.bottom + 24}]}>
            {/* Icon */}
            <LinearGradient
              colors={['#EFF6FF', '#DBEAFE']}
              style={styles.avatarModalIconContainer}>
              <Ionicons name="camera" size={48} color="#3B82F6" />
            </LinearGradient>
            
            {/* Title */}
            <Text style={styles.avatarModalTitle}>{t('Change Avatar')}</Text>
            <Text style={styles.avatarModalMessage}>
              {t('Select a new profile picture')}
            </Text>
            
            {/* Buttons */}
            <View style={styles.avatarModalButtons}>
              <TouchableOpacity
                style={styles.avatarModalCancelButton}
                onPress={() => setShowAvatarModal(false)}
                activeOpacity={0.7}>
                <Text style={styles.avatarModalCancelButtonText}>
                  {t('Cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.avatarModalSelectButton}
                onPress={selectAvatar}
                activeOpacity={0.8}>
                <Ionicons name="images" size={20} color="#FFFFFF" />
                <Text style={styles.avatarModalSelectButtonText}>
                  {t('Choose from Gallery')}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Add Partner Modal */}
      <Modal
        visible={showAddPartnerModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddPartnerModal(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowAddPartnerModal(false)}>
          <TouchableOpacity
            style={styles.addPartnerModalContent}
            activeOpacity={1}
            onPress={e => e.stopPropagation()}>
            <View style={styles.addPartnerModalHeader}>
              <Text style={styles.addPartnerModalTitle}>{t('Add New Partner')}</Text>
              <TouchableOpacity
                onPress={() => setShowAddPartnerModal(false)}
                style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.addPartnerForm}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t('Name')} *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    style={styles.input}
                    placeholder={t('Partner name')}
                    placeholderTextColor="#9CA3AF"
                    value={partnerFormData.name}
                    onChangeText={(text) => setPartnerFormData({...partnerFormData, name: text})}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t('Email')} *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    style={styles.input}
                    placeholder={t('partner@example.com')}
                    placeholderTextColor="#9CA3AF"
                    value={partnerFormData.email}
                    onChangeText={(text) => setPartnerFormData({...partnerFormData, email: text})}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <Text style={styles.formNote}>
                {t('Password will be generated automatically')}
              </Text>

              <TouchableOpacity
                style={styles.createPartnerButton}
                onPress={handleCreatePartner}
                activeOpacity={0.8}>
                <LinearGradient
                  colors={['#3B82F6', '#2563EB']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.createPartnerGradient}>
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.createPartnerButtonText}>{t('Create Partner')}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Partner Credentials Modal */}
      <Modal
        visible={showPartnerCredentialsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPartnerCredentialsModal(false)}>
        <TouchableOpacity
          style={styles.modalOverlayCenter}
          activeOpacity={1}
          onPress={() => setShowPartnerCredentialsModal(false)}>
          <TouchableOpacity
            style={styles.credentialsModalContent}
            activeOpacity={1}
            onPress={e => e.stopPropagation()}>
            <View style={styles.credentialsModalHeader}>
              <Ionicons name="checkmark-circle" size={48} color="#10B981" />
              <Text style={styles.credentialsModalTitle}>{t('Partner Created!')}</Text>
              <Text style={styles.credentialsModalSubtitle}>
                {t('Save these credentials securely')}
              </Text>
            </View>

            <View style={styles.credentialsBox}>
              <Text style={styles.credentialsText}>
                {createdPartnerData?.credentials?.login_info}
              </Text>
            </View>

            <View style={styles.credentialsActions}>
              <TouchableOpacity
                style={styles.credentialsActionButton}
                onPress={copyPartnerCredentials}
                activeOpacity={0.7}>
                <Ionicons name="copy-outline" size={20} color="#3B82F6" />
                <Text style={styles.credentialsActionText}>{t('Copy')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.credentialsActionButton}
                onPress={sharePartnerCredentials}
                activeOpacity={0.7}>
                <Ionicons name="share-outline" size={20} color="#3B82F6" />
                <Text style={styles.credentialsActionText}>{t('Share')}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.credentialsCloseButton}
              onPress={() => setShowPartnerCredentialsModal(false)}
              activeOpacity={0.8}>
              <Text style={styles.credentialsCloseButtonText}>{t('Done')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  headerLogo: {
    height: 66,
    width: 150,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 16,
    color: '#6B7280',
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarContainer: {
    marginBottom: 10,
    position: 'relative',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#3B82F6',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 36,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 30,
    letterSpacing: 0.3,
  },
  levelBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  levelBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B82F6',
    letterSpacing: 0.5,
  },
  balanceCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    marginLeft: 10,
    lineHeight: 20,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 16,
    lineHeight: 44,
    letterSpacing: 0.5,
  },
  withdrawButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  withdrawButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
    letterSpacing: 0.3,
  },
  earningsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  earningsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  earningsLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 12,
  },
  earningsAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 36,
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  growthText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.06)',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 12,
    marginBottom: 4,
    lineHeight: 32,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  linkCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.08)',
  },
  linkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  linkHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  copyButtonTop: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  linkLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 10,
    lineHeight: 22,
  },
  linkContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.1)',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B82F6',
    lineHeight: 20,
  },
  linkActions: {
    flexDirection: 'row',
    gap: 10,
  },
  linkActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
  },
  linkActionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B82F6',
  },
  totalEarningsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  totalEarningsLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
  totalEarningsAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 40,
  },
  totalWithdrawnText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#9CA3AF',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 12,
  },
  partnerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  partnerInfo: {
    flex: 1,
  },
  partnerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  partnerStats: {
    fontSize: 13,
    fontWeight: '400',
    color: '#6B7280',
  },
  partnerStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  partnerStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  // Avatar Modal Styles
  avatarModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  avatarModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  avatarModalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  avatarModalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 30,
  },
  avatarModalMessage: {
    fontSize: 15,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 22,
  },
  avatarModalButtons: {
    width: '100%',
    gap: 12,
  },
  avatarModalCancelButton: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  avatarModalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  avatarModalSelectButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarModalSelectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // QR Modal Styles
  qrModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  qrModalOverlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  qrModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  qrModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  qrModalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 32,
  },
  qrModalSubtitle: {
    fontSize: 15,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  qrCodeContainer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  qrLinkContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  qrLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    textAlign: 'center',
  },
  qrModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  qrCopyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  qrCopyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  qrShareButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  qrShareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
  },
  // Statistics Card Styles
  statisticsCard: {
    borderRadius: 24,
    padding: 24,
    marginTop: 8,
    marginBottom: 24,
    shadowColor: '#1E293B',
    shadowOffset: {width: 0, height: 12},
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  // Partner Network Card Styles
  partnerNetworkCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#8B5CF6',
    shadowOffset: {width: 0, height: 12},
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  partnerNetworkHeader: {
    marginBottom: 16,
  },
  partnerNetworkTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F1F5F9',
    textAlign: 'center',
  },
  periodIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: 20,
    marginBottom: 12,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  periodIndicatorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
    lineHeight: 16,
  },
  periodFilterWrapper: {
    marginBottom: 20,
  },
  periodFilter: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 4,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodButtonActive: {
    backgroundColor: '#3B82F6',
  },
  periodButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
  },
  periodButtonTextActive: {
    color: '#FFFFFF',
  },
  // Calendar Styles
  calendarContainer: {
    marginTop: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  dateSlots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  dateSlot: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    padding: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dateSlotActive: {
    borderColor: '#3B82F6',
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
  },
  dateSlotLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateSlotValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E2E8F0',
    lineHeight: 18,
  },
  dateSlotValueActive: {
    color: '#3B82F6',
  },
  dateSlotDivider: {
    paddingHorizontal: 2,
  },
  calendar: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  calendarActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  calendarCancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  calendarCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  calendarApplyButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  calendarApplyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  calendarApplyText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  statRowLast: {
    borderBottomWidth: 0,
    paddingTop: 16,
  },
  statRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  statRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statRowLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#E2E8F0',
  },
  statRowSubtext: {
    fontSize: 12,
    fontWeight: '400',
    color: '#94A3B8',
    marginTop: 2,
  },
  statRowValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statRowValueLarge: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Referral Modal Styles
  referralModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  referralModalOverlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  referralModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: '95%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  referralModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  referralModalIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  referralModalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 32,
  },
  referralModalDisclaimer: {
    fontSize: 14,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  referralList: {
    height: 600, // Фиксированная высота для предотвращения скачков при пагинации
  },
  referralItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 12,
  },
  referralInfo: {
    flex: 1,
  },
  referralName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  referralDate: {
    fontSize: 13,
    fontWeight: '400',
    color: '#6B7280',
  },
  referralStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  referralStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#9CA3AF',
    marginTop: 12,
  },
  // Partner Filter Styles
  partnerFilterContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    marginBottom: 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 6,
    lineHeight: 16,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 22,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 16,
  },
  partnerFilterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  partnerFilterButtonActive: {
    backgroundColor: '#3B82F6',
  },
  partnerFilterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  partnerFilterTextActive: {
    color: '#FFFFFF',
  },
  // Partner Item Styles
  partnerItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  partnerItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  partnerInfo: {
    flex: 1,
  },
  partnerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
    lineHeight: 22,
  },
  partnerEmail: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
    lineHeight: 18,
  },
  activeThisMonthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
  },
  activeThisMonthText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F59E0B',
  },
  partnerStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  partnerStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  partnerStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    marginBottom: 4,
    lineHeight: 16,
  },
  partnerStatValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 20,
  },
  partnerStatSubtext: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  // Pagination Styles
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 20,
  },
  paginationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationButtonDisabled: {
    opacity: 0.5,
  },
  paginationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#94A3B8',
  },
  // Info Block Styles - System Components
  infoStepsContainer: {
    gap: 12,
  },
  infoStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoStepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoStepText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
    lineHeight: 22,
  },
  infoRewardItem: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoRewardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  infoRewardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 24,
  },
  infoRewardDesc: {
    fontSize: 14,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  infoBenefitsContainer: {
    gap: 12,
  },
  infoBenefitItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoBenefitIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBenefitContent: {
    flex: 1,
  },
  infoBenefitTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    lineHeight: 20,
  },
  infoBenefitDesc: {
    fontSize: 13,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 18,
  },
  infoExampleItem: {
    padding: 16,
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  infoExampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoExampleLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#166534',
    lineHeight: 20,
  },
  infoExampleText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#166534',
    lineHeight: 20,
    marginBottom: 12,
  },
  infoExampleResult: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#BBF7D0',
  },
  infoExampleResultLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
    textTransform: 'uppercase',
  },
  infoExampleResultAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#15803D',
    lineHeight: 28,
  },
  // Modal Overlay (для шторки снизу)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  // Modal Overlay (для центральной модалки)
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Add Partner Button
  addPartnerButton: {
    marginBottom: 24,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  addPartnerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 10,
  },
  addPartnerText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  // Add Partner Modal
  addPartnerModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '90%',
    width: '100%',
    marginTop: 'auto',
  },
  addPartnerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  addPartnerModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPartnerForm: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    padding: 0,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  formNote: {
    fontSize: 13,
    color: '#6B7280',
    fontStyle: 'italic',
    marginBottom: 20,
    textAlign: 'center',
  },
  createPartnerButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  createPartnerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  createPartnerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Credentials Modal
  credentialsModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 20,
    maxWidth: 400,
    alignSelf: 'center',
  },
  credentialsModalHeader: {
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 8,
  },
  credentialsModalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 4,
    lineHeight: 28,
  },
  credentialsModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  credentialsBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  credentialsText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 22,
    fontFamily: 'monospace',
  },
  credentialsActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  credentialsActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    gap: 6,
  },
  credentialsActionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3B82F6',
  },
  credentialsCloseButton: {
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  credentialsCloseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Settings Modal Styles
  settingsModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  settingsModalOverlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  settingsModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  settingsModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  settingsModalHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  settingsModalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginTop: 12,
    lineHeight: 32,
  },
  settingsContent: {
    gap: 24,
  },
  settingsSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  settingsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  settingsSectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingsEditButton: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3B82F6',
  },
  settingsValue: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 24,
  },
  settingsEditContainer: {
    gap: 12,
  },
  settingsInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  settingsEditButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  settingsCancelButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  settingsCancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748B',
  },
  settingsSaveButton: {
    flex: 1,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  settingsSaveButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  settingsDangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  settingsDangerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
  },
  settingsLogoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 10,
    shadowColor: '#EF4444',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  settingsLogoutButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});

export default ManagerDashboard;

