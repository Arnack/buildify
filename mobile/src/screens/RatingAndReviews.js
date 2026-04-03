import React, {useState, useEffect} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Image,
  TouchableOpacity,
} from 'react-native';
import Text from '../components/Text';
import HeaderBack from '../headers/HeaderBack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import {useSelector, useDispatch} from 'react-redux';
import {api, retryApiCall} from '../services';
import {notifyError} from '../services/notify';
import config, {getAvatarUrl} from '../config';
import styles from '../styles';
import ReviewReplies from '../components/ReviewReplies';
import {LoadingComponent} from './Loading';

export default function RatingAndReviews({navigation, route}) {
  const {t} = useTranslation();
  const dispatch = useDispatch();
  const auth = useSelector(state => state.auth);
  const userData = auth?.userData;

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [profileData, setProfileData] = useState(null);

  // Получаем параметры из route или используем текущего пользователя
  const {userId, userType} = route?.params || {};
  const targetUserId = userId || userData?.id;
  const isOwnProfile = targetUserId === userData?.id;
  
  // Определяем тип пользователя: если userType не передан, определяем по загруженным данным профиля
  const [detectedUserType, setDetectedUserType] = useState(userType);
  
  // Если userType не передан и это не собственный профиль, сначала пробуем загрузить как исполнителя
  // Тип определится по загруженным данным профиля
  // Получаем рейтинг и количество отзывов в зависимости от типа пользователя
  const finalUserType = detectedUserType !== undefined ? detectedUserType : (isOwnProfile ? userData?.type : 0);
  const isExecutor = finalUserType === 0;
  const rating = isExecutor
    ? profileData?.average_rating ||
      profileData?.executor_rating ||
      userData?.average_rating ||
      userData?.executor_rating ||
      0
    : profileData?.average_rating ||
      profileData?.customer_rating ||
      userData?.average_rating ||
      userData?.customer_rating ||
      0;

  const goBack = () => {
    navigation.goBack();
  };

  // Загрузка данных профиля и отзывов
  const loadData = async () => {
    if (!targetUserId) return;

    try {
      setLoading(true);

      // Для собственного профиля загружаем свежие данные
      if (isOwnProfile) {
        if (isExecutor) {
          // Для собственного профиля исполнителя загружаем через API
          const profileResponse = await retryApiCall(() =>
            api.executors.executorsDetail(targetUserId),
          );
          if (profileResponse.success) {
            setProfileData(profileResponse.result);
          } else {
            // Fallback на данные из Redux
            setProfileData(userData);
          }
        } else {
          // Для собственного профиля заказчика загружаем свежие данные через API
          const profileResponse = await retryApiCall(() =>
            api.executors.getCustomerReviews(targetUserId),
          );
          if (profileResponse.success && profileResponse.result?.customer) {
            const freshCustomerData = profileResponse.result.customer;
            setProfileData(freshCustomerData);

            // ОБНОВЛЯЕМ БЛЯДЬ REDUX С СВЕЖИМИ ДАННЫМИ!
            dispatch({
              type: 'SET_USERDATA',
              payload: {
                average_rating: freshCustomerData.average_rating,
                reviews_count: freshCustomerData.reviews_count,
                customer_rating: freshCustomerData.customer_rating,
                customer_reviews_count:
                  freshCustomerData.customer_reviews_count,
              },
            });
          } else {
            setProfileData(userData);
          }
        }
      } else if (isExecutor || detectedUserType === undefined) {
        // Для чужого профиля исполнителя загружаем через API
        // Если тип не определен, пробуем загрузить как исполнителя
        const profileResponse = await retryApiCall(() =>
          api.executors.executorsDetail(targetUserId),
        );

        if (profileResponse.success) {
          const executorData = profileResponse.result;
          // Обновляем profileData с правильными полями рейтинга
          setProfileData({
            ...executorData,
            average_rating: executorData.average_rating || executorData.executor_rating,
            executor_rating: executorData.executor_rating || executorData.average_rating,
          });
          // Если тип не был определен, определяем его по загруженным данным
          if (detectedUserType === undefined) {
            // Если успешно загрузили через executorsDetail, значит это исполнитель
            setDetectedUserType(0);
          }
        } else {
          // Если не удалось загрузить как исполнителя, пробуем как заказчика
          if (detectedUserType === undefined) {
            const customerResponse = await retryApiCall(() =>
              api.executors.getCustomerReviews(targetUserId),
            );
            if (customerResponse.success) {
              setDetectedUserType(1);
              if (customerResponse.result?.customer) {
                setProfileData(customerResponse.result.customer);
              }
            }
          }
        }
      }

      // Загружаем отзывы только для исполнителей (для заказчиков показываем только рейтинг)
      // Если тип не определен, пробуем загрузить отзывы исполнителя
      if (isExecutor || detectedUserType === undefined) {
        // Отзывы об исполнителе
        const reviewsResponse = await retryApiCall(() =>
          api.executors.getExecutorReviews(targetUserId),
        );

        console.log('RatingAndReviews - Reviews response:', {
          success: reviewsResponse.success,
          result: reviewsResponse.result,
          data: reviewsResponse.data,
        });

        if (reviewsResponse.success) {
          // Проверяем разные варианты структуры ответа
          const responseData = reviewsResponse.result || reviewsResponse.data || {};
          const reviewsData =
            responseData.reviews ||
            responseData.result?.reviews ||
            [];
          
          // Обновляем данные профиля из ответа (включая рейтинг)
          if (responseData.executor) {
            setProfileData(prev => ({
              ...prev,
              ...responseData.executor,
              average_rating: responseData.executor.executor_rating || responseData.executor.average_rating,
              executor_rating: responseData.executor.executor_rating,
              reviews_count: responseData.executor.executor_reviews_count || responseData.executor.reviews_count,
            }));
          }
          
          console.log('RatingAndReviews - Parsed reviews:', reviewsData);
          setReviews(Array.isArray(reviewsData) ? reviewsData : []);
        } else {
          console.warn('RatingAndReviews - Failed to load reviews:', reviewsResponse);
          setReviews([]);
        }
      } else {
        // Для заказчиков загружаем данные профиля для обновления рейтинга (но не отзывы)
        const profileResponse = await retryApiCall(() =>
          api.executors.getCustomerReviews(targetUserId),
        );

        if (profileResponse.success && profileResponse.result) {
          const {customer} = profileResponse.result;
          
          // Обновляем данные профиля из ответа
          if (customer) {
            setProfileData(prevData => ({
              ...prevData,
              customer_rating: customer.customer_rating,
              customer_reviews_count: customer.customer_reviews_count,
              average_rating: customer.average_rating,
              reviews_count: customer.reviews_count,
            }));

            // ЕСЛИ ЭТО СОБСТВЕННЫЙ ПРОФИЛЬ, ОБНОВЛЯЕМ REDUX ТОЖЕ!
            if (isOwnProfile) {
              dispatch({
                type: 'SET_USERDATA',
                payload: {
                  average_rating: customer.average_rating,
                  reviews_count: customer.reviews_count,
                  customer_rating: customer.customer_rating,
                  customer_reviews_count: customer.customer_reviews_count,
                },
              });
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading rating and reviews:', error);
      notifyError(t('Error'), t('Failed to load data'));
    } finally {
      setLoading(false);
    }
  };

  // Обновление данных
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Загружаем данные при монтировании компонента
  useEffect(() => {
    loadData();
  }, [targetUserId, detectedUserType]);

  // Функция для рендера звездочек
  const renderStars = rating => {
    const stars = [];
    const validRating = rating ? parseFloat(rating) : 0;

    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= validRating;

      stars.push(
        <Ionicons
          key={i}
          name={isFilled ? 'star' : 'star-outline'}
          size={16}
          color={isFilled ? '#FFEA49' : '#E0E0E0'}
          style={ratingStyles.star}
        />,
      );
    }
    return stars;
  };

  return (
    <View style={ratingStyles.container}>
      {/* HEADER */}
      <HeaderBack
        title={t('Rating and reviews')}
        action={goBack}
        center={false}
      />

      <ScrollView
        style={ratingStyles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={ratingStyles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {/* OVERALL RATING */}
        <View style={ratingStyles.overallRatingSection}>
          <Text style={ratingStyles.overallRatingTitle}>{t('Rating')}</Text>

          {/* SINGLE RATING LINE */}
          <View style={ratingStyles.singleRatingContainer}>
            <View style={ratingStyles.starsContainer}>
              {renderStars(rating)}
            </View>
            <Text style={ratingStyles.ratingNumber}>
              {rating ? parseFloat(rating).toFixed(1) : '0.0'}
            </Text>
          </View>
        </View>

        {/* REVIEWS SECTION - только для исполнителей */}
        {isExecutor && (
          <View style={ratingStyles.reviewsSection}>
            <View style={ratingStyles.reviewsHeader}>
              <Text style={ratingStyles.reviewsTitle}>{t('Reviews')}</Text>
              {reviews.length > 3 && (
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('AllReviews', {
                      userId: targetUserId,
                      userName: profileData?.name || userData?.name,
                      userType: finalUserType,
                    })
                  }>
                  <Text style={ratingStyles.viewAllText}>{t('View all')}</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* REVIEWS LIST */}
            {loading ? (
              <LoadingComponent
                showLogo={false}
                text={t('Loading reviews...')}
                style={{paddingVertical: 40}}
              />
            ) : reviews.length > 0 ? (
              reviews.slice(0, 3).map((review, index) => {
                // Определяем автора отзыва - для исполнителя отзыв от заказчика
                const reviewAuthor = review.customer || review.author;

                return (
                  <View key={review.id || index} style={ratingStyles.reviewItem}>
                    <View style={ratingStyles.reviewHeader}>
                      <View style={ratingStyles.reviewerInfo}>
                        {reviewAuthor?.avatar ? (
                          <Image
                            source={{uri: getAvatarUrl(reviewAuthor.avatar)}}
                            style={ratingStyles.avatar}
                          />
                        ) : (
                          <View style={ratingStyles.avatarPlaceholder}>
                            <Ionicons
                              name="person"
                              size={20}
                              color={styles.colors.primary}
                            />
                          </View>
                        )}
                        <Text style={ratingStyles.reviewerName}>
                          {reviewAuthor?.name || t('Anonymous')}
                        </Text>
                      </View>
                      {(review.overall_rating || review.rating) && (
                        <View style={ratingStyles.reviewRating}>
                          <Ionicons name="star" size={14} color="#FFEA49" />
                          <Text style={ratingStyles.reviewRatingText}>
                            {review.overall_rating || review.rating}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={ratingStyles.reviewText}>
                      {review.comment ||
                        review.text ||
                        review.review_text ||
                        t('No comment provided')}
                    </Text>

                    {/* Ответы на отзыв */}
                    <ReviewReplies
                      reviewId={review.id}
                      reviewType="executor_review"
                      canReply={review.executor_id === userData?.id}
                      onReplyAdded={() => {
                        // Можно добавить обновление счетчика или другую логику
                      }}
                    />
                  </View>
                );
              })
            ) : (
              <View style={ratingStyles.emptyReviews}>
                <Ionicons
                  name="star-outline"
                  size={48}
                  color={styles.colors.actionGray}
                />
                <Text style={ratingStyles.emptyReviewsText}>
                  {t('No reviews yet')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Bottom spacer */}
        <View style={ratingStyles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const ratingStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: styles.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: styles.paddingHorizontal,
  },

  // Overall rating section
  overallRatingSection: {
    backgroundColor: styles.colors.white,
    borderRadius: styles.borderR,
    borderWidth: 1,
    borderColor: styles.colors.border,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#D5D5D5',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  overallRatingTitle: {
    fontSize: styles.fonSize.lg,
    fontWeight: '500',
    color: styles.colors.titles,
    marginBottom: 16,
  },

  // Single rating line
  singleRatingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 12,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  star: {
    marginRight: 2,
  },
  ratingNumber: {
    fontSize: styles.fonSize.smd,
    fontWeight: '500',
    color: styles.colors.titles,
    marginLeft: 8,
  },

  // Reviews section
  reviewsSection: {
    backgroundColor: styles.colors.white,
    borderRadius: styles.borderR,
    borderWidth: 1,
    borderColor: styles.colors.border,
    padding: 16,
    shadowColor: '#D5D5D5',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  reviewsTitle: {
    fontSize: styles.fonSize.lg,
    fontWeight: '500',
    color: styles.colors.titles,
  },
  viewAllText: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.primary,
    fontWeight: '500',
  },

  // Review item
  reviewItem: {
    marginBottom: 16,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: styles.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewerName: {
    fontSize: styles.fonSize.sm,
    fontWeight: '500',
    color: styles.colors.titles,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewRatingText: {
    fontSize: styles.fonSize.sm,
    fontWeight: '500',
    color: styles.colors.titles,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyReviews: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyReviewsText: {
    marginTop: 12,
    fontSize: styles.fonSize.sm,
    color: styles.colors.actionGray,
    textAlign: 'center',
  },
  reviewText: {
    fontSize: styles.fonSize.sm,
    color: styles.colors.regular,
    lineHeight: 20,
  },
  readMoreText: {
    color: styles.colors.primary,
    fontWeight: '500',
  },

  // Bottom spacer
  bottomSpacer: {
    height: 80,
  },
});
