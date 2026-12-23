import AsyncStorage from '@react-native-async-storage/async-storage';
import { PluginCommAPI, PluginFileAPI } from 'sn-plugin-lib';
import { APIResponse, getPermissions, log } from './util';

type Dimensions = {
  width: number;
  height: number;
};

let dimensions: Dimensions | undefined = undefined;
let dimensionsFetched = false;

export async function getDimensions(allowPermissionsPrompt: boolean) {
  if (dimensionsFetched) {
    return dimensions;
  }

  if (__DEV__) {
    return { width: 1404, height: 1872 };
  }

  if (!allowPermissionsPrompt) {
    log('getDimensions: no prompt permissions yet');
    return undefined;
  }

  const json = await AsyncStorage.getItem('sn-calendars.dimensions');
  if (json !== null) {
    dimensions = JSON.parse(json) as Dimensions;
    dimensionsFetched = true;
    return dimensions;
  }

  try {
    await getPermissions();
  } catch (err) {
    log(err);
    return;
  }

  const pathResponse =
    (await PluginCommAPI.getCurrentFilePath()) as APIResponse<string>;
  if (!pathResponse.success) {
    log(pathResponse.error?.message);
    return dimensions;
  }

  const currentFile = pathResponse.result as string;

  const pageSize = (await PluginFileAPI.getPageSize(
    currentFile,
    0,
  )) as APIResponse<Dimensions>;
  if (!(pathResponse.success && pageSize.result)) {
    log(pathResponse.error?.message);
    return dimensions;
  }

  dimensions = pageSize.result;
  dimensionsFetched = true;

  await AsyncStorage.setItem(
    'sn-calendars.dimensions',
    JSON.stringify(dimensions),
  );

  return dimensions;
}
