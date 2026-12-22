import { createContext, useCallback, useRef, useState } from 'react';
import * as Keychain from 'react-native-keychain';
import { log } from './util';

const keychainOptions = { service: 'com.sn_calendar_homescreen' };

export type FetchFunction = (
  input: string | URL | Request,
  init: RequestInit,
) => Promise<Response>;

export type TokenProps = {
  afterLogin: (
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ) => void;
  logout: () => void;
  initCredentials: () => Promise<string | undefined>;
  initTokenExchange: () => Promise<string | undefined>;
  fetchWithRefresh: FetchFunction;
  loggedIn: boolean;
};

export type TokenResponse = {
  isError: false;
  access_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
  refresh_token: string;
};

export type DeviceCodeResponse = {
  isError: false;
  device_code: string;
  expires_in: number;
  interval: number;
  user_code: string;
  verification_url: string;
};

export type ErrorResponse = {
  isError: true;
  status: number;
  error: string;
};

const GOOGLE_OAUTH_APP_GUID = '234957463934-mlvh9qf06lrnad6taj1g0csuo5u3j7br';
const config = {
  issuer: 'https://accounts.google.com',
  clientId: `${GOOGLE_OAUTH_APP_GUID}.apps.googleusercontent.com`,
  clientSecret: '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',
  scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
};

export async function fetchToken(token?: string, deviceCode?: string) {
  if (!token && !deviceCode) {
    return {
      isError: true,
      status: -1,
      error: 'please specify a refreshToken or deviceCode',
    } as ErrorResponse;
  }

  const grantType = token
    ? 'refresh_token'
    : 'urn:ietf:params:oauth:grant-type:device_code';

  let body: any = {
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: grantType,
  };

  if (deviceCode) {
    body.device_code = deviceCode;
  }
  if (token) {
    body.refresh_token = token;
  }

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const responseBody = await resp.json();
  if (resp.status == 200) {
    return {
      isError: false,
      ...responseBody,
    } as TokenResponse;
  } else {
    return {
      isError: true,
      status: resp.status,
      error: responseBody.error,
    } as ErrorResponse;
  }
}

export async function fetchDeviceCode() {
  const result = await fetch('https://oauth2.googleapis.com/device/code', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: config.clientId,
      scope: config.scopes.join(','),
    }),
  });

  const json = await result.json();
  if (result.status == 200) {
    return { isError: false, ...json } as ErrorResponse;
  } else {
    return { isError: true, ...json } as DeviceCodeResponse;
  }
}

var refreshToken: string | undefined;
var accessToken: string | undefined;
var tokenExchange: Promise<TokenResponse | ErrorResponse> | undefined;

type TokenStateProps = {
  loggedIn: boolean;
  setLoggedIn: (l: boolean) => void;
};

export function useTokenState({
  loggedIn,
  setLoggedIn,
}: TokenStateProps): TokenProps {
  async function exchangeRefreshToken() {
    if (refreshToken === undefined) {
      log('no refreshToken yet, bailing');
    }

    if (tokenExchange === undefined) {
      tokenExchange = fetchToken(refreshToken);
    }

    log(`awaiting refresh token`, refreshToken);
    const tokenResponse = await tokenExchange;
    tokenExchange = undefined;

    if (!tokenResponse.isError) {
      log(`received access token`);
      accessToken = tokenResponse.access_token;
      return tokenResponse.access_token;
    } else {
      log(`error refreshing access token: ${tokenResponse.error}`);
      refreshToken = undefined;
      accessToken = undefined;
      return undefined;
    }
  }

  async function fetchWithRefresh(
    input: string | URL | Request,
    init: RequestInit,
  ): Promise<Response> {
    if (refreshToken === undefined) {
      return new Response();
    }

    if (accessToken === undefined) {
      await exchangeRefreshToken();
    }

    let headers = {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${accessToken}`,
    };

    const resp = await fetch(input, { ...init, headers });
    log(`fetched ${input}`, resp.status);

    if (resp.status == 401 && refreshToken) {
      const token = await exchangeRefreshToken();

      if (token !== undefined) {
        headers['Authorization'] = `Bearer ${token}`;
        return fetch(input, { ...init, headers });
      }
    }
    return resp;
  }

  async function initCredentials() {
    let storedToken: string | null = null;

    try {
      const credentials = await Keychain.getGenericPassword({
        ...keychainOptions,
      });
      if (credentials) {
        log('fetched refresh token out of keychain', credentials.password);
        storedToken = credentials.password;
      }
    } catch (error) {
      if (localStorage) {
        storedToken = localStorage.getItem('sn-calendar-refresh-token');
        log('fetched refresh token out of localStorage');
      }
    }

    if (storedToken) {
      refreshToken = storedToken;
    }

    setLoggedIn(!!refreshToken);
    return refreshToken;
  }

  async function initTokenExchange() {
    if (accessToken) {
      return accessToken;
    }

    accessToken = await exchangeRefreshToken();
    return accessToken;
  }

  function persistRefreshToken(token: string | undefined) {
    try {
      Keychain.setGenericPassword('session', token ?? '', {
        ...keychainOptions,
      });
    } catch (err) {
      console.log(err);
      localStorage.setItem('sn-calendar-refresh-token', token ?? '');
    }
  }
  function afterLogin(access: string, refresh: string, expiresIn: number) {
    accessToken = access;
    refreshToken = refresh;
    setLoggedIn(true);
    persistRefreshToken(refreshToken);
  }

  function logout() {
    accessToken = undefined;
    refreshToken = undefined;
    persistRefreshToken(undefined);
    setLoggedIn(false);
  }

  return {
    initCredentials,
    initTokenExchange,
    afterLogin,
    logout,
    fetchWithRefresh,
    loggedIn,
  };
}

export const TokenContext = createContext<TokenProps>({
  afterLogin: () => {},
  logout: () => {},
  initCredentials: async () => {},
  initTokenExchange: async () => {},
  fetchWithRefresh: async (input: string | URL | Request, init: RequestInit) =>
    new Response(),
  loggedIn: false,
});
