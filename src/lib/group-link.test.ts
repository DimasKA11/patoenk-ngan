import { expect, test } from "vitest";
import { groupPath, idRange } from "./group-link";

const id = "c6e217fa-639e-4158-9a23-97a2147c3302";

test("makes a short link that leads back to the id", () => {
  expect(groupPath(id)).toBe("/g/c6e217fa639e");
  const [first, last] = idRange("c6e217fa639e")!;
  expect(first < id && id < last).toBe(true);
});

test("accepts old links and refuses bad ones", () => {
  expect(idRange(id)).toEqual([id, id]);
  for (const link of ["", "salah", "c6e217fa", "c6e217fa639e4", "%"]) {
    expect(idRange(link)).toBeUndefined();
  }
});
