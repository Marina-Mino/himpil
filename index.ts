import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';
import { initNotifeeForegroundService } from './src/services/lockscreenNotification';

try {
  initNotifeeForegroundService();
} catch {
  // Non-fatal guard during boot
}
registerRootComponent(App);
