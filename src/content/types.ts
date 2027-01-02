export type Quote = { id: string; text: string; author: string; source: string; verified: boolean };
export type Scripture = { id: string; reference: string; text: string; translation: string };
export type Lesson = {
  id: string;
  title: string;
  body: string;
  author: string;
  source: string;
  action: string;
};
