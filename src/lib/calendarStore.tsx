import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Calendar, CalendarDay } from '../model/Calendar';
import type { Event } from '../model/Event';
import { FetchFunction, TokenProps } from './oauth';
import { generateHash, log } from './util';

export async function getStoredCalendars() {
  const json = await AsyncStorage.getItem('sn-calendars.calendarList');
  if (json === null) return undefined;

  return JSON.parse(json) as Calendar[];
}

export async function setStoredCalendars(calendars: Calendar[]) {
  await AsyncStorage.setItem(
    'sn-calendars.calendarList',
    JSON.stringify(calendars),
  );
}

export type CalendarStoreContextProps = {
  refresh: () => void;
  days?: CalendarDay[];
  calendarList?: Calendar[];
  setCalendarList: (calendars?: Calendar[]) => void;
  loading: boolean;
};

export const CalendarStoreContext = createContext<CalendarStoreContextProps>({
  refresh: async () => {},
  days: [],
  loading: true,
  calendarList: undefined,
  setCalendarList: c => {},
});

async function fetchCalendarEntries(calendar: Calendar, fetchWithRefresh: any) {
  let now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  now.setTime(now.getTime() + 86400);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const params = new URLSearchParams({
    timeMin: today.toISOString(),
    maxResults: '20',
    singleEvents: 'true',
    orderBy: 'startTime',
  }).toString();

  const resp = await fetchWithRefresh(
    `https://www.googleapis.com/calendar/v3/calendars/${calendar.id}/events?${params}`,
    {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
  );

  if (resp.status != 200) {
    return [];
  }

  const json = await resp.json();
  return json.items as Event[];
}

function processEventList(events: Event[]) {
  return events.map(e => {
    let newEvent = { ...e };
    if (e.start.dateTime) {
      const date = Date.parse(e.start.dateTime);
      newEvent.startTimestamp = date;
      newEvent.startDate = new Date(date).toDateString();
    } else if (e.start.date) {
      const date = new Date(e.start.date);
      newEvent.startTimestamp = date.getTime();
      newEvent.startDate = date.toDateString();
    }
    return newEvent;
  });
}

export async function fetchEvents(
  calendars: Calendar[],
  fetchWithRefresh: FetchFunction,
) {
  if (fetchWithRefresh === undefined) return;

  const promises = calendars
    .filter(c => c.snEnabled)
    .map(async c => {
      return await fetchCalendarEntries(c, fetchWithRefresh);
    });

  const allEvents = await Promise.all(promises);
  return processEventList(allEvents.flatMap(e => e));
}

export function groupEventsByDay(eventList: Event[]) {
  let day: CalendarDay | undefined = undefined;
  let days: CalendarDay[] = [];

  const sortedEvents = [...eventList].sort((a, b) => {
    return (a.startTimestamp ?? -1) - (b.startTimestamp ?? -1);
  });

  sortedEvents.forEach(e => {
    if (e.startDate === undefined) return;

    if (day == undefined) {
      day = {
        dateStr: e.start.date,
        events: [e],
      };
    } else if (day.dateStr == e.startDate) {
      day.events.push(e);
    } else {
      days.push(day);
      day = {
        dateStr: e.start.date,
        events: [e],
      };
    }
  });
  if (day) days.push(day);

  if (days.length == 0) return [];

  return days;
}

export function useCalendarStoreState(
  tokenState: TokenProps,
): CalendarStoreContextProps {
  const [calendarList, setCalendarList] = useState<Calendar[]>();
  const [eventList, setEventList] = useState<Event[]>();
  const [loading, setLoading] = useState(true);

  const fetchWithRefresh = tokenState.fetchWithRefresh;

  const refresh = useCallback(() => {
    log('enter refresh', {
      calendarListLength: calendarList?.length,
    });

    if (calendarList && fetchWithRefresh) {
      fetchEvents(calendarList, fetchWithRefresh).then(list => {
        setEventList(list);
        setLoading(false);
      });
    }
  }, [fetchWithRefresh, calendarList]);

  useEffect(() => refresh(), [calendarList]);

  const eventsByDay = useMemo(
    () => eventList && groupEventsByDay(eventList),
    [eventList],
  );

  return { refresh, days: eventsByDay, calendarList, setCalendarList, loading };
}

export function eventsHash(days: CalendarDay[]): number {
  let hash = 0;
  let hashString = '';

  days.forEach(day => {
    day.events.forEach(e => {
      const toHash = [e.summary, e.end.date, e.startTimestamp];
      hashString += toHash.map(c => (c ?? '').toString()).join(':');
    });
  });

  if (hashString != '') {
    hash = generateHash(hashString);
  }
  return hash;
}
