export type Quote = {
  id: string;
  text: string;
  /** What the quote may be saying, in our own words. */
  meaning: string;
  author: string;
  source: string;
  verified: boolean;
};
export type Word = {
  id: string;
  word: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
};
export type Scripture = { id: string; reference: string; text: string; translation: string };
export type Lesson = {
  id: string;
  title: string;
  body: string;
  author: string;
  source: string;
  action: string;
};
