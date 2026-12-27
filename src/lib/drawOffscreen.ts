import { matchFont, SkFont, Skia } from '@shopify/react-native-skia';
import { format } from 'date-fns';
import { CalendarDay } from '../model/Calendar';
import { formatEventLength } from '../model/Event';
import { log } from './util';

type FontClass = {
  fontFamily: string;
  fontSize: number;
  color: string;
  marginTop: number;
  marginBottom: number;
  font?: SkFont;
};

const fontFamily = 'Helvetica';
const s: Record<string, FontClass> = {
  dayOfWeek: {
    fontFamily: 'Times',
    fontSize: 20,
    color: '#999999',
    marginTop: 0,
    marginBottom: 0,
  },
  dateHeader: {
    fontFamily: 'Times',
    fontSize: 32,
    color: '#000000',
    marginTop: 15,
    marginBottom: 8,
  },
  eventTime: {
    fontFamily: 'monospace',
    fontSize: 24,
    color: '#666666',
    marginTop: 20,
    marginBottom: 0,
  },
  eventSummary: {
    fontFamily,
    fontSize: 24,
    color: '#000',
    marginTop: 20,
    marginBottom: 0,
  },
  eventDetails: {
    fontFamily,
    fontSize: 24,
    color: '#666',
    marginTop: 10,
    marginBottom: 0,
  },
};

function calcHeight(f: FontClass): number {
  return f.fontSize + (f.marginTop ?? 0) + (f.marginBottom ?? 0);
}

export function fitEventsToScreen(
  days: CalendarDay[],
  pageHeight: number,
  scale?: number,
) {
  if (days === undefined) return days;

  if (scale) {
    pageHeight /= scale;
  }

  const dayHeight = calcHeight(s.dayOfWeek) + calcHeight(s.dateHeader) + 40;
  const eventHeight = calcHeight(s.eventTime) + calcHeight(s.eventDetails);
  const allDayHeight = calcHeight(s.eventTime);

  let totalHeight = 40;

  return days
    .map(day => {
      const fittedEvents = day.events.filter((event, index) => {
        let height = 20;
        if (index == 0) height += dayHeight;
        if (event.end.date) {
          height += allDayHeight;
        } else {
          height += eventHeight;
        }
        totalHeight += height;
        return totalHeight < pageHeight;
      });
      return { ...day, events: fittedEvents };
    })
    .filter(d => d.events.length > 0);
}

export default function drawOffscreen(
  days: CalendarDay[],
  width: number,
  height: number,
  padding?: number,
  scale = 1,
) {
  log('drawing offscreen', { width, height, padding });
  padding = (padding ?? 0) * scale;

  const surface = Skia.Surface.MakeOffscreen(width, height);
  const canvas = surface?.getCanvas();
  const paddingX = padding;

  if (canvas === undefined) {
    log("couldn't get canvas!");
    return;
  }

  const fonts = Object.fromEntries(
    Object.entries(s).map(([key, dict]) => {
      const newDict = { ...dict };
      const scaleKeys = ['fontSize', 'marginTop', 'marginBottom'] as const;

      for (const scaleKey of scaleKeys) {
        newDict[scaleKey] *= scale;
      }

      newDict.font = matchFont(newDict);

      return [key, newDict];
    }),
  );

  const paint = Skia.Paint();

  // white background
  paint.setColor(Skia.Color('#ffffff'));
  canvas.drawRect({ x: 0, y: 0, width: width, height: height }, paint);

  width = width - padding * 2 * scale;
  height = height - padding * 2 * scale;

  let nextHeight = padding;

  days.forEach((day, index) => {
    const e = day.events[0];
    const dt = new Date(e.startTimestamp ?? 0);
    const dayOfWeek = format(dt, 'EEEE').toUpperCase();
    const dayAndMonth = format(dt, 'd LLLL');

    const bumpY = (...h: number[]) => {
      nextHeight += h.reduce((a, b) => a + b, 0);
      return nextHeight;
    };

    const drawText = (
      text: string,
      font: FontClass,
      x?: number,
      saveY?: boolean,
    ) => {
      if (!font.font) {
        return;
      }
      const savedY = nextHeight;
      paint.setColor(Skia.Color(font.color));
      canvas.drawText(
        text,
        x ?? paddingX,
        bumpY(font.marginTop ?? 0, font.fontSize),
        paint,
        font.font,
      );

      bumpY(font.marginBottom ?? 0);
      if (saveY) nextHeight = savedY;
    };

    if (index > 0) {
      bumpY(40 * scale);
    }

    drawText(dayOfWeek, fonts.dayOfWeek);
    drawText(dayAndMonth, fonts.dateHeader);

    paint.setColor(Skia.Color('#666666'));
    canvas.drawLine(
      paddingX,
      bumpY(s.dateHeader.marginBottom),
      width,
      nextHeight,
      paint,
    );

    day.events.forEach((e, index) => {
      const thisDt = new Date(e.startTimestamp ?? 0);
      let startTime: string;
      let length = '';

      if (e.end.date) {
        startTime = 'All Day';
      } else {
        startTime = format(thisDt, 'HH:mm');
        if (e.end.dateTime && e.startTimestamp) {
          const lengthSeconds =
            (Date.parse(e.end.dateTime) - e.startTimestamp) / 1000;
          length = formatEventLength(lengthSeconds);
        }
      }

      if (index == 0) {
        bumpY(20 * scale);
      }

      drawText(startTime, fonts.eventTime, paddingX, true);
      drawText(e.summary, fonts.eventSummary, 160 * scale);

      if (length) {
        paint.setColor(Skia.Color('#666666'));

        drawText(length, fonts.eventDetails, 160 * scale);
      }

      if (index < day.events.length - 1) {
        paint.setColor(Skia.Color('#cccccc'));
        canvas.drawLine(paddingX, bumpY(30 * scale), width, bumpY(0), paint);
      }
    });
  });

  surface?.flush();
  const img = surface?.makeImageSnapshot();
  return img;
}
