import React from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import styles from '../styles';
import {LoadingComponent} from './Loading';
import {useTranslation} from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HeaderBack from '../headers/HeaderBack';
import TextArea from '../components/TextArea';
import Text from '../components/Text';
import useDesignGeneration from '../hooks/useDesignGeneration';
import {
  PremiumCard,
  CardTitle,
  CardContent,
  EmptyState,
} from '../components/premium';

export default function DesignGeneration({navigation}) {
  const {t} = useTranslation();
  const {
    description,
    setDescription,
    handleDescriptionChange,
    attachments,
    generationStatus,
    generatedDesign,
    errorMessage,
    isPolling,
    isLoading,
    pickFile,
    removeFile,
    generateDesign,
    createOrderWithDesign,
    regenerateDesign,
    downloadFile,
    viewFile,
  } = useDesignGeneration(navigation);

  const renderAttachments = () => (
    <View style={{width: '100%', gap: 12}}>
      {attachments.map(file => (
        <View
          key={file.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 12,
            paddingHorizontal: 12,
            backgroundColor: '#F9FAFB',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#E5E7EB',
          }}>
          {file.type.startsWith('image/') ? (
            <Image
              source={{uri: file.uri}}
              style={{
                width: 56,
                height: 56,
                borderRadius: 8,
                marginRight: 12,
                backgroundColor: '#E5E7EB',
              }}
            />
          ) : (
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 8,
                marginRight: 12,
                backgroundColor: '#3B82F6',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="document-outline" size={28} color="#FFFFFF" />
            </View>
          )}
          <Text
            style={{
              flex: 1,
              fontSize: 14,
              lineHeight: 20,
              color: '#111827',
              fontWeight: '500',
            }}
            numberOfLines={2}>
            {file.name}
          </Text>
          <TouchableOpacity onPress={() => removeFile(file.id)}>
            <Ionicons name="close-circle" size={24} color="#EF4444" />
          </TouchableOpacity>
        </View>
      ))}
      
      <TouchableOpacity
        onPress={pickFile}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 14,
          paddingHorizontal: 16,
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: '#3B82F6',
          borderStyle: 'dashed',
          backgroundColor: '#EFF6FF',
          gap: 12,
        }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#3B82F6',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </View>
        <Text
          style={{
            flex: 1,
            fontSize: 16,
            fontWeight: '600',
            color: '#3B82F6',
          }}>
          {t('Add file')}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderResultSection = () => {
    if (generationStatus === null) {
      return (
        <EmptyState
          icon="sparkles-outline"
          title={t('Ready to Generate')}
          message={t('The result will appear here')}
          color="#9CA3AF"
        />
      );
    }

    if (generationStatus === 'pending' || isPolling) {
      return (
        <View style={{alignItems: 'center', paddingVertical: 40, gap: 16}}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </LinearGradient>
          <Text style={{
            fontSize: 18,
            fontWeight: '700',
            color: '#111827',
            textAlign: 'center',
          }}>
            {t('Generating design...')}
          </Text>
          <Text style={{
            fontSize: 14,
            color: '#6B7280',
            textAlign: 'center',
          }}>
            {t('This may take a moment')}
          </Text>
        </View>
      );
    }

    if (generationStatus === 'failed') {
      return (
        <EmptyState
          icon="alert-circle"
          title={t('Failed to generate design')}
          message={errorMessage || t('Please try again')}
          color="#EF4444"
          action={{
            label: t('Retry'),
            onPress: regenerateDesign,
          }}
        />
      );
    }

    if (generationStatus === 'complete') {
      return (
        <View
          style={{
            padding: 20,
            alignItems: 'center',
            backgroundColor: '#F0FDF4',
            borderRadius: 16,
            gap: 12,
          }}>
          <View style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: '#10B981',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            <Ionicons name="checkmark" size={32} color="#FFFFFF" />
          </View>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: '#111827',
              textAlign: 'center',
            }}>
            {t('Design generated successfully!')}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: '#6B7280',
              textAlign: 'center',
            }}>
            {t('You have been redirected to view the results')}
          </Text>
        </View>
      );
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F9FAFB'}}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <HeaderBack
        action={() => navigation.goBack()}
        title={t('Design generation')}
        center
      />

      {isLoading ? (
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16}}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </LinearGradient>
          <Text style={{fontSize: 16, fontWeight: '600', color: '#111827'}}>
            {t('Loading your designs...')}
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              padding: 16,
              paddingBottom: 120,
              gap: 16,
            }}>
            {/* Описание задачи */}
            <PremiumCard>
              <CardContent>
                <CardTitle title={t('Describe the task')} />
                <TextArea
                  value={description}
                  onChangeText={handleDescriptionChange}
                  placeholder={t('Describe the task')}
                  size="md"
                  width="100%"
                  style={{minHeight: 100}}
                />
              </CardContent>
            </PremiumCard>

            {/* Примеры загрузки */}
            <PremiumCard>
              <CardContent>
                <CardTitle 
                  title={t('Upload examples')} 
                  subtitle={t('Optional')}
                />
                {renderAttachments()}
              </CardContent>
            </PremiumCard>

            {/* Результат */}
            <PremiumCard>
              <CardContent>
                <CardTitle title={t('Result')} />
                {renderResultSection()}
              </CardContent>
            </PremiumCard>

            {generationStatus === 'complete' && (
              <TouchableOpacity
                style={{
                  position: 'relative',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 16,
                  borderRadius: 12,
                  gap: 8,
                  overflow: 'hidden',
                }}
                onPress={createOrderWithDesign}>
                <LinearGradient
                  colors={['#10B981', '#059669']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                  }}
                />
                <Text style={{
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: 16,
                }}>
                  {t('Create order with these materials')}
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Кнопка генерации */}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: '#FFFFFF',
              padding: 16,
              paddingBottom: 34,
              borderTopWidth: 1,
              borderTopColor: '#E5E7EB',
              shadowColor: '#000',
              shadowOffset: {width: 0, height: -2},
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 5,
            }}>
            <TouchableOpacity
              style={{
                position: 'relative',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 16,
                borderRadius: 12,
                gap: 8,
                opacity: (generationStatus === 'pending' || isPolling || (!description && !attachments.length && generationStatus !== 'complete')) ? 0.5 : 1,
                overflow: 'hidden',
              }}
              onPress={generationStatus === 'complete' ? regenerateDesign : generateDesign}
              disabled={
                generationStatus === 'pending' ||
                isPolling ||
                (!description && !attachments.length && generationStatus !== 'complete')
              }>
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
              />
              {generationStatus === 'pending' || isPolling ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons
                    name={generationStatus === 'complete' ? 'refresh' : 'flash'}
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={{
                    color: '#FFFFFF',
                    fontWeight: '600',
                    fontSize: 16,
                  }}>
                    {generationStatus === 'pending' || isPolling
                      ? t('Generating...')
                      : generationStatus === 'complete'
                      ? t('Regenerate')
                      : t('Generate')}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}
