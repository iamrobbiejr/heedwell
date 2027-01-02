import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  lessons,
  quotes,
  scriptures,
  words,
  type Lesson,
  type Quote,
  type Scripture,
  type Word,
} from '@/content';

import { addDays, msUntilMidnight } from './dates';
import { getPicks } from './store';

const ids = {
  quotes: quotes.map((quote) => quote.id),
  words: words.map((word) => word.id),
  scriptures: scriptures.map((scripture) => scripture.id),
  lessons: lessons.map((lesson) => lesson.id),
};

export type Picks = { quote: Quote; word: Word; scripture: Scripture; lesson: Lesson };

type State = { now: Date; picks: Picks | null; failed: boolean };

/** `dayOffset` moves the date forward. Only the development date switcher sets it. */
function currentDate(dayOffset: number) {
  return dayOffset === 0 ? new Date() : addDays(new Date(), dayOffset);
}

/** Checks on opening, on returning to the app, and at local midnight while it is open. */
export function usePicks(dayOffset = 0) {
  const db = useSQLiteContext();
  const latestRequest = useRef(0);
  const [state, setState] = useState<State>(() => ({
    now: currentDate(dayOffset),
    picks: null,
    failed: false,
  }));

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    const now = currentDate(dayOffset);
    try {
      const picked = await getPicks(db, now, ids);
      if (request !== latestRequest.current) return;
      setState({
        now,
        failed: false,
        picks: {
          quote: quotes.find((quote) => quote.id === picked.quoteId)!,
          word: words.find((word) => word.id === picked.wordId)!,
          scripture: scriptures.find((scripture) => scripture.id === picked.scriptureId)!,
          lesson: lessons.find((lesson) => lesson.id === picked.lessonId)!,
        },
      });
    } catch (error) {
      console.error('Could not load the picks', error);
      if (request === latestRequest.current) setState({ now, picks: null, failed: true });
    }
  }, [db, dayOffset]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refreshAndWaitForMidnight = () => {
      clearTimeout(timer);
      void refresh();
      // A second late, so a timer that fires early cannot land on the old day.
      timer = setTimeout(refreshAndWaitForMidnight, msUntilMidnight(new Date()) + 1000);
    };

    refreshAndWaitForMidnight();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') refreshAndWaitForMidnight();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
      latestRequest.current += 1;
    };
  }, [refresh]);

  return { ...state, refresh };
}
