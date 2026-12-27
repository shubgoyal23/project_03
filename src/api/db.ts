import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import {
  pgTable,
  serial,
  text,
  numeric,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";
import { count, getTableColumns, desc, eq } from "drizzle-orm";

export const requests = pgTable("requests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  budget: numeric("budget", { precision: 10, scale: 2 }).notNull(),
  city: text("city").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(),
  requestId: integer("request_id")
    .notNull()
    .references(() => requests.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
});

export async function connect(path?: string, seed = false) {
  const client = new PGlite(path);
  await client.exec(`
 CREATE TABLE IF NOT EXISTS requests (
 id serial PRIMARY KEY,title text NOT NULL,category text NOT NULL,budget numeric(10,2) NOT NULL CHECK(budget>0),
 city text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS quotes (
 id serial PRIMARY KEY,request_id integer NOT NULL REFERENCES requests(id),amount numeric(10,2) NOT NULL CHECK(amount>0));
 ALTER TABLE quotes ADD COLUMN IF NOT EXISTS provider text;
 UPDATE quotes SET provider=(ARRAY['Oasis Services','Palm Works','Dune Home Care','Pearl Services','Falcon Works'])[1+(id-1)%5] WHERE provider IS NULL;
 ALTER TABLE quotes ALTER COLUMN provider SET NOT NULL;
 CREATE INDEX IF NOT EXISTS quotes_request ON quotes(request_id);`);
  const db = drizzle(client);
  if (seed && !(await db.select().from(requests).limit(1)).length) {
    const samples: [string, string, string, number, number, number][] = [
      ["Custom wooden bookshelf", "Carpentry", "Ajman", 1800, 1, 3100],
      ["Kitchen sink repair", "Plumbing", "Dubai", 350, 0, 1640],
      ["Install ceiling lights", "Electrical", "Sharjah", 800, 2, 530],
      ["Move a two-bedroom apartment", "Moving", "Abu Dhabi", 2500, 5, 245],
      ["Deep cleaning for villa", "Cleaning", "Dubai", 1200, 4, 83],
      ["Interior painting for apartment", "Painting", "Dubai", 3500, 3, 12],
    ];
    await db.transaction(async (tx) => {
      for (const [title, category, city, budget, n, minutes] of samples) {
        const [row] = await tx
          .insert(requests)
          .values({
            title,
            category,
            city,
            budget: String(budget),
            createdAt: new Date(Date.now() - minutes * 60000),
          })
          .returning();
        if (n)
          await tx.insert(quotes).values(
            Array.from({ length: n }, (_, i) => ({
              requestId: row.id,
              provider: [
                "Oasis Services",
                "Palm Works",
                "Dune Home Care",
                "Pearl Services",
                "Falcon Works",
              ][i],
              amount: String(budget - 25 * i),
            })),
          );
      }
    });
  }
  return { client, db };
}
export type Database = Awaited<ReturnType<typeof connect>>["db"];
export function list(db: Database, category?: string) {
  return db
    .select({ ...getTableColumns(requests), quoteCount: count(quotes.id) })
    .from(requests)
    .leftJoin(quotes, eq(requests.id, quotes.requestId))
    .where(category ? eq(requests.category, category) : undefined)
    .groupBy(requests.id)
    .orderBy(desc(requests.createdAt), desc(requests.id));
}
