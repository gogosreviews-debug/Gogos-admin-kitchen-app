import { Stack } from 'expo-router';
import DashboardShell from '@/components/DashboardShell';

export default function DashboardLayout() {
  return (
    <DashboardShell>
      <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="waiters" />
        <Stack.Screen name="reviews" />
        <Stack.Screen name="[slug]" />
      </Stack>
    </DashboardShell>
  );
}
