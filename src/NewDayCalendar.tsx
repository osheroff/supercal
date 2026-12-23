import { useContext, useEffect, useMemo, useState } from 'react';
import { Image, LayoutChangeEvent, Text, View } from 'react-native';

import { CalendarStoreContext, eventsHash } from './lib/calendarStore';
import drawOffscreen, { fitEventsToScreen } from './lib/drawOffscreen';
import { log } from './lib/util';

export type DayCalendarProps = {};

export function NewDayCalendar({}: DayCalendarProps): React.JSX.Element {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const { days, loading } = useContext(CalendarStoreContext);
  const byDay = useMemo(
    () => fitEventsToScreen(days ?? [], height),
    [days, height],
  );

  const [uri, setUri] = useState<string | null>(null);
  const [hash, setHash] = useState(0);

  useEffect(() => {
    if (width == 0 || height == 0) {
      return;
    }

    const newHash = eventsHash(byDay);

    if (hash != newHash) {
      const i = drawOffscreen(byDay ?? [], width, height);
      const base64 = i?.encodeToBase64();
      if (base64) {
        setUri(`data:image/png;base64,${base64}`);
      }
      setHash(hash);
    }
  }, [byDay, width, height]);

  if (loading) {
    return (
      <Text
        style={{
          textAlign: 'center',
          fontSize: 50,
          alignSelf: 'center',
          verticalAlign: 'middle',
        }}>
        Loading Events...
      </Text>
    );
  }

  return (
    <View style={{ width: '100%', height: '100%' }} onLayout={onLayout}>
      {uri && <Image source={{ uri }} style={{ width, height }} />}
    </View>
  );
}
