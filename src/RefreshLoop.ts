import { SkImage } from '@shopify/react-native-skia';
import RNFS from 'react-native-fs';
import NativeLockScreenBridge from '../specs/NativeLockScreenBridge';
import {
  eventsHash,
  fetchEvents,
  getStoredCalendars,
  groupEventsByDay,
} from './lib/calendarStore';
import { getDimensions } from './lib/dimensions';
import drawOffscreen, { fitEventsToScreen } from './lib/drawOffscreen';
import { useTokenState } from './lib/oauth';
import { log } from './lib/util';

async function generateLockScreen(img: SkImage) {
  const lockScreen = '/sdcard/MyStyle/test-capture-1.png';
  // const lockScreen = RNFS.ExternalStorageDirectoryPath + '/test-capture-1.png';
  log('writing to lockScreen', lockScreen);

  await RNFS.writeFile(lockScreen, img.encodeToBase64(), 'base64');

  const r1 = await NativeLockScreenBridge.setLockScreen(lockScreen);
}

const REFRESH_MINUTES = 60;

let eventHash = 0;
let initializedCreds = false;
const tokenState = useTokenState({ loggedIn: true, setLoggedIn: () => {} });

async function refreshLockScreen() {
  log('enter refreshLockScreenLoop');
  if (!initializedCreds) {
    const refreshToken = await tokenState.initCredentials();
    if (refreshToken === undefined) return;
    const accessToken = await tokenState.initTokenExchange();
    if (accessToken === undefined) return;
  }

  initializedCreds = true;

  const dimensions = await getDimensions(false);
  if (!dimensions) {
    log('no dimensions yet, waiting...');
    return;
  }

  const calendars = await getStoredCalendars();
  if (!calendars) return;

  const events = await fetchEvents(calendars, tokenState.fetchWithRefresh);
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

  const img = drawOffscreen(byDay, dimensions.width, dimensions.height);
  if (img) {
    try {
      await generateLockScreen(img);
    } catch (err) {
      log(err);
    }
  }
}

export async function refreshLoop() {
  for (;;) {
    try {
      await refreshLockScreen();
    } catch (err) {
      log('error in background refresh', err);
    }
    await NativeLockScreenBridge.sleep(REFRESH_MINUTES * 60 * 1000);
  }
}
