import { z } from "zod";

const savedGroups = z.array(z.object({ id: z.uuid(), name: z.string() }));
export type RecentGroup = z.infer<typeof savedGroups>[number];

const MAX_GROUPS = 20;

/** Reads the saved text. Anything damaged counts as an empty list. */
export function parseGroups(text: string | null): RecentGroup[] {
  try {
    return savedGroups.parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}

/** Puts a group at the top of the list, without listing it twice. */
export function addGroup(groups: RecentGroup[], group: RecentGroup) {
  const others = groups.filter((item) => item.id !== group.id);
  return [group, ...others].slice(0, MAX_GROUPS);
}
