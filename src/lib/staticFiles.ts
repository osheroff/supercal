import { Image, ImageResolvedAssetSource } from 'react-native';
import RNFS from 'react-native-fs';
import { log } from './util';

const TEMPLATE_PATH = '/storage/emulated/0/MyStyle';
const FONT_PATH = '/storage/emulated/0/MyStyle/Fonts';
const DAY_TEMPLATE = 'day_template.png';

export async function installDayTemplate() {
  const dayTemplatePath = `${TEMPLATE_PATH}/${DAY_TEMPLATE}`;
  const exists = await RNFS.exists(dayTemplatePath);
  if (exists) return dayTemplatePath;

  const template = require('../../assets/day_template.png');
  const resolved = Image.resolveAssetSource(template);
  await RNFS.copyFile(resolved.uri.replace('file://', ''), dayTemplatePath);

  return dayTemplatePath;
}

var fontMap: Record<string, string> = {};

async function installFont(resolved: ImageResolvedAssetSource, name: string) {
  const fontPath = FONT_PATH + '/' + name;

  const exists = await RNFS.exists(fontPath);

  const path = resolved.uri.replace('file://', '');

  if (!exists) {
    await RNFS.copyFile(path, fontPath);
  }
  return fontPath;
}

export async function installFonts() {
  if (Object.keys(fontMap).length > 0) {
    return fontMap;
  }

  await RNFS.mkdir(FONT_PATH);

  const resolved = Image.resolveAssetSource(
    require(`../../assets/RobotoMono-Light.ttf`),
  );
  const fontPath = await installFont(resolved, 'roboto-mono.ttf');
  fontMap['roboto'] = fontPath;

  return fontMap;
}
