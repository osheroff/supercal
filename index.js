/**
 * @format
 */

import { AppRegistry, Image } from 'react-native';
import { name as appName } from './app.json';
import App from './src/App';

import 'react-native-url-polyfill/auto';
import { PluginManager } from 'sn-plugin-lib';
import { refreshLoop } from './src/refreshLoop';

AppRegistry.registerComponent(appName, () => App);

PluginManager.init();

PluginManager.registerButton(1, ['NOTE', 'DOC'], {
  id: 100,
  name: 'Calendar-Lock Setup',
  icon: Image.resolveAssetSource(require('./assets/icon.png')).uri,
  showType: 1,
});

refreshLoop();
