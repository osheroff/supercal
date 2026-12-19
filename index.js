/**
 * @format
 */

import { AppRegistry, Image } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

import 'react-native-url-polyfill/auto';
import { PluginManager } from 'sn-plugin-lib';

AppRegistry.registerComponent(appName, () => App);
AppRegistry.registerHeadlessTask('SuperCalRefreshLoop', () =>
  require('./src/RefreshLoop'),
);

setInterval(() => console.log('i am alive!'), 5000);

PluginManager.init();

PluginManager.registerButton(1, ['NOTE', 'DOC'], {
  id: 100,
  name: 'Calendar-Lock Setup',
  icon: Image.resolveAssetSource(require('./assets/icon.png')).uri,
  showType: 1,
});
