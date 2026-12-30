import {
  Element,
  PluginCommAPI,
  PluginFileAPI,
  PluginNoteAPI,
} from 'sn-plugin-lib';
import { APIResponse } from './util';

export type KeyWord = {
  keyword: string;
  page: number;
  index: number;
};

export enum CreateNoteMode {
  NORMAL = 0,
  RECOGNITION = 1,
}

type CreateNoteParams = {
  notePath: string;
  template: string;
  mode: CreateNoteMode;
  isPortrait: boolean;
};

type InsertNotePageParams = {
  notePath: string;
  page: number;
  template: string;
};

export default {
  getCurrentFilePath: PluginCommAPI.getCurrentFilePath as () => Promise<
    APIResponse<string>
  >,

  getCurrentPageNum: PluginCommAPI.getCurrentPageNum as () => Promise<
    APIResponse<number>
  >,

  createElement: PluginCommAPI.createElement as (
    type: number,
  ) => Promise<APIResponse<Element>>,

  createNote: PluginFileAPI.createNote as (
    params: CreateNoteParams,
  ) => Promise<APIResponse<boolean>>,

  getNoteTotalPageNum: PluginFileAPI.getNoteTotalPageNum as (
    path: string,
  ) => Promise<APIResponse<number>>,

  insertElements: PluginFileAPI.insertElements as (
    notePath: string,
    page: number,
    elements: Element[],
  ) => Promise<APIResponse<boolean>>,

  insertKeyWord: PluginFileAPI.insertKeyWord as (
    notePath: string,
    page: number,
    keyword: string,
  ) => Promise<APIResponse<boolean>>,

  getKeyWords: PluginFileAPI.getKeyWords as (
    notePath: string,
    pageList: number[],
  ) => Promise<APIResponse<KeyWord[]>>,

  insertNotePage: PluginFileAPI.insertNotePage as (
    params: InsertNotePageParams,
  ) => Promise<APIResponse<boolean>>,

  openFile: PluginFileAPI.openFile as (
    path: string,
    page: number,
  ) => Promise<APIResponse<boolean>>,

  saveCurrentNote: PluginNoteAPI.saveCurrentNote as () => Promise<
    APIResponse<boolean>
  >,
};
