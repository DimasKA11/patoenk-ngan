import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

// The random id is also the group's link: whoever has it can open the group.
export const groups = pgTable("groups", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const members = pgTable(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (table) => [unique().on(table.groupId, table.name)],
);

// All amounts are whole rupiah.
export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    description: text("description").notNull(),
    amount: integer("amount").notNull(),
    paidBy: uuid("paid_by")
      .notNull()
      .references(() => members.id),
    createdAt: createdAt(),
  },
  (table) => [index().on(table.groupId)],
);

// Who shares an expense: one row per person.
export const expenseShares = pgTable(
  "expense_shares",
  {
    expenseId: uuid("expense_id")
      .notNull()
      .references(() => expenses.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id),
    // Equal split: 1 each. By order: the price of what this person ordered.
    weight: integer("weight").notNull().default(1),
  },
  (table) => [primaryKey({ columns: [table.expenseId, table.memberId] })],
);

// A debt that was marked as paid.
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    from: uuid("from_member")
      .notNull()
      .references(() => members.id),
    to: uuid("to_member")
      .notNull()
      .references(() => members.id),
    amount: integer("amount").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index().on(table.groupId)],
);
