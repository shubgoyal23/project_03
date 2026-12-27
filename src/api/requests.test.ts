import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { api } from "./router";
import { connect } from "./db";
const { db, client } = await connect(undefined, true);
const server = api(db).listen(0, "127.0.0.1");
await once(server, "listening");
after(async () => {
  server.close();
  await client.close();
});
const address = server.address();
if (!address || typeof address === "string") throw Error("Missing port");
const url = "http://127.0.0.1:" + address.port + "/api/requests";
const post = (body: object) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
test("creates a request and lists it first with no quotes", async () => {
  const response = await post({
    title: " Fix door ",
    budget: 125.75,
    category: "Other",
    city: "Al Ain",
  });
  assert.equal(response.status, 201);
  const row = await response.json();
  assert.equal(row.title, "Fix door");
  assert.equal(row.budget, "125.75");
  assert.equal(row.quoteCount, 0);
  assert.deepEqual((await (await fetch(url)).json())[0], row);
});
test("reports all invalid fields without inserting", async () => {
  const before = await db.execute("select count(*) from requests");
  const response = await post({
    title: " ",
    category: "Unknown",
    budget: "1.234",
    city: "123",
  });
  assert.equal(response.status, 400);
  assert.deepEqual(Object.keys((await response.json()).errors).sort(), [
    "budget",
    "category",
    "city",
    "title",
  ]);
  assert.deepEqual(
    (await db.execute("select count(*) from requests")).rows,
    before.rows,
  );
});
test("filters by category and counts matching quotes", async () => {
  const rows = await (await fetch(url + "?category=Painting")).json();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].category, "Painting");
  assert.equal(rows[0].quoteCount, 3);
  assert.equal((await fetch(url + "?category=Invalid")).status, 400);
});
test("adds a provider quote and updates the matching request count", async () => {
  const [row] = await (await fetch(url + "?category=Plumbing")).json();
  const endpoint = url + "/" + row.id + "/quotes";
  const send = (amount: number) =>
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "Sample Works", amount }),
    });
  assert.equal((await send(-2)).status, 400);
  const result = await send(299.5);
  assert.equal(result.status, 201);
  const { offers } = await (await fetch(endpoint)).json();
  assert.deepEqual(offers[0], await result.json());
  assert.equal(offers[0].amount, "299.50");
  assert.equal(
    (await (await fetch(url + "?category=Plumbing")).json())[0].quoteCount,
    row.quoteCount + 1,
  );
  assert.equal((await fetch(url + "/999999/quotes")).status, 404);
});
test("seeds a fresh directory only once and preserves later requests", async () => {
  const fs = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir = await fs.mkdtemp(tmpdir() + "/quote-test-");
  try {
    const first = await connect(dir, true);
    try {
      assert.equal(
        (await first.client.query("select * from requests")).rows.length,
        6,
      );
      await first.client.query(
        "insert into requests(title,city,budget,category) values ('Sample move','Dubai',400,'Moving')",
      );
    } finally {
      await first.client.close();
    }
    const second = await connect(dir, true);
    try {
      assert.equal(
        (await second.client.query("select * from requests")).rows.length,
        7,
      );
      assert.equal(
        (await second.client.query("select * from quotes")).rows.length,
        15,
      );
    } finally {
      await second.client.close();
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
