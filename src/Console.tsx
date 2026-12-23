import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { ConsoleBuffer } from './lib/util';

export default function Console() {
  const [consoleShown, setConsoleShown] = useState(false);
  const [consoleText, setConsoleText] = useState('');
  useEffect(() => {
    setInterval(() => {
      setConsoleText(ConsoleBuffer.join('\n'));
    }, 1000);
  }, []);

  return (
    <>
      {consoleShown && (
        <View style={styles.console}>
          <Text style={styles.consoleText}>{consoleText}</Text>
        </View>
      )}
      <View style={styles.consoleButton}>
        <Button
          onPress={() => {
            console.log(consoleShown);
            setConsoleShown(!consoleShown);
          }}
          title="Console"
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  console: {
    position: 'absolute',
    top: 100,
    bottom: 100,
    left: 30,
    right: 30,
    padding: 30,
    borderWidth: 1,
    backgroundColor: '#afafff',
    zIndex: 5,
  },
  consoleText: {
    fontFamily: 'monospace',
    fontSize: 16,
  },
  consoleButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
  },
});
