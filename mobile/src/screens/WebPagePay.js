import React, {useRef} from 'react';
import {ActivityIndicator, Dimensions, View, Linking} from 'react-native';
import {useTranslation} from 'react-i18next';
import HeaderBack from '../headers/HeaderBack';
import styles from '../styles';
import {LoadingComponent} from './Loading';
import WebView from 'react-native-webview';
import useWebPagePay from '../hooks/useWebPagePay';

export default function WebPagePay({navigation, route}) {
  const {t} = useTranslation();
  const webViewRef = useRef(null);
  const {uri, handleNavigationStateChange} = useWebPagePay({
    paymentUrl: route.params.url,
    context: route.params?.context,
  });

  console.log('🌐 WebPagePay: Opening URL:', uri);

  // Inject JavaScript to handle Stripe-specific issues
  const injectedJavaScript = `
    (function() {
      try {
        // Signal that page is loading
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'PAGE_READY',
          url: window.location.href,
          title: document.title
        }));

        // Monitor for errors
        window.addEventListener('error', function(e) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'JS_ERROR',
            message: e.message,
            source: e.filename,
            lineno: e.lineno
          }));
        });
      } catch (err) {
        // Fail silently
      }
    })();
    true;
  `;

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('📨 WebView message:', JSON.stringify(data));

      if (data.type === 'PAGE_READY') {
        console.log('✅ WebView page ready:', data.url, data.title);
      } else if (data.type === 'JS_ERROR') {
        console.error('❌ WebView JS error:', data.message, data.source);
      }
    } catch (error) {
      console.log('📨 WebView raw message:', event.nativeEvent.data);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        backgroundColor: styles.colors.background,
      }}>
      <HeaderBack action={() => navigation.pop()} />
      <WebView
        ref={webViewRef}
        source={{uri}}
        startInLoadingState={true}
        renderLoading={() => (
          <View 
            style={{
              position: 'absolute',
              top: 60,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: styles.colors.background,
            }}>
            <LoadingComponent text={t('Loading payment page...')} />
          </View>
        )}
        style={{
          height: '100%',
          width: Dimensions.get('window').width,
          flex: 1,
          alignItems: 'center',
          backgroundColor: styles.colors.background,
        }}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={handleMessage}
        injectedJavaScriptBeforeContentLoaded={injectedJavaScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        mixedContentMode="always"
        thirdPartyCookiesEnabled={true}
        sharedCookiesEnabled={true}
        allowsFullscreenVideo={true}
        allowsBackForwardNavigationGestures={false}
        cacheEnabled={false}
        incognito={false}
        setSupportMultipleWindows={true}
        scalesPageToFit={true}
        androidHardwareAccelerationDisabled={false}
        androidLayerType="hardware"
        onError={syntheticEvent => {
          const {nativeEvent} = syntheticEvent;
          console.error('❌ WebView error: ', nativeEvent);
        }}
        onHttpError={syntheticEvent => {
          const {nativeEvent} = syntheticEvent;
          console.error('❌ WebView HTTP error: ', nativeEvent.statusCode, nativeEvent.description);
        }}
        onLoadStart={syntheticEvent => {
          const {nativeEvent} = syntheticEvent;
          console.log('🔄 WebView load start: ', nativeEvent.url);
        }}
        onLoadEnd={syntheticEvent => {
          const {nativeEvent} = syntheticEvent;
          console.log('✅ WebView load end: ', nativeEvent.url);
        }}
        onLoadProgress={syntheticEvent => {
          const {nativeEvent} = syntheticEvent;
          console.log('📊 WebView load progress: ', nativeEvent.progress);
        }}
        onShouldStartLoadWithRequest={request => {
          console.log('🔗 Should start load with request: ', request.url);
          return true;
        }}
        onContentProcessDidTerminate={() => {
          console.error('❌ Content process did terminate');
        }}
        onRenderProcessGone={syntheticEvent => {
          const {nativeEvent} = syntheticEvent;
          console.error('❌ Render process gone:', nativeEvent.didCrash);
        }}
        originWhitelist={['*']}
        allowsLinkPreview={false}
        userAgent="Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
      />
    </View>
  );
}
