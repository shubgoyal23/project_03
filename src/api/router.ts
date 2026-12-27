import { eq, desc } from "drizzle-orm";
import express from "express";
import { categories, validate, validateOffer } from "../shared";
import { requests, quotes, list, type Database } from "./db";
export function api(db: Database) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));
  app.get("/api/requests", async (req, res) => {
    const { category } = req.query;
    if (
      category !== undefined &&
      (typeof category !== "string" || !categories.includes(category))
    ) {
      res.status(400).json({ error: "Choose a valid category." });
      return;
    }
    res.json(await list(db, category));
  });
  app.post("/api/requests", async (req, res) => {
    const { data, errors } = validate(req.body);
    if (Object.keys(errors).length) {
      res.status(400).json({ errors });
      return;
    }
    const [row] = await db.insert(requests).values(data).returning();
    res.status(201).json({ ...row, quoteCount: 0 });
  });

  app
    .route("/api/requests/:id/quotes")
    .all(async (req, res, next) => {
      const id = Number(req.params.id);
      if (!/^[1-9]\d{0,9}$/.test(req.params.id) || id > 2147483647) {
        res.status(400).json({ error: "Invalid request ID." });
        return;
      }
      const [request] = await db
        .select()
        .from(requests)
        .where(eq(requests.id, id));
      if (!request) {
        res.status(404).json({ error: "Request not found." });
        return;
      }
      res.locals.request = request;
      next();
    })
    .get(async (_req, res) => {
      const request = res.locals.request;
      const offers = await db
        .select()
        .from(quotes)
        .where(eq(quotes.requestId, request.id))
        .orderBy(desc(quotes.id));
      res.json({ request, offers });
    })
    .post(async (req, res) => {
      const { data, errors } = validateOffer(req.body);
      if (Object.keys(errors).length) {
        res.status(400).json({ errors });
        return;
      }
      const [offer] = await db
        .insert(quotes)
        .values({ ...data, requestId: res.locals.request.id })
        .returning();
      res.status(201).json(offer);
    });
  const handle: express.ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.status === 400 || err.status === 413)
      res.status(err.status).json({ error: "Send valid JSON under 16 KB." });
    else {
      console.error(err);
      res
        .status(500)
        .json({ error: "Database unavailable. Please try again." });
    }
  };
  app.use(handle);
  return app;
}
