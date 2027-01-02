import type { Picked } from './contacts';

/** The browser preview has no contact list. */
export const pickContact = async (): Promise<Picked> => ({ status: 'denied' });
