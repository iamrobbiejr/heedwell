import { Contact, ContactField, requestPermissionsAsync } from 'expo-contacts';

export type Picked =
  | { status: 'picked'; name: string; phone: string }
  | { status: 'cancelled' }
  | { status: 'denied' };

/** Opens the phone's own contact list and reads only the person chosen. */
export async function pickContact(): Promise<Picked> {
  // Android needs this to read the phone number of the chosen person.
  if (!(await requestPermissionsAsync()).granted) return { status: 'denied' };
  const contact = await Contact.presentPicker();
  if (!contact) return { status: 'cancelled' };
  const details = await contact.getDetails([ContactField.FULL_NAME, ContactField.PHONES]);
  return {
    status: 'picked',
    name: details.fullName ?? '',
    phone: details.phones?.find(({ number }) => number)?.number ?? '',
  };
}
