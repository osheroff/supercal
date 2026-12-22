import { StyleSheet, Text, View } from 'react-native';
import { AppState } from '../AppState';
import CalendarChoice from './CalendarChoice';
import Console from './Console';
import DeviceAuth from './DeviceAuth';
import { NewDayCalendar } from './NewDayCalendar';

type MainViewProps = {
  appState: AppState;
  setAppState: (appState: AppState) => void;
};

export function MainView({
  appState,
  setAppState,
}: MainViewProps): React.JSX.Element {
  return (
    <>
      <View style={styles.mainContainer}>
        {appState == AppState.NeedsLogin && (
          <DeviceAuth onLogin={() => setAppState(AppState.ChooseCalendars)} />
        )}
        {appState == AppState.ChooseCalendars && (
          <CalendarChoice close={() => setAppState(AppState.Main)} />
        )}
        {appState == AppState.Main && <NewDayCalendar />}

        {appState == AppState.Init && (
          <Text
            style={{
              textAlign: 'center',
              fontSize: 50,
              alignSelf: 'center',
              verticalAlign: 'middle',
            }}>
            ...
          </Text>
        )}
      </View>
      <Console />
    </>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    padding: 40,
    flex: 1,
  },
});

export default MainView;
