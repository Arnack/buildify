import React, {useState, useEffect} from 'react';
import {
  Modal,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  TextInput,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Text from '../Text';
import styles from '../../styles';
import {api} from '../../services';
import {notifyError} from '../../services/notify';
import {getAvatarUrl} from '../../config';

export default function SelectExecutorModal({visible, onClose, onSelectExecutor, navigation, t}) {
  const [executors, setExecutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredExecutors, setFilteredExecutors] = useState([]);

  const fetchExecutors = async () => {
    try {
      setLoading(true);
      console.log('=== FETCHING EXECUTORS ===');
      console.log('API endpoint: /executors');
      
      const response = await api.executors.executorsList();
      
      console.log('=== EXECUTORS API RESPONSE ===');
      console.log('Full response:', JSON.stringify(response, null, 2));
      console.log('Response success:', response.success);
      console.log('Response result:', response.result);
      console.log('Response data:', response.data);
      console.log('Response message:', response.message);

      if (response.success) {
        const executorsList = response.result || response.data || [];
        console.log('=== EXECUTORS LIST ===');
        console.log('Count:', executorsList.length);
        console.log('List:', JSON.stringify(executorsList, null, 2));
        
        setExecutors(executorsList);
        setFilteredExecutors(executorsList);
        
        if (executorsList.length === 0) {
          console.warn('⚠️ Executors list is empty!');
          notifyError(t('Error'), t('No active executors found. Please contact administrator.'));
        }
      } else {
        console.error('❌ Failed to load executors:', response.message);
        notifyError(t('Error'), response.message || t('Failed to load executors'));
      }
    } catch (error) {
      console.error('❌ Error fetching executors:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response,
      });
      notifyError(t('Error'), t('Failed to load executors. Please check your connection.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      fetchExecutors();
      setSearchQuery('');
    }
  }, [visible]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredExecutors(executors);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = executors.filter(
        executor =>
          executor.name?.toLowerCase().includes(query) ||
          executor.phone?.includes(query) ||
          executor.email?.toLowerCase().includes(query),
      );
      setFilteredExecutors(filtered);
    }
  }, [searchQuery, executors]);

  const handleViewProfile = executor => {
    // Открываем профиль исполнителя
    onClose(); // Закрываем модальное окно перед переходом
    navigation.navigate('WorkerProfile', {
      executorId: executor.id || executor.user_id,
    });
  };

  const handleSelectExecutor = executor => {
    Alert.alert(
      t('Add Executor'),
      `${t('Do you want to add')} "${executor.name}" ${t('to this deal')}?`,
      [
        {
          text: t('Cancel'),
          style: 'cancel',
        },
        {
          text: t('Add'),
          onPress: () => {
            onSelectExecutor(executor);
            onClose();
          },
        },
      ],
    );
  };

  const renderExecutorCard = executor => {
    return (
      <View key={executor.id} style={localStyles.executorCard}>
        {/* Основная карточка - кликабельная область для просмотра профиля */}
        <TouchableOpacity
          style={localStyles.executorCardContent}
          onPress={() => handleViewProfile(executor)}>
          {/* Avatar and basic info */}
          <View style={localStyles.executorHeader}>
            <View style={localStyles.avatarContainer}>
              {executor.avatar ? (
                <Image
                  source={{uri: getAvatarUrl(executor.avatar)}}
                  style={localStyles.avatar}
                />
              ) : (
                <View style={localStyles.avatarPlaceholder}>
                  <Ionicons name="person" size={20} color="#666" />
                </View>
              )}
            </View>

            <View style={localStyles.executorInfo}>
              <Text style={localStyles.executorName}>{executor.name}</Text>

              {/* Rating */}
              <View style={localStyles.ratingContainer}>
                <Ionicons name="star" size={14} color="#FFD700" />
                <Text style={localStyles.ratingText}>
                  {(() => {
                    const rating = executor.average_rating || executor.executor_rating || null;
                    if (rating !== null && rating !== undefined) {
                      const numRating = typeof rating === 'string' ? parseFloat(rating) : rating;
                      return !isNaN(numRating) ? numRating.toFixed(1) : '0.0';
                    }
                    return '0.0';
                  })()}
                </Text>
                <Text style={localStyles.reviewsCount}>
                  ({executor.reviews_count || 0} {t('reviews')})
                </Text>
              </View>

              {/* Orders count */}
              <Text style={localStyles.ordersCount}>
                {executor.orders_count || 0} {t('completed orders')}
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={24} color={styles.colors.primary} />
          </View>

          {/* Contact info */}
          <View style={localStyles.contactInfo}>
            <View style={localStyles.contactRow}>
              <Ionicons name="call" size={16} color={styles.colors.primary} />
              <Text style={localStyles.contactText}>{executor.phone}</Text>
            </View>

            {executor.email && (
              <View style={localStyles.contactRow}>
                <Ionicons name="mail" size={16} color={styles.colors.primary} />
                <Text style={localStyles.contactText}>{executor.email}</Text>
              </View>
            )}
          </View>

          {/* Categories */}
          {executor.categories && executor.categories.length > 0 && (
            <View style={localStyles.categoriesContainer}>
              <Text style={localStyles.categoriesLabel}>{t('Categories')}:</Text>
              <View style={localStyles.categoriesList}>
                {executor.categories.slice(0, 3).map((category, index) => (
                  <View key={index} style={localStyles.categoryTag}>
                    <Text style={localStyles.categoryText}>{category}</Text>
                  </View>
                ))}
                {executor.categories.length > 3 && (
                  <Text style={localStyles.moreCategories}>
                    +{executor.categories.length - 3} {t('more')}
                  </Text>
                )}
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Кнопка для выбора исполнителя */}
        <TouchableOpacity
          style={localStyles.selectButton}
          onPress={() => handleSelectExecutor(executor)}>
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={localStyles.selectButtonText}>{t('Add to Deal')}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={localStyles.modalContainer}>
        {/* Header */}
        <View style={localStyles.header}>
          <View style={{flex: 1}}>
            <Text style={localStyles.headerTitle}>
              {t('Select Executor')}
            </Text>
            <Text style={localStyles.headerSubtitle}>
              {t('Choose an executor from registered users')}
            </Text>
          </View>
          <TouchableOpacity
            style={localStyles.closeButton}
            onPress={onClose}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Ionicons name="close" size={28} color={styles.colors.black} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={localStyles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" />
          <TextInput
            style={localStyles.searchInput}
            placeholder={t('Search executors...')}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#666"
          />
        </View>

        {/* Executors List */}
        <ScrollView
          style={localStyles.executorsList}
          showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={localStyles.loadingContainer}>
              <ActivityIndicator size="large" color={styles.colors.primary} />
              <Text style={localStyles.loadingText}>
                {t('Loading executors...')}
              </Text>
            </View>
          ) : filteredExecutors.length > 0 ? (
            filteredExecutors.map(renderExecutorCard)
          ) : (
            <View style={localStyles.emptyContainer}>
              <Ionicons name="people-outline" size={64} color="#ccc" />
              <Text style={localStyles.emptyText}>{t('No executors found')}</Text>
              <Text style={localStyles.emptySubtext}>
                {searchQuery ? t('Try a different search term') : t('No executors available')}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const localStyles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },
  header: {
    backgroundColor: styles.colors.white,
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: styles.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: styles.colors.black,
    lineHeight: 28,
    fontFamily: 'Inter',
  },
  headerSubtitle: {
    fontSize: 14,
    color: styles.colors.textSecondary,
    lineHeight: 20,
    marginTop: 2,
    fontFamily: 'Inter',
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: styles.colors.white,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: styles.colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: styles.colors.black,
    paddingVertical: 0,
  },
  executorsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  executorCard: {
    backgroundColor: styles.colors.white,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
  },
  executorCardContent: {
    padding: 16,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: styles.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  selectButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'Inter',
  },
  executorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  executorInfo: {
    flex: 1,
  },
  executorName: {
    fontSize: 16,
    fontWeight: '600',
    color: styles.colors.black,
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '500',
    color: styles.colors.black,
    marginLeft: 4,
  },
  reviewsCount: {
    fontSize: 12,
    color: styles.colors.regular,
    marginLeft: 4,
  },
  ordersCount: {
    fontSize: 12,
    color: styles.colors.regular,
  },
  contactInfo: {
    borderTopWidth: 1,
    borderTopColor: styles.colors.border,
    paddingTop: 12,
    marginBottom: 12,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  contactText: {
    fontSize: 14,
    color: styles.colors.black,
    marginLeft: 8,
  },
  categoriesContainer: {
    borderTopWidth: 1,
    borderTopColor: styles.colors.border,
    paddingTop: 12,
  },
  categoriesLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: styles.colors.regular,
    marginBottom: 8,
  },
  categoriesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryTag: {
    backgroundColor: styles.colors.grayLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 11,
    color: styles.colors.regular,
  },
  moreCategories: {
    fontSize: 11,
    color: styles.colors.primary,
    fontWeight: '500',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  loadingText: {
    fontSize: 16,
    color: styles.colors.regular,
    marginTop: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    color: styles.colors.regular,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: styles.colors.regular,
    textAlign: 'center',
  },
});

