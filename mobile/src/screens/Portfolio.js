import React from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Alert,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Text from '../components/Text';
import PortfolioItem from '../components/PortfolioItem';
import ContactsBlock from '../components/ContactsBlock';
import HeaderBack from '../headers/HeaderBack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {useSelector} from 'react-redux';
import usePortfolio from '../hooks/usePortfolio';
import styles from '../styles';
import {LoadingComponent} from './Loading';
// Новые компоненты портфолио
import {
  PortfolioCard,
  PortfolioEmptyState,
  PortfolioProgressIndicator,
} from '../components/portfolio';
import PremiumConfirmDialog from '../components/premium/PremiumConfirmDialog';

export default function Portfolio({navigation, route}) {
  const {t} = useTranslation();
  const {executorId} = route?.params || {};
  const logged = useSelector(state => state.auth.logged);
  const userData = useSelector(state => state.auth.userData);

  // Определяем, это собственное портфолио или чужое
  const isOwnPortfolio =
    !executorId ||
    (executorId &&
      userData?.id &&
      executorId.toString() === userData.id.toString());

  console.log('Portfolio: isOwnPortfolio calculation', {
    executorId,
    userDataId: userData?.id,
    executorIdStr: executorId?.toString(),
    userDataIdStr: userData?.id?.toString(),
    isOwnPortfolio,
  });

  const {
    loading,
    profile,
    myPortfolios,
    error,
    fetchExecutorProfile,
    fetchMyPortfolio,
    deletePortfolio,
  } = usePortfolio(executorId);

  const [refreshing, setRefreshing] = React.useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = React.useState(false);
  const [portfolioToDelete, setPortfolioToDelete] = React.useState(null);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      if (isOwnPortfolio) {
        await fetchMyPortfolio();
      } else if (executorId) {
        await fetchExecutorProfile(executorId);
      }
    } finally {
      setRefreshing(false);
    }
  }, [executorId, isOwnPortfolio, fetchExecutorProfile, fetchMyPortfolio]);

  const handlePortfolioPress = portfolio => {
    navigation.navigate('PortfolioDetails', {portfolio});
  };

  const handleAddPortfolio = () => {
    navigation.navigate('CreatePortfolio', {executorId});
  };

  const handleEditPortfolio = portfolio => {
    navigation.navigate('CreatePortfolio', {portfolio, executorId, isEdit: true});
  };

  const handleDeletePortfolio = portfolio => {
    setPortfolioToDelete(portfolio);
    setDeleteDialogVisible(true);
  };

  const confirmDelete = async () => {
    if (!portfolioToDelete) return;

    try {
      await deletePortfolio(portfolioToDelete.id);
      await fetchMyPortfolio(); // Refresh list
      setDeleteDialogVisible(false);
      setPortfolioToDelete(null);
    } catch (error) {
      Alert.alert(t('Error'), t('Failed to delete project'));
      setDeleteDialogVisible(false);
      setPortfolioToDelete(null);
    }
  };

  const cancelDelete = () => {
    setDeleteDialogVisible(false);
    setPortfolioToDelete(null);
  };

  const goBack = () => {
    navigation.goBack();
  };

  // Обновляем данные портфолио при фокусе на экран
  useFocusEffect(
    React.useCallback(() => {
      console.log('Portfolio: useFocusEffect triggered', {
        isOwnPortfolio,
        executorId,
        logged,
      });

      // Для собственного портфолио проверяем авторизацию
      if (isOwnPortfolio) {
        if (!logged) {
          console.log(
            'Portfolio: User not logged in, skipping my portfolio load',
          );
          return;
        }
        console.log('Portfolio: Loading my portfolio');
        fetchMyPortfolio();
        return;
      }

      // Для просмотра чужого портфолио авторизация не нужна
      if (executorId) {
        console.log('Portfolio: Loading executor profile', executorId);
        fetchExecutorProfile(executorId);
      }
    }, [
      logged,
      executorId,
      isOwnPortfolio,
      fetchExecutorProfile,
      fetchMyPortfolio,
    ]),
  );

  // Показываем загрузку если данные еще не загружены
  if (loading || (executorId && !profile && !error)) {
    return <LoadingComponent text={t('Loading...')} />;
  }

  // Показываем ошибку если профиль не найден
  if (executorId && !profile && error) {
    return (
      <View style={portfolioStyles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color={styles.colors.red} />
        <Text style={portfolioStyles.errorText}>{t('Profile not found')}</Text>
        <TouchableOpacity style={portfolioStyles.backButton} onPress={goBack}>
          <Text style={portfolioStyles.backButtonText}>{t('Back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={portfolioStyles.container}>
      {/* HEADER */}
      <HeaderBack title={t('Portfolio')} action={goBack} center={true} />

      <ScrollView
        style={portfolioStyles.scrollView}
        contentContainerStyle={portfolioStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {/* CONTACTS только для экрана исполнителя */}
        {executorId && <ContactsBlock profile={profile} />}

        {/* Progress Indicator (только для собственного портфолио) */}
        {isOwnPortfolio && (
          <PortfolioProgressIndicator
            portfolios={myPortfolios || []}
          />
        )}

        {/* PORTFOLIO SECTION */}
        {(() => {
          const portfolios = isOwnPortfolio
            ? myPortfolios
            : profile?.portfolios;
          
          console.log('Portfolio: Rendering portfolios', {
            executorId,
            isOwnPortfolio,
            portfolios: portfolios?.length || 0,
          });

          // Пустое состояние
          if (!portfolios || portfolios.length === 0) {
            // Только для собственного портфолио показываем EmptyState
            if (isOwnPortfolio) {
              return (
                <PortfolioEmptyState
                  onCreatePress={handleAddPortfolio}
                />
              );
            }
            // Для чужого портфолио - простое сообщение
            return (
              <View style={portfolioStyles.emptyPortfolio}>
                <Ionicons
                  name="images-outline"
                  size={64}
                  color={styles.colors.actionGray}
                />
                <Text style={portfolioStyles.emptyPortfolioText}>
                  {t('This executor has no portfolio yet')}
                </Text>
              </View>
            );
          }

          // Список проектов
          return (
            <View style={portfolioStyles.portfolioSection}>
              <View style={portfolioStyles.portfolioList}>
                {portfolios.map(portfolio => (
                  <PortfolioCard
                    key={portfolio.id}
                    id={portfolio.id}
                    name={portfolio.name}
                    description={portfolio.description}
                    photos={portfolio.files || portfolio.photos || []}
                    createdAt={portfolio.created_at}
                    onPress={() => handlePortfolioPress(portfolio)}
                    onEdit={() => handleEditPortfolio(portfolio)}
                    onDelete={() => handleDeletePortfolio(portfolio)}
                  />
                ))}
              </View>
            </View>
          );
        })()}

        {/* Кнопка добавить (только для собственного портфолио если есть проекты) */}
        {isOwnPortfolio && myPortfolios && myPortfolios.length > 0 && (
          <View style={portfolioStyles.bottomCreateWrap}>
            <TouchableOpacity
              style={portfolioStyles.createButton}
              onPress={handleAddPortfolio}
              activeOpacity={0.8}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={portfolioStyles.createButtonText}>
                {t('Add folder')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Отступ снизу */}
        <View style={portfolioStyles.bottomSpacer} />
      </ScrollView>

      {/* Premium Delete Confirmation Dialog */}
      <PremiumConfirmDialog
        visible={deleteDialogVisible}
        title={t('Delete project')}
        message={t('Are you sure you want to delete this project?')}
        icon="trash-outline"
        iconColor="#EF4444"
        iconBgColor="#FEE2E2"
        confirmText={t('Delete')}
        cancelText={t('Cancel')}
        confirmStyle="danger"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </View>
  );
}

const portfolioStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
  },
  loadingText: {
    marginTop: 16,
    fontSize: styles.fonSize.smd,
    color: styles.colors.actionGray,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    paddingHorizontal: 32,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 24,
    fontSize: styles.fonSize.smd,
    color: styles.colors.actionGray,
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: styles.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: styles.borderR,
  },
  backButtonText: {
    fontSize: styles.fonSize.smd,
    fontWeight: '600',
    color: styles.colors.white,
    textAlign: 'center',
  },

  // Scroll view
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 100,
  },

  // Portfolio section
  portfolioSection: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: styles.fonSize.lg,
    fontWeight: '600',
    color: styles.colors.titles,
    flex: 1,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: styles.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  portfolioList: {
    // Removed flexDirection and flexWrap for vertical list
  },

  // Empty portfolio
  emptyPortfolio: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
  },
  emptyPortfolioText: {
    marginTop: 16,
    marginBottom: 24,
    fontSize: styles.fonSize.smd,
    color: styles.colors.actionGray,
    textAlign: 'center',
  },
  emptyAddButton: {
    backgroundColor: styles.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: styles.borderR,
    shadowColor: styles.colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyAddButtonText: {
    fontSize: styles.fonSize.smd,
    fontWeight: '600',
    color: styles.colors.white,
    textAlign: 'center',
  },

  // Bottom create button
  bottomCreateWrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  createButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: styles.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  createButtonText: {
    color: styles.colors.white,
    fontWeight: '600',
    fontSize: styles.fonSize.smd,
  },

  // Bottom spacer
  bottomSpacer: {
    height: 40,
  },
});
