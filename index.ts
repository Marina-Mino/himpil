import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';
import { initNotifeeForegroundService } from './src/services/lockscreenNotification';

initNotifeeForegroundService();
registerRootComponent(App);
