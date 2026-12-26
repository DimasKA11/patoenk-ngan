import { z } from "zod";

/**
 * The address of a group. It holds only the first 12 characters of the id, so
 * the link stays short. That is still 281 trillion options, too many to guess.
 */
export function groupPath(groupId: string) {
  return `/g/${groupId.replace("-", "").slice(0, 12)}`;
}

/** The first and last id that a link can mean, or undefined for a bad link. */
export function idRange(link: string) {
  // Links from before they were short hold the whole id. They keep working.
  if (z.uuid().safeParse(link).success) return [link, link];

  const parts = link.match(/^([0-9a-f]{8})([0-9a-f]{4})$/);
  if (!parts) return undefined;
  const start = `${parts[1]}-${parts[2]}`;
  return [
    `${start}-0000-0000-000000000000`,
    `${start}-ffff-ffff-ffffffffffff`,
  ];
}
