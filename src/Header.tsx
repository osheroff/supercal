import { useContext, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppState } from '../AppState';
import AppSettings from './AppSettings';
import { TokenContext } from './lib/oauth';

type HeaderProps = {
  handleClose: () => void;
  setAppState: (state: AppState) => void;
};

export function Header({ handleClose, setAppState }: HeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const tokenState = useContext(TokenContext);

  return (
    <>
      <View style={styles.header}>
        <Pressable style={styles.closeButton} onPress={handleClose}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>

        <View style={styles.centerContainer}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.headerText}>Super</Text>
            <Image source={require('../assets/icon.png')} />
            <Text style={styles.headerText}>Cal</Text>
          </View>
        </View>
        <Pressable
          style={styles.settingsButton}
          onPress={() => setSettingsOpen(true)}>
          {tokenState.loggedIn && <Text style={styles.closeText}>☰</Text>}
        </Pressable>
      </View>
      {settingsOpen && (
        <AppSettings
          setAppState={setAppState}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#000000',
    minHeight: 60,
    padding: 10,
  },
  centerContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    fontSize: 48,
    textAlign: 'center',
    color: '#ffffff',
  },
  closeButton: {
    marginLeft: 10,
    padding: 5,
    width: 40,
  },
  settingsButton: {
    marginRight: 10,
    padding: 5,
    width: 40,
  },
  closeText: {
    fontSize: 40,
    color: '#ffffff',
  },
});

export default Header;
