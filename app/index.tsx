import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { getAccessToken } from '@/services/auth-storage';

export default function IndexScreen() {
  const router = useRouter();

  useEffect(() => {
    const run = async () => {
      const token = await getAccessToken();

      if (token) {
        router.replace('/(dashboard)' as '/');
        return;
      }

      router.replace('/login');
    };

    run();
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
