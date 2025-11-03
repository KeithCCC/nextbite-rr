import React, { useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import Constants from 'expo-constants';

// Ad Unit ID configuration (toggle via app.json -> expo.extra.ads.useTestIds)
const useTest = (Constants as any)?.expoConfig?.extra?.ads?.useTestIds === true;
const adUnitId = useTest
  ? TestIds.BANNER
  : 'ca-app-pub-YOUR-ACTUAL-AD-UNIT-ID/YYYYYYYYYY';

interface AdBannerProps {
  size?: BannerAdSize;
  style?: any;
}

export const AdBanner: React.FC<AdBannerProps> = ({ 
  size = BannerAdSize.ADAPTIVE_BANNER,
  style 
}) => {
  const [adLoaded, setAdLoaded] = useState(false);
  const [adError, setAdError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const handleAdLoaded = () => {
    console.log('Banner ad loaded successfully');
    setAdLoaded(true);
    setAdError(null);
    setRetryCount(0);
  };

  const handleAdFailedToLoad = (error: any) => {
    const errorCode = error?.code || 'unknown';
    const errorMessage = error?.message || 'Failed to load ad';
    
    console.log(`Banner ad failed to load: [${errorCode}] ${errorMessage}`);
    setAdLoaded(false);
    
    // Handle specific error types
    if (errorCode === 'no-fill' || errorCode === 'network-error') {
      setAdError('No ads available');
    } else if (errorCode === 'internal-error') {
      setAdError('Service temporarily unavailable');
    } else {
      setAdError(errorMessage);
    }
    
    // Auto-retry up to 3 times with exponential backoff for recoverable errors
    if (retryCount < 3 && ['internal-error', 'network-error'].includes(errorCode)) {
      const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
      setTimeout(() => {
        console.log(`Retrying ad load (attempt ${retryCount + 1}) after ${errorCode}`);
        setRetryCount(prev => prev + 1);
        setAdError(null);
      }, delay);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <BannerAd
        unitId={adUnitId}
        size={size}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
          // Add additional request options for better stability
          keywords: ['games', 'entertainment'],
          contentUrl: 'https://nextbite.app',
        }}
        onAdLoaded={handleAdLoaded}
        onAdFailedToLoad={handleAdFailedToLoad}
        onAdOpened={() => console.log('Banner ad opened')}
        onAdClosed={() => console.log('Banner ad closed')}
      />
      {/* Optional: Show error state for debugging */}
      {__DEV__ && adError && !adLoaded && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Ad Error: {adError}</Text>
          <Text style={styles.retryText}>Retry {retryCount}/3</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    minHeight: 50,
  },
  errorContainer: {
    padding: 8,
    backgroundColor: '#ffebee',
    borderRadius: 4,
    marginTop: 4,
  },
  errorText: {
    fontSize: 12,
    color: '#c62828',
    textAlign: 'center',
  },
  retryText: {
    fontSize: 10,
    color: '#757575',
    textAlign: 'center',
    marginTop: 2,
  },
});
