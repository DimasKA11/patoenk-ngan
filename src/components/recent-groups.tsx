"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { groupPath } from "@/lib/group-link";
import { addGroup, parseGroups, type RecentGroup } from "@/lib/recent-groups";

// The list stays in this browser, so the server never knows who opened what.
const KEY = "recent-groups";

/** The saved list as text, or null if there is none. */
function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    // Some browsers block storage. Then there is simply no list.
    return null;
  }
}

/** Tells React when another tab changes the list. */
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** Adds the opened group to the list. Shows nothing. */
export function RememberGroup({ id, name }: RecentGroup) {
  useEffect(() => {
    const groups = addGroup(parseGroups(read()), { id, name });
    try {
      localStorage.setItem(KEY, JSON.stringify(groups));
    } catch {
      // Storage is blocked or full. The group page works without it.
    }
  }, [id, name]);
  return null;
}

/** Links to the groups that were opened before in this browser. */
export function RecentGroups() {
  const groups = parseGroups(useSyncExternalStore(subscribe, read, () => null));
  if (groups.length === 0) return null;

  return (
    <section className="receipt">
      <h2 className="receipt-title">Grup yang pernah dibuka</h2>
      <ul className="receipt-rows">
        {groups.map((group) => (
          <li key={group.id}>
            <Link
              href={groupPath(group.id)}
              className="flex justify-between gap-4 py-3 font-semibold underline-offset-4 hover:underline"
            >
              {group.name}
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-gray-600">
        Daftar ini hanya tersimpan di browser ini.
      </p>
    </section>
  );
}
