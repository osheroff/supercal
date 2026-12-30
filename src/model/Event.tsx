import { format, parseISO } from 'date-fns';

type EventPerson = {
  email: string;
  displayName: string;
};

type EventDate = {
  date: string;
  dateTime: string;
  timeZone: string;
};

export type Event = {
  id: string;
  summary: string;
  description: string;
  location: string;
  organizer: EventPerson;
  start: EventDate;
  end: EventDate;
  startTimestamp?: number;
  startDate?: Date;
  atendees: EventPerson[];
};

function formatEventLength(lengthSeconds: number) {
  let arr = [];

  const lengthDays = Math.floor(lengthSeconds / 86400);

  if (lengthDays) {
    arr.push(`${lengthDays} ${lengthDays == 1 ? 'day' : 'days'}`);
  }

  const lengthHours = Math.floor((lengthSeconds % 86400) / 3600);
  if (lengthHours) {
    arr.push(`${lengthHours} ${lengthHours == 1 ? 'hour' : 'hours'}`);
  }

  const lengthMinutes = Math.floor((lengthSeconds % 3600) / 60);
  if (lengthMinutes) {
    arr.push(`${lengthMinutes} minutes`);
  }
  return arr.join(' ');
}

export function eventStartAndLength(e: Event): [string, string] {
  if (e.end.date) {
    return ['All Day', ''];
  } else {
    const thisDt = new Date(e.startTimestamp ?? 0);
    const startTime = format(thisDt, 'HH:mm');
    if (e.end.dateTime && e.startTimestamp) {
      const lengthSeconds =
        (Date.parse(e.end.dateTime) - e.startTimestamp) / 1000;
      const length = formatEventLength(lengthSeconds);
      return [startTime, length];
    } else {
      // i think this is invalid not sure
      return [startTime, '?'];
    }
  }
}

export function eventStartAndEnd(e: Event): string {
  if (e.end.date) {
    return 'All Day';
  } else if (e.startTimestamp && e.end.dateTime) {
    const startDate = new Date(e.startTimestamp);
    const endDate = parseISO(e.end.dateTime);

    const startTime = format(startDate, 'HH:mm');
    if (endDate.getTime() - startDate.getTime() > 86400000) {
      return startTime + '-?';
    } else {
      return startTime + '-' + format(endDate, 'HH:mm');
    }
  } else {
    return '?';
  }
}
