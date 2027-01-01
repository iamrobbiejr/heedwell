import type { SpeechSupport } from './speech';

/** The browser preview has no on-device speech recognition. */
export const speechSupport = async (): Promise<SpeechSupport> => ({ status: 'unsupported' });
export const downloadSpeechModel = async (_locale: string) => false;
export const transcribe = async (_fileUri: string, _locale: string): Promise<string> => {
  throw new Error('Not available in the browser');
};
