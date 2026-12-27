"use client";
import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Store } from "lucide-react";
import { validateOffer, type Draft, type Offer } from "../../../../shared";
const money = (amount: string) =>
  "AED " + Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
export default function Quotes() {
  const { id } = useParams<{ id: string }>();
  const url = "/api/requests/" + id + "/quotes";
  const offersRef = useRef<HTMLDivElement>(null);
  const [record, setRecord] = useState<{ request: Draft; offers: Offer[] }>();
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<
    ReturnType<typeof validateOffer>["errors"]
  >({});
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then(async (r) => {
        const result = await r.json();
        if (!controller.signal.aborted) {
          if (r.ok) setRecord(result);
          else setFailure(result.error);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setFailure("Cannot load quotes. Please refresh.");
      });
    return () => controller.abort();
  }, [url]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { errors, data } = validateOffer(
      Object.fromEntries(new FormData(form)),
    );
    setErrors(errors);
    setNotice("");
    if (!record || Object.keys(errors).length) return;
    setSaving(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (response.ok) {
        setRecord({ ...record, offers: [result, ...record.offers] });
        form.reset();
        offersRef.current?.scrollTo(0, 0);
        setNotice("Quote submitted successfully.");
      } else if (result.errors) setErrors(result.errors);
      else setNotice(result.error);
    } catch {
      setNotice("Could not submit quote. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <main className="quotes">
      <div className="request-summary">
        <a className="offer" href="/">
          <ArrowLeft size={16} />
          All requests
        </a>
        {record ? (
          <>
            <h1>{record.request.title}</h1>
            <div className="summary">
              {record.request.category} · {record.request.city} · Budget{" "}
              {money(record.request.budget)}
            </div>
          </>
        ) : (
          <p>{failure || "Loading quotes…"}</p>
        )}
      </div>
      {record && (
        <>
          <section>
            <h2>
              Quotes received <em>{record.offers.length}</em>
            </h2>
            <div
              className="offer-list"
              ref={offersRef}
              role="region"
              aria-label="Quotes received"
              tabIndex={0}
            >
              {record.offers.map((q) => (
                <article key={q.id}>
                  <span className="symbol c4">
                    <Store />
                  </span>
                  <h3>{q.provider}</h3>
                  <strong className="amount">{money(q.amount)}</strong>
                </article>
              ))}
              {!record.offers.length && (
                <p>No quotes yet. Be the first to submit one.</p>
              )}
            </div>
          </section>
          <section>
            <h2>Submit a quote</h2>
            <form
              onSubmit={submit}
              onChange={() => {
                setNotice("");
                setErrors({});
              }}
            >
              <fieldset disabled={saving}>
                <div className="hint">
                  Use a fictional provider name for this demo.
                </div>
                <label>
                  Provider name
                  <input
                    name="provider"
                    placeholder="e.g. Palm Works"
                    aria-invalid={!!errors.provider}
                  />
                  <u role="alert">{errors.provider}</u>
                </label>
                <label>
                  Quoted price (AED)
                  <div className="money">
                    <span>AED</span>
                    <input
                      name="amount"
                      inputMode="decimal"
                      placeholder="0.00"
                      aria-invalid={!!errors.amount}
                    />
                  </div>
                  <u role="alert">{errors.amount}</u>
                </label>
                <button>
                  {saving ? "Submitting…" : "Submit quote"}
                  <ArrowRight size={18} />
                </button>
                <output>{notice}</output>
              </fieldset>
            </form>
          </section>
        </>
      )}
    </main>
  );
}
