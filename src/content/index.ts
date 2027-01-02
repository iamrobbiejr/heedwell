import lessonsJson from './lessons.json';
import quotesJson from './quotes.json';
import scripturesJson from './scriptures.json';
import type { Lesson, Quote, Scripture, Word } from './types';
import wordsJson from './words.json';

export type { Lesson, Quote, Scripture, Word };

export const quotes: Quote[] = quotesJson;
export const scriptures: Scripture[] = scripturesJson;
export const lessons: Lesson[] = lessonsJson;
export const words: Word[] = wordsJson;
