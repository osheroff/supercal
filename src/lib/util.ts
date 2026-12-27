import AsyncStorage from '@react-native-async-storage/async-storage';
import { PluginManager } from 'sn-plugin-lib';

export let ConsoleBuffer: string[] = [];

export function log(message?: any, ...optionalParams: any[]) {
  console.log(`supercal.debug ${message}`, ...optionalParams);
  ConsoleBuffer.push(message);

  for (const p of optionalParams) {
    ConsoleBuffer.push('→ ' + JSON.stringify(p));
  }
}

export async function getPermissions() {
  if (__DEV__) {
    return true;
  } else {
    return tryGetPermissions();
  }
}

async function tryGetPermissions() {
  const permissions = [
    'plugin.permission.INTERNET',
    'plugin.permission.FILE:WRITE',
    'plugin.permission.FILE:READ',
  ];
  for (const permission of permissions) {
    const status = await PluginManager.hasPermission(permission);
    if (status == 0) {
      const request = await PluginManager.requestPermission(
        permission,
        'gimme perms',
      );
      if (request == 0) return false;
    }
  }
  return true;
}

export function generateHash(string: string) {
  let hash = 0;
  for (const char of string) {
    hash = (hash << 5) - hash + char.charCodeAt(0);
    hash |= 0; // Constrain to 32bit integer
  }
  return hash;
}

export interface APIResponseError {
  // Error code
  code: number;
  // Error message
  message: string;
}

export class APIResponse<T = any> {
  // Whether the API call succeeded
  public success: boolean = true;
  // API result. Present only when success is true; otherwise result is null and error is set.
  public result: T | null = null;
  // API error. Present only when success is false; otherwise error is null.
  public error: APIResponseError | null = null;

  constructor(result?: T | null, success: boolean = true) {
    this.result = result || null;
    this.success = success;
  }

  // Creates a successful response.
  static success<T>(result: T): APIResponse<T> {
    return new APIResponse<T>(result, true);
  }

  // Creates a failed response.
  static error<T>(error: APIResponseError): APIResponse<T> {
    const response = new APIResponse<T>(null, false);
    response.error = error;
    return response;
  }

  // Returns the result in a type-safe way.
  getResult(): T | null {
    return this.result;
  }

  // Checks whether the response succeeded and has a non-null result.
  hasResult(): this is APIResponse<T> & { result: T } {
    return this.success && this.result !== null;
  }
}
export async function getStorage<T>(key: string) {
  const json = await AsyncStorage.getItem(`sn-calendars.${key}`);
  if (json === null) return undefined;

  return JSON.parse(json) as T;
}

export async function setStorage(key: string, obj: any) {
  await AsyncStorage.setItem(`sn-calendars.${key}`, JSON.stringify(obj));
}
