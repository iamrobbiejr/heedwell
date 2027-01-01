import lessonsJson from './lessons.json';
import quotesJson from './quotes.json';
import scripturesJson from './scriptures.json';
import type { Lesson, Quote, Scripture } from './types';

export type { Lesson, Quote, Scripture };

export const quotes: Quote[] = quotesJson;
export const scriptures: Scripture[] = scripturesJson;
export const lessons: Lesson[] = lessonsJson;
