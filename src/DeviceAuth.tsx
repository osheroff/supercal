import React, { useContext, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-qr-code';
import {
  DeviceCodeResponse,
  fetchDeviceCode,
  fetchToken,
  TokenContext,
} from './lib/oauth';
import { getPermissions } from './lib/util';
import Welcome from './Welcome';

type DeviceAuthBodyProps = {
  isLoading: boolean;
  deviceResponse?: DeviceCodeResponse;
  doLogin: () => void;
  error?: string;
};

// 10 minutes
const POLL_AUTH_TIMEOUT = 10 * 60 * 1000;

function DeviceAuthBody({
  isLoading,
  deviceResponse,
  doLogin,
  error,
}: DeviceAuthBodyProps) {
  if (deviceResponse === undefined) {
    return (
      <Welcome>
        <TouchableOpacity onPress={doLogin} style={styles.button}>
          <Text style={styles.buttonText}>
            {isLoading ? 'Generating a QR...' : 'Login to Google Calendar'}
          </Text>
        </TouchableOpacity>
      </Welcome>
    );
  } else {
    return (
      <>
        <Text style={styles.headerText}>Scan this QR</Text>
        <QRCode size={400} value={deviceResponse.verification_url} />
        <Text style={[styles.headerText, { marginTop: 50 }]}>
          And enter this code:
        </Text>
        <Text style={styles.codeText}>{deviceResponse.user_code}</Text>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </>
    );
  }
}

type DeviceAuthProps = {
  onLogin: () => void;
};

export default function DeviceAuth({
  onLogin,
}: DeviceAuthProps): React.JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();

  const [deviceResponse, setDeviceResponse] = useState<DeviceCodeResponse>();

  const { afterLogin } = useContext(TokenContext);

  const doLogin = async () => {
    const permissions = await getPermissions();
    if (!permissions) {
      return;
    }

    setIsLoading(true);
    setError(undefined);

    const response = await fetchDeviceCode();
    if (response.isError) {
      onError(response.error);
    } else {
      setDeviceResponse(response);
      pollForToken(Date.now(), response);
    }

    setIsLoading(false);
  };

  const onError = (error: string) => {
    setDeviceResponse(undefined);
    console.log(error);
    setError(error);
    doLogin();
  };

  const pollForToken = async (
    firstPoll: number,
    deviceResponse: DeviceCodeResponse,
  ) => {
    if (deviceResponse === undefined) {
      return;
    }

    if (Date.now() - firstPoll > POLL_AUTH_TIMEOUT) {
      setError('Timed out waiting for login');
      setTimeout(doLogin, 2000);
      return;
    }

    const response = await fetchToken(undefined, deviceResponse?.device_code);

    if (response.isError) {
      if (response.error == 'authorization_pending') {
        setTimeout(
          () => pollForToken(firstPoll, deviceResponse),
          deviceResponse.interval * 1000,
        );
      } else {
        onError(response.error);
      }
    } else {
      afterLogin(
        response.access_token,
        response.refresh_token,
        response.expires_in,
      );
      setDeviceResponse(undefined);
      onLogin();
    }
  };

  return (
    <View style={{ padding: 16, height: '33%', alignItems: 'center' }}>
      <DeviceAuthBody
        isLoading={isLoading}
        doLogin={doLogin}
        error={error}
        deviceResponse={deviceResponse}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  codeText: {
    fontSize: 80,
    fontWeight: 'bold',
    color: '#000000',
  },
  headerText: {
    fontSize: 40,
    margin: 20,
  },
  button: {
    height: 100,
    width: 500,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#666',
    borderRadius: 10,
  },
  buttonText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  errorText: {
    marginTop: 30,
    fontSize: 30,
  },
});
