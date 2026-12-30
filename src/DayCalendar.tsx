import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Image,
  LayoutChangeEvent,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { CalendarStoreContext, eventsHash } from './lib/calendarStore';
import drawOffscreen, { fitEventsToScreen, Link } from './lib/drawOffscreen';
import { jumpToDay } from './lib/notebook';
import { log } from './lib/util';

type DayCalendarLinkProps = {
  link: Link;
};

async function pressLink(link: Link) {
  await jumpToDay(link.day);
}

function DayCalendarLink({ link }: DayCalendarLinkProps) {
  return (
    <TouchableOpacity
      style={[link.rect, { borderWidth: 1, position: 'absolute', zIndex: 10 }]}
      onPress={() => pressLink(link)}
    />
  );
}

export type DayCalendarProps = {};
export function DayCalendar({}: DayCalendarProps): React.JSX.Element {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [rendering, setIsRendering] = useState(false);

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
  const [links, setLinks] = useState<Link[]>();

  useEffect(() => {
    if (width == 0 || height == 0) {
      return;
    }

    const newHash = eventsHash(byDay);

    if (hash != newHash) {
      setIsRendering(true);
      const [image, links] = drawOffscreen(byDay ?? [], width, height);

      const base64 = image?.encodeToBase64();
      if (base64) {
        setUri(`data:image/png;base64,${base64}`);
        setLinks(links);
      }
      setHash(hash);
      setIsRendering(false);
    }
  }, [byDay, width, height]);

  if (loading || rendering) {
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
      {links && links.map(link => DayCalendarLink({ link }))}
      {uri && <Image source={{ uri }} style={{ width, height }} />}
    </View>
  );
}
