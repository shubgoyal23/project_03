"use client";
import { flushSync } from "react-dom";
import { useEffect, useState, useRef } from "react";
import {
  MessageSquareText,
  PaintRoller,
  Sparkles,
  Truck,
  Zap,
  Wrench,
  Hammer,
  Boxes,
  MapPin,
  Check,
  X,
  ChevronDown,
  SlidersHorizontal,
  Plus,
  ArrowRight,
  Clock3,
} from "lucide-react";
import {
  categories,
  validate,
  type Draft,
  type Listing,
  type Errors,
} from "../shared";

const icons = [PaintRoller, Sparkles, Truck, Zap, Wrench, Hammer, Boxes];
const empty = { title: "", category: "", budget: "", city: "" };
const url = "/api/requests";
const prices = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
function age(date: string) {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + " min ago";
  if (minutes < 1440) return Math.floor(minutes / 60) + " hr ago";
  const days = Math.floor(minutes / 1440);
  return days + (days === 1 ? " day ago" : " days ago");
}
function Card({ item }: { item: Listing }) {
  const index = categories.indexOf(item.category);
  const Icon = icons[index] || Boxes;
  return (
    <article>
      <span className={"symbol c" + index}>
        <Icon size={24} />
      </span>
      <div className="details">
        <h3>{item.title}</h3>
        <div className="meta">
          <span>{item.category}</span>
          <span>
            <MapPin />
            {item.city}
          </span>
          <span>
            <Clock3 />
            {age(item.createdAt)}
          </span>
        </div>
      </div>
      <div className="price">
        AED {prices.format(Number(item.budget))}
        <a
          className="quote-count"
          href={`/requests/${item.id}/quotes`}
          aria-label={`View ${item.quoteCount} ${item.quoteCount === 1 ? "quote" : "quotes"} for ${item.title}`}
        >
          <MessageSquareText />
          {item.quoteCount} {item.quoteCount === 1 ? "quote" : "quotes"}
          <ArrowRight />
        </a>
      </div>
    </article>
  );
}
export default function Home() {
  const [filter, setFilter] = useState("");
  const resultsRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ category: string; rows: Listing[] }>();
  const rows = result?.rows ?? [];
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(false);
  const [refresh, reload] = useState(0);
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailure(false);
    fetch(url + (filter ? "?category=" + encodeURIComponent(filter) : ""), {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          resultsRef.current?.scrollTo(0, 0);
          setResult({ category: filter, rows: data });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailure(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filter, refresh]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = validate(draft);
    setErrors(result.errors);
    setNotice("");
    if (Object.keys(result.errors).length) return;
    setSaving(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      if (response.status === 400) {
        setErrors((await response.json()).errors);
        return;
      }
      if (!response.ok) throw Error();
      setDraft(empty);
      setFilter("");
      reload((n) => n + 1);
      setNotice("Request posted successfully.");
    } catch {
      setNotice("Could not post your request. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  function props(key: keyof Draft) {
    return {
      name: key,
      value: draft[key],
      "aria-invalid": !!errors[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      ) => {
        setDraft({ ...draft, [key]: e.target.value });
        setErrors({ ...errors, [key]: undefined });
        setNotice("");
      },
    };
  }
  const picker = useRef<HTMLDialogElement>(null);
  const [filtering, setFiltering] = useState(true);
  function openPicker(isFilter: boolean) {
    const dialog = picker.current;
    if (!dialog) return;
    flushSync(() => setFiltering(isFilter));
    dialog.showModal();
    if (window.matchMedia("(min-width:801px) and (pointer:fine)").matches) {
      const selected =
        dialog.querySelector<HTMLButtonElement>("[aria-pressed=true]") ??
        dialog.querySelector<HTMLButtonElement>("[aria-pressed]");
      selected?.focus();
    }
  }
  function choose(value: string) {
    if (filtering) setFilter(value);
    else {
      setDraft({ ...draft, category: value });
      setErrors({ ...errors, category: undefined });
      setNotice("");
    }
    picker.current?.close();
  }
  return (
    <>
      <main>
        <section id="board">
          <div className="bar">
            <h1>Requests {result && !failure && <em>{rows.length}</em>}</h1>
            <div className="select filter">
              <SlidersHorizontal size={16} />
              <button
                type="button"
                className="category-trigger"
                aria-haspopup="dialog"
                aria-label={`Filter by category, ${filter || "All categories"}`}
                onClick={() => openPicker(true)}
              >
                {filter || "All categories"}
              </button>
              <ChevronDown />
            </div>
          </div>
          <a href="#new">
            <Plus size={18} />
            New request
          </a>
          <div
            aria-live="polite"
            aria-busy={loading}
            ref={resultsRef}
            role="region"
            aria-label="Requests"
            tabIndex={0}
            className="request-results"
          >
            {loading && !result ? (
              <div role="status" aria-label="Loading requests">
                {[0, 1, 2].map((i) => (
                  <article key={i} aria-hidden="true" className="placeholder">
                    <span className="symbol" />
                    <span />
                    <span />
                  </article>
                ))}
              </div>
            ) : failure ? (
              <p>
                Could not load requests.{" "}
                <button onClick={() => reload((n) => n + 1)}>Retry</button>
              </p>
            ) : (
              <div
                className="request-list"
                key={result?.category}
                inert={loading}
              >
                {rows.length ? (
                  rows.map((item) => <Card key={item.id} item={item} />)
                ) : (
                  <p>No requests in {result?.category} yet.</p>
                )}
              </div>
            )}
          </div>
        </section>
        <form id="new" onSubmit={submit} noValidate>
          <div className="intro">
            <h2>Request a quote</h2>Tell us what you need.
            <svg viewBox="0 0 110 82" aria-hidden="true">
              <path
                d="M0 72C36 82 63 45 42 44S23 80 72 35"
                stroke="#47a897"
                fill="none"
                strokeDasharray="4 4"
                strokeWidth="1.6"
              />
              <path fill="#079782" d="M46 26L100 7 83 55 69 39 61 46 62 34Z" />
              <path fill="#81deca" d="M62 34L96 11 69 39 61 46Z" />
              <path fill="#075e58" d="M61 46L66 36 71 40Z" />
            </svg>
          </div>
          <fieldset disabled={saving}>
            <label>
              Request title
              <input
                placeholder="e.g. Paint a 2-bedroom apartment"
                {...props("title")}
              />
              <u>{errors.title}</u>
            </label>
            <div className="category-field">
              <label htmlFor="request-category">Category</label>
              <div className="select">
                <button
                  type="button"
                  className="category-trigger"
                  aria-haspopup="dialog"
                  aria-label={`Category, ${draft.category || "Select category"}`}
                  aria-invalid={!!errors.category}
                  id="request-category"
                  onClick={() => openPicker(false)}
                >
                  {draft.category || "Select category"}
                </button>
                <ChevronDown />
              </div>
              <u>{errors.category}</u>
            </div>
            <label>
              Budget (AED)
              <div className="money">
                <span>AED</span>
                <input
                  inputMode="decimal"
                  placeholder="0.00"
                  {...props("budget")}
                />
              </div>
              <u>{errors.budget}</u>
            </label>
            <label>
              City
              <div className="city">
                <MapPin />
                <input placeholder="e.g. Dubai" {...props("city")} />
              </div>
              <u>{errors.city}</u>
            </label>
            <button>
              {saving ? "Posting…" : "Post request"}
              <ArrowRight size={18} />
            </button>
            <output>{notice}</output>
            {notice.startsWith("Request") && <a href="#board">View requests</a>}
          </fieldset>
        </form>
      </main>
      <dialog
        className="category-picker"
        ref={picker}
        aria-labelledby="picker-heading"
        onKeyDown={(event) => {
          const items = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
              "button[aria-pressed]",
            ),
          );
          const index = items.indexOf(event.target as HTMLButtonElement);
          const keys: Record<string, number> = {
            ArrowDown: (index + 1) % items.length,
            ArrowUp: index <= 0 ? items.length - 1 : index - 1,
            Home: 0,
            End: items.length - 1,
          };
          const next = keys[event.key];
          if (typeof next === "number") {
            event.preventDefault();
            items[next].focus();
          }
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div>
          <div className="picker-heading">
            <h2 id="picker-heading">
              {filtering ? "Filter by category" : "Select category"}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => picker.current?.close()}
            >
              <X size={20} />
            </button>
          </div>
          {(filtering ? ["", ...categories] : categories).map((value) => {
            const selected = value === (filtering ? filter : draft.category);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(value)}
              >
                {value || "All categories"}
                {selected && <Check size={19} />}
              </button>
            );
          })}
        </div>
      </dialog>
    </>
  );
}
