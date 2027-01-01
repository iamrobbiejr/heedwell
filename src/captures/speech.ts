import { ExpoSpeechRecognitionModule as Speech } from 'expo-speech-recognition';
import { Platform } from 'react-native';

import { matchLocale } from './locale';

export type SpeechSupport =
  | { status: 'ready'; locale: string }
  /** The phone can do it once its language pack is downloaded. Android only. */
  | { status: 'downloadable'; locale: string }
  | { status: 'unsupported' };

/** On-device only. Recordings are never sent to a speech service. */
export async function speechSupport(): Promise<SpeechSupport> {
  if (!Speech.supportsOnDeviceRecognition()) return { status: 'unsupported' };

  const wanted = Intl.DateTimeFormat().resolvedOptions().locale;
  const { locales, installedLocales } = await Speech.getSupportedLocales({});
  const installed = matchLocale(wanted, Platform.OS === 'android' ? installedLocales : locales);
  if (installed) return { status: 'ready', locale: installed };

  const supported = Platform.OS === 'android' && matchLocale(wanted, locales);
  return supported ? { status: 'downloadable', locale: supported } : { status: 'unsupported' };
}

/** Returns true once the pack is ready. Android may finish the download later. */
export async function downloadSpeechModel(locale: string) {
  const { status } = await Speech.androidTriggerOfflineModelDownload({ locale });
  return status === 'download_success';
}

const TIMEOUT_MS = 2 * 60 * 1000;

/** Resolves with the words, or an empty string if there was no speech. */
export function transcribe(fileUri: string, locale: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const finals: string[] = [];
    let partial = '';
    let failure: Error | undefined;

    const finish = () => {
      clearTimeout(timer);
      subscriptions.forEach((subscription) => subscription.remove());
      if (failure) reject(failure);
      else resolve([...finals, partial].join(' ').replace(/\s+/g, ' ').trim());
    };
    const timer = setTimeout(() => {
      failure = new Error('Transcription took too long');
      Speech.abort();
      finish();
    }, TIMEOUT_MS);

    const subscriptions = [
      Speech.addListener('result', (event) => {
        const words = event.results[0]?.transcript ?? '';
        if (event.isFinal) {
          finals.push(words);
          partial = '';
        } else {
          partial = words;
        }
      }),
      Speech.addListener('error', (event) => {
        if (event.error !== 'no-speech' && event.error !== 'speech-timeout') {
          failure = new Error(`${event.error}: ${event.message}`);
        }
      }),
      Speech.addListener('end', finish),
    ];

    try {
      Speech.start({
        lang: locale,
        interimResults: true,
        addsPunctuation: true,
        requiresOnDeviceRecognition: true,
        audioSource: { uri: fileUri, audioChannels: 1, sampleRate: 16000 },
      });
    } catch (error) {
      failure = error instanceof Error ? error : new Error(String(error));
      finish();
    }
  });
}
