import * as Contacts from 'expo-contacts';
import { normalizeIndianPhone } from '../utils/phone';
import { requestContactsPermission } from '../utils/permissions';

export interface NormalizedContact {
  id: string;
  name: string;
  phone: string;
}

export async function fetchNormalizedIndianContacts(): Promise<NormalizedContact[]> {
  const permission = await requestContactsPermission();
  if (!permission.granted) {
    throw new Error(
      permission.canAskAgain
        ? 'Contacts permission is required to pick customers'
        : 'CONTACTS_PERMISSION_DENIED_PERMANENTLY'
    );
  }

  const { data } = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers]
  });

  const results: NormalizedContact[] = [];
  const seenPhones = new Set<string>();

  for (const contact of data) {
    const name = contact.name?.trim();
    if (!name || !contact.phoneNumbers?.length) {
      continue;
    }

    for (const phoneEntry of contact.phoneNumbers) {
      const normalized = phoneEntry.number
        ? normalizeIndianPhone(phoneEntry.number)
        : null;
      if (!normalized || seenPhones.has(normalized)) {
        continue;
      }
      seenPhones.add(normalized);
      results.push({
        id: `${contact.id ?? normalized}-${normalized}`,
        name,
        phone: normalized
      });
    }
  }

  results.sort((a, b) => a.name.localeCompare(b.name));
  return results;
}
