import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

function formatTitle(slug?: string | string[]) {
  const value = Array.isArray(slug) ? slug[0] : slug;

  if (!value) {
    return 'Dashboard';
  }

  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function DashboardPlaceholderScreen() {
  const { slug } = useLocalSearchParams<{ slug?: string | string[] }>();
  const title = formatTitle(slug);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>This module layout is ready for the next screen implementation.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f3f4f6',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    maxWidth: 360,
  },
});