import { SkImage } from '@shopify/react-native-skia';
import BackgroundService from 'react-native-background-actions';
import RNFS from 'react-native-fs';
import NativeLockScreenBridge from '../specs/NativeLockScreenBridge';
import {
  eventsHash,
  fetchEvents,
  getStoredCalendars,
  groupEventsByDay,
} from './CalendarStore';
import drawOffscreen, { fitEventsToScreen } from './DrawOffscreen';
import { useTokenState } from './google';
import { log } from './util';

async function generateLockScreen(img: SkImage) {
  const lockScreen = '/sdcard/MyStyle/test-capture-1.png';
  // const lockScreen = RNFS.ExternalStorageDirectoryPath + '/test-capture-1.png';
  log('writing to lockScreen', lockScreen);

  await RNFS.writeFile(lockScreen, img.encodeToBase64(), 'base64');

  const r1 = await NativeLockScreenBridge.setLockScreen(lockScreen);
}

const REFRESH_MINUTES = 1;

const sleep = () =>
  new Promise(resolve =>
    setTimeout(() => resolve(''), REFRESH_MINUTES * 60 * 1000),
  );

export default async function refreshLockScreen() {
  console.log('here 1');
  let eventHash = 0;
  let initializedCreds = false;
  const tokenState = useTokenState({ loggedIn: true, setLoggedIn: () => {} });

  console.log('here 1');
  for (let i = 0; BackgroundService.isRunning(); i++) {
    if (!initializedCreds) {
      const token = await tokenState.initCredentials();
      if (token === undefined) return;
    }

    initializedCreds = true;

    const calendars = await getStoredCalendars();
    if (!calendars) return;

    console.log('here 2');
    const events = await fetchEvents(calendars, tokenState.fetchWithRefresh);
    console.log('refreshed events');
    if (!events) {
      return;
    }

    const allByDay = groupEventsByDay(events);
    const byDay = fitEventsToScreen(allByDay, 1080);

    const hash = eventsHash(byDay);
    if (hash == eventHash) {
      log('eventHash unchanged, skipping render...');
      return;
    }
    eventHash = hash;

    console.log('here 3');
    const img = drawOffscreen(byDay, 1404, 1767);
    if (img) {
      try {
        await generateLockScreen(img);
      } catch (err) {
        log(err);
      }
    }

    await sleep();
  }
}
