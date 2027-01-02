import {
  authenticateAsync,
  getEnrolledLevelAsync,
  SecurityLevel,
} from 'expo-local-authentication';

/** Whether the phone has a fingerprint, face or PIN to lock with. */
export const canLock = async () => (await getEnrolledLevelAsync()) !== SecurityLevel.NONE;

/** Fingerprint or face, with the phone's own PIN as the way back in. */
export async function unlock() {
  // Someone who removes their PIN must not lose what they saved.
  if (!(await canLock())) return true;
  return (await authenticateAsync({ promptMessage: 'Unlock Heedwell' })).success;
}
