import { ReactNode } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type WelcomeProps = {
  children: ReactNode | ReactNode[];
};

function SuperCal() {
  return <Text style={s.bold}>SuperCal</Text>;
}

export default function Welcome({ children }: WelcomeProps) {
  return (
    <View style={s.welcomeContainer}>
      <View style={s.header}>
        <Image source={require('../assets/icon.png')} />
        <Text style={s.headerText}>Welcome to SuperCal!</Text>
      </View>

      <View style={s.paragraph}>
        <Image source={require('../assets/welcome_1.png')} />
        <Text style={s.paragraphText}>
          <SuperCal /> is a highly opinionated calendar plugin for your
          SuperNote. It generates a cross-linked note file for your daily
          events, with notes and to-dos that follow you through your day's
          happenings.
        </Text>
      </View>

      <View style={s.paragraph}>
        <Text style={s.paragraphText}>
          <SuperCal /> additionally will set your supernote's lock screen to
          reflect your day's calendar.
        </Text>
      </View>
      <View
        style={[s.paragraph, { justifyContent: 'center', marginBottom: 0 }]}>
        <Text style={{ fontSize: 24, color: '#000000', fontWeight: 'bold' }}>
          READY TO GET STARTED?
        </Text>
      </View>
      <View style={s.callToAction}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  welcomeContainer: {
    flex: 1,
    padding: 20,
  },
  paragraph: {
    marginTop: 40,
    marginBottom: 20,
    flexDirection: 'row',
    width: '100%',
    flexGrow: 1,
    flexWrap: 'wrap',
  },
  paragraphText: {
    fontSize: 28,
    color: '#000000',
    flexGrow: 1,
    width: 0,
  },
  bold: {
    fontWeight: 'bold',
  },
  callToAction: {
    margin: 40,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    marginLeft: 10,
    fontSize: 50,
    color: '#000000',
  },
});
