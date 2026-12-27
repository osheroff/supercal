import RNFS from 'react-native-fs';
import { Element, PluginCommAPI, PluginFileAPI, TextBox } from 'sn-plugin-lib';

import { format } from 'date-fns';
import { CalendarDay } from '../model/Calendar';
import { getDimensions } from './dimensions';
import SupernoteAPI, { CreateNoteMode, KeyWord } from './supernoteAPI';
import { installDayTemplate } from './templates';
import { APIResponse, log } from './util';

const TYPE_TEXT = 500;

enum TextAlign {
  Left = 0,
  Center = 1,
  Right = 2,
}

const NOTEBOOK = '/storage/emulated/0/Note/SuperCal.note';

export type Notebook = {
  path: string;
  lastOpenedPage: number | null;
  lastOpenedPath: string | null;
  pageCount?: number;
  keyWords?: KeyWord[];
};

function assertResult<T>(res: APIResponse<T>, name?: string): T {
  if (!res.success || res.result == null) {
    throw new Error(res.error?.message ?? `${name ?? ''} call failed`);
  }
  return res.result;
}

const KEYWORD_DATE_FORMAT = 'yyyy-MM-dd';

function keywordForDate(date: Date) {
  return '📅 ' + format(date, KEYWORD_DATE_FORMAT);
}

async function getPageCount(notebook: Notebook) {
  if (notebook.pageCount === undefined) {
    const res = await SupernoteAPI.getNoteTotalPageNum(notebook.path);
    notebook.pageCount = assertResult(res, 'getPageCount');
  }

  return notebook.pageCount;
}

async function getKeyWords(notebook: Notebook) {
  if (notebook.keyWords === undefined) {
    const pageCount = await getPageCount(notebook);
    if (pageCount == 0) {
      notebook.keyWords = [];
    } else {
      const allPages = [...Array(pageCount).keys()];
      log('allPages', allPages);
      const res = await SupernoteAPI.getKeyWords(notebook.path, allPages);
      notebook.keyWords = assertResult(res, 'getKeyWords');
    }
  }
  return notebook.keyWords;
}

async function blankTemplate() {
  const templates = await PluginCommAPI.getNoteSystemTemplates();

  if (templates === undefined || templates === null || templates.length == 0) {
    throw new Error("couldn't get templates!");
  }

  return templates ?? [];
}

async function createFile(path: string) {
  const res = await SupernoteAPI.createNote({
    notePath: path,
    template: 'style_white',
    mode: CreateNoteMode.NORMAL,
    isPortrait: true,
  });

  assertResult(res, 'createFile');
}

async function createTextElement() {
  const createRes = (await PluginCommAPI.createElement(
    TYPE_TEXT,
  )) as APIResponse<Element>;
  if (!createRes.success || !createRes.result) {
    throw new Error(createRes.error?.message ?? 'createElement call failed');
  }

  return createRes.result;
}

async function createHeaderElement(
  value: string,
  props: Partial<TextBox> & { top: number; fontSize: number },
) {
  const element = await createTextElement();
  const dimensions = await getDimensions(true);

  if (dimensions == undefined) throw new Error('no dimensions!');

  element.textBox = {
    fontPath: null,
    textRect: {
      left: 0,
      right: dimensions.width,
      top: props.top,
      bottom: props.top + props.fontSize,
    },
    textAlign: TextAlign.Center,
    textBold: 1,
    textItalics: 0,
    textContentFull: value,
    textDigestData: null,
    textEditable: 0,
    textFrameStyle: 0,
    textFrameWidthType: 0,
    ...props,
  };
  return element;
}

async function createStaticElements(
  notebook: Notebook,
  day: CalendarDay,
  page: 0,
) {
  const dimensions = await getDimensions(true);
  if (!dimensions) {
    throw new Error('no dimensions!');
  }
  const elements: Element[] = [];
  const dateString = format(day.date, 'PPPP');
  elements.push(
    await createHeaderElement(dateString, {
      top: 80,
      fontSize: 68,
    }),
  );

  elements.push(
    await createHeaderElement('Todos', {
      top: 838,
      fontSize: 68,
    }),
  );

  const res = (await PluginFileAPI.insertElements(
    notebook.path,
    page,
    elements,
  )) as APIResponse<boolean>;

  if (!res.success) {
    throw new Error(res.error?.message ?? 'insertElements call failed');
  }

  return res.result;
}

async function findDayPage(
  notebook: Notebook,
  day: CalendarDay,
): Promise<number | null> {
  const keywords = await getKeyWords(notebook);
  log('keywords', keywords);

  return (
    keywords.find(keyword => {
      keyword.keyword == keywordForDate(day.date);
    })?.page ?? null
  );
}

async function createDayPage(notebook: Notebook, day: CalendarDay) {
  const template = await installDayTemplate();

  const exists = false; // findPageForDay
  const pageNumber = 0; // findNextPageInsert

  const res = await SupernoteAPI.insertNotePage({
    notePath: notebook.path,
    page: pageNumber,
    template,
  });

  assertResult(res, 'insertNotePage');
  await createStaticElements(notebook, day, pageNumber);

  assertResult(
    await SupernoteAPI.insertKeyWord(
      notebook.path,
      pageNumber,
      keywordForDate(day.date),
    ),
  );

  return pageNumber;
}

export async function ensureNotebook(path: string): Promise<Notebook> {
  const lastOpenedPath = assertResult(await SupernoteAPI.getCurrentFilePath());
  const lastOpenedPage = assertResult(await SupernoteAPI.getCurrentPageNum());

  const fileExists = await RNFS.exists(path);
  let pageCount: number | undefined = undefined;

  log('lastOpenedPath', lastOpenedPath);

  if (!fileExists) {
    await createFile(path);
    pageCount = 0;
  } else if (lastOpenedPath == path) {
    // todo: resolve symlinks or try to open it to match how the supernote expects?
    assertResult(await SupernoteAPI.saveCurrentNote());
  }

  return {
    path,
    lastOpenedPath,
    lastOpenedPage,
    pageCount,
  };
}

export async function renderNotebook(
  days: CalendarDay[],
): Promise<Notebook | undefined> {
  try {
    const notebook = await ensureNotebook(NOTEBOOK);
    await createDayPage(notebook, days[0]);

    assertResult(await SupernoteAPI.openFile(notebook.path, 0));

    return notebook;
  } catch (err) {
    log('error rendering notebook', err);
    return undefined;
  }
}
