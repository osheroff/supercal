import { useContext, useEffect, useMemo, useState } from 'react';

import { Canvas, Image, SkImage, useCanvasSize } from 'react-native-skia';
import { CalendarStoreContext, eventsHash } from './CalendarStore';
import drawOffscreen, { eventsByDay } from './DrawOffscreen';

export type DayCalendarProps = {
  setEventHash?: (hash: number) => void;
};

export function NewDayCalendar({}: DayCalendarProps): React.JSX.Element {
  const {
    size: { width, height },
    onLayout,
  } = useCanvasSize();

  const { days } = useContext(CalendarStoreContext);
  const byDay = useMemo(() => eventsByDay(days ?? [], height), [days, height]);

  const [image, setImage] = useState<SkImage>();
  const [hash, setHash] = useState(0);

  useEffect(() => {
    if (width == 0 || height == 0) {
      return;
    }

    const newHash = eventsHash(byDay);

    if (hash != newHash) {
      const image = drawOffscreen(byDay ?? [], width, height);
      setImage(image);
      setHash(hash);
    }
  }, [byDay, width, height]);

  return (
    <Canvas style={{ flex: 1 }} onLayout={onLayout}>
      {image && (
        <Image image={image} width={width} height={height} x={0} y={0} />
      )}
    </Canvas>
  );
}
