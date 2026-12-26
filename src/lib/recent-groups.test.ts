import { expect, test } from "vitest";
import { addGroup, parseGroups } from "./recent-groups";

const group = (number: number, name = `Grup ${number}`) => ({
  id: `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`,
  name,
});

test("puts the last opened group first and lists it once", () => {
  const groups = [group(1), group(2)];
  expect(addGroup(groups, group(3))).toEqual([group(3), group(1), group(2)]);
  expect(addGroup(groups, group(2, "Nama baru"))).toEqual([
    group(2, "Nama baru"),
    group(1),
  ]);
});

test("keeps only the last 20 groups", () => {
  const groups = Array.from({ length: 20 }, (_, index) => group(index));
  const result = addGroup(groups, group(99));
  expect(result).toHaveLength(20);
  expect(result[0]).toEqual(group(99));
});

test("reads back what was saved and ignores damaged data", () => {
  expect(parseGroups(JSON.stringify([group(1)]))).toEqual([group(1)]);
  for (const text of [null, "", "{", "5", '[{"id":"../x","name":"a"}]']) {
    expect(parseGroups(text)).toEqual([]);
  }
});
