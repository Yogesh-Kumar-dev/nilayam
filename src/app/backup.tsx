import { useLocalSearchParams } from 'expo-router';

import { BackupScreen } from '@/features/settings/backup-screen';

export default function BackupRoute() {
  // Already chosen on the welcome screen, to restore on a new phone.
  const { name, uri } = useLocalSearchParams<{ name?: string; uri?: string }>();
  return <BackupScreen chosen={name ? { name, uri: uri ?? '' } : undefined} />;
}
