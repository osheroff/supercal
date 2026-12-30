import RNFS from 'react-native-fs';
import { Element, PluginCommAPI, PluginFileAPI, TextBox } from 'sn-plugin-lib';

import { format, parse, startOfDay } from 'date-fns';
import { CalendarDay } from '../model/Calendar';
import { eventStartAndEnd } from '../model/Event';
import { getDimensions } from './dimensions';
import { installDayTemplate, installFonts } from './staticFiles';
import SupernoteAPI, { CreateNoteMode, KeyWord } from './supernoteAPI';
import { APIResponse, log } from './util';

const RENDER_AHEAD_DAYS = 5;

const TYPE_TEXT = 500;

enum TextAlign {
  Left = 0,
  Center = 1,
  Right = 2,
}

const NOTEBOOK = '/storage/emulated/0/Note/SuperCal.note';

type DatePage = {
  date: Date;
  page: number;
};

export type Notebook = {
  path: string;
  lastOpenedPage: number | null;
  lastOpenedPath: string | null;
  pageCount?: number;
  keyWords?: KeyWord[];
  datePages?: DatePage[];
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

function dateFromKeyword(keyword: string) {
  const matches = keyword.match(/📅 (\d+\-\d+-\d+)/);
  if (matches == null) {
    return null;
  }

  return startOfDay(parse(matches[1], 'yyyy-MM-dd', new Date()));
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
      const res = await SupernoteAPI.getKeyWords(notebook.path, allPages);
      notebook.keyWords = assertResult(res, 'getKeyWords');
    }
  }
  return notebook.keyWords;
}

async function getDatePages(notebook: Notebook) {
  if (notebook.datePages !== undefined) {
    return notebook.datePages;
  }

  const keywords = await getKeyWords(notebook);

  const datePages = keywords
    .map(k => {
      const date = dateFromKeyword(k.keyword);
      if (!date) {
        return null;
      }
      return { date, page: k.page };
    })
    .filter(p => p != null);

  notebook.datePages = datePages;
  return datePages;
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

async function createHeaderElement(
  value: string,
  props: Partial<TextBox> & { top: number; fontSize: number },
) {
  const element = assertResult(await SupernoteAPI.createElement(TYPE_TEXT));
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

async function createEventElement(
  value: string,
  props: Partial<TextBox> & { top: number; left: number; fontSize: number },
) {
  const element = assertResult(await SupernoteAPI.createElement(TYPE_TEXT));

  element.textBox = {
    fontPath: null,
    textRect: {
      left: props.left,
      right: props.left + value.length * props.fontSize,
      top: props.top,
      bottom: props.top + props.fontSize,
    },
    textAlign: TextAlign.Left,
    textBold: 0,
    textItalics: 0,
    textContentFull: value,
    textDigestData: null,
    textEditable: 0,
    textFrameStyle: 0,
    textFrameWidthType: 1,
    ...props,
  };
  return element;
}

async function createStaticElements(
  notebook: Notebook,
  day: CalendarDay,
  page: number,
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

  const res = await SupernoteAPI.insertElements(notebook.path, page, elements);
  assertResult(res);
}

async function createEventElements(
  notebook: Notebook,
  day: CalendarDay,
  page: number,
) {
  const fontMap = await installFonts();

  let yOffset = 182;
  let fontSize = 36;

  const targetElements: Element[] = [];
  for (const e of day.events) {
    const timeString = eventStartAndEnd(e);

    const el1 = await createEventElement(timeString, {
      top: yOffset,
      left: 120,
      fontSize,
      fontPath: fontMap['roboto'],
    });

    const el2 = await createEventElement(e.summary, {
      top: yOffset,
      left: 440,
      fontSize,
    });

    targetElements.push(el1);
    targetElements.push(el2);

    yOffset += 60;
  }

  await SupernoteAPI.insertElements(notebook.path, page, targetElements);
}

async function createDayPage(notebook: Notebook, day: CalendarDay) {
  const template = await installDayTemplate();
  const datePages = notebook.datePages ?? [];

  let page = 1;
  let targetIndex = datePages.length;
  for (; targetIndex > 0; targetIndex--) {
    if (day.date > datePages[targetIndex - 1].date) {
      page = datePages[targetIndex - 1].page + 1;
      break;
    }
  }

  const res = await SupernoteAPI.insertNotePage({
    notePath: notebook.path,
    page,
    template,
  });

  assertResult(res, 'insertNotePage');
  await createStaticElements(notebook, day, page);

  assertResult(
    await SupernoteAPI.insertKeyWord(
      notebook.path,
      page,
      keywordForDate(day.date),
    ),
  );

  notebook.datePages?.splice(page, 0, { date: day.date, page });

  await createEventElements(notebook, day, page);

  return page;
}

async function renderDay(notebook: Notebook, day: CalendarDay) {
  const datePages = await getDatePages(notebook);

  const existingPage = datePages.find(
    p => p.date.getTime() == day.date.getTime(),
  );

  if (existingPage) {
    log(`found page for ${day.date} on page ${existingPage}`);
    return existingPage.page;
  } else {
    log(`creating page for ${day.date}`);
    return await createDayPage(notebook, day);
  }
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

export async function jumpToDay(day: CalendarDay) {
  try {
    const notebook = await ensureNotebook(NOTEBOOK);

    const page = await renderDay(notebook, day);

    assertResult(await SupernoteAPI.openFile(notebook.path, page));

    return notebook;
  } catch (err) {
    log('error rendering notebook', err);
    return undefined;
  }
}
