import * as Haptics from 'expo-haptics';

/** Always alongside something visible, because many phones have vibration off. */
const quietly = (feedback: Promise<void>) => void feedback.catch(() => {});

export const haptics = {
  tap: () => quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  saved: () => quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
