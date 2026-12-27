import { Image } from 'react-native';
import RNFS from 'react-native-fs';
import { log } from './util';

const TEMPLATE_PATH = '/storage/emulated/0/MyStyle';
const DAY_TEMPLATE = 'day_template.png';

async function ensureTemplatePath() {
  await RNFS.mkdir(TEMPLATE_PATH);
}

async function copyTemplateFromBundle(filename: string) {
  await ensureTemplatePath();
  const dest = TEMPLATE_PATH + '/' + filename;
  await RNFS.copyFileAssets(filename, dest);
  return dest;
}

export async function installDayTemplate() {
  const dayTemplatePath = `${TEMPLATE_PATH}/${DAY_TEMPLATE}`;
  const exists = await RNFS.exists(dayTemplatePath);
  if (exists) return dayTemplatePath;

  const template = require('../../assets/day_template.png');
  const resolved = Image.resolveAssetSource(template);
  await RNFS.copyFile(resolved.uri.replace('file://', ''), dayTemplatePath);

  return dayTemplatePath;
}
