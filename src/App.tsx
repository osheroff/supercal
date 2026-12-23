/**
 * Simple Plugin
 *
 * @format
 */

import React, { useEffect, useState } from 'react';

import { StyleSheet, View } from 'react-native';

import { AppState } from '../AppState';
import {
  CalendarStoreContext,
  getStoredCalendars,
  useCalendarStoreState,
} from './lib/calendarStore';
import { TokenContext, useTokenState } from './lib/oauth';
import { getPermissions, log } from './lib/util';

import { PluginManager } from 'sn-plugin-lib';
import Header from './Header';
import { getDimensions } from './lib/dimensions';
import MainView from './MainView';

const REFRESH_INTERVAL_MINUTES = 0.5;

export function App(): React.JSX.Element {
  const [appState, setAppState] = useState(AppState.Init);
  const [loggedIn, setLoggedIn] = useState(false);

  const tokenState = useTokenState({ loggedIn, setLoggedIn });
  const calendarStoreState = useCalendarStoreState(tokenState);

  const handleClose = () => {
    PluginManager.closePluginView();
  };

  useEffect(() => {
    const doInit = async () => {
      const dimensions = await getDimensions(true);
      log('received dimensions', dimensions);

      const creds = await tokenState.initCredentials();

      const storedCalendars = await getStoredCalendars();
      calendarStoreState.setCalendarList(storedCalendars);

      try {
        await getPermissions();
      } catch (err) {
        log(err);
      }

      if (creds && storedCalendars) {
        log('initialState', AppState.Main);
        setAppState(AppState.Main);
      } else if (creds) {
        setAppState(AppState.ChooseCalendars);
        log('initialState', AppState.ChooseCalendars);
      } else {
        setAppState(AppState.NeedsLogin);
        log('initialState', AppState.NeedsLogin);
      }
    };
    doInit();
  }, []);

  useEffect(() => {
    if (
      tokenState.loggedIn &&
      !calendarStoreState.calendarList &&
      appState != AppState.Init
    ) {
      setAppState(AppState.ChooseCalendars);
    }
  }, [calendarStoreState.calendarList, tokenState.loggedIn, appState]);

  useEffect(() => {
    const timer = setInterval(() => {
      log('attempting foreground refresh...');
      calendarStoreState.refresh();
    }, REFRESH_INTERVAL_MINUTES * 60 * 1000);
    return () => {
      clearInterval(timer);
    };
  }, [calendarStoreState.refresh]);

  return (
    <TokenContext value={tokenState}>
      <CalendarStoreContext value={calendarStoreState}>
        <View style={styles.appContainer}>
          <Header setAppState={setAppState} handleClose={handleClose} />
          <MainView appState={appState} setAppState={setAppState} />
        </View>
      </CalendarStoreContext>
    </TokenContext>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});

export default App;
