export const categories = [
  "Painting",
  "Cleaning",
  "Moving",
  "Electrical",
  "Plumbing",
  "Carpentry",
  "Other",
];
export type Draft = {
  title: string;
  category: string;
  budget: string;
  city: string;
};
export type Listing = Draft & {
  id: number;
  quoteCount: number;
  createdAt: string;
};
export type Errors = Partial<Record<keyof Draft, string>>;

export function validate(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  function field(key: string) {
    const value = raw[key];
    return typeof value === "string" ? value.trim() : "";
  }
  const data: Draft = {
    title: field("title"),
    category: field("category"),
    city: field("city"),
    budget:
      typeof raw.budget === "number" ? String(raw.budget) : field("budget"),
  };
  const errors: Errors = {};
  if (data.title.length < 3 || data.title.length > 100)
    errors.title = "Enter a title between 3 and 100 characters.";
  if (!categories.includes(data.category))
    errors.category = "Choose a category.";
  if (!validAmount(data.budget)) errors.budget = amountMessage;
  if (!/^[\p{L}][\p{L}\p{M} .’'-]{1,59}$/u.test(data.city))
    errors.city = "Enter a city name using 2 to 60 characters.";
  return { data, errors };
}

const amountMessage =
  "Enter AED 0.01 to 99,999,999.99 with up to two decimals.";
function validAmount(value: string) {
  return /^\d{1,8}(\.\d{1,2})?$/.test(value) && Number(value) > 0;
}
export type Offer = { id: number; provider: string; amount: string };
export function validateOffer(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const provider = typeof raw.provider === "string" ? raw.provider.trim() : "";
  const amount =
    typeof raw.amount === "string" || typeof raw.amount === "number"
      ? String(raw.amount).trim()
      : "";
  const errors: { provider?: string; amount?: string } = {};
  if (provider.length < 2 || provider.length > 80)
    errors.provider = "Enter a provider name between 2 and 80 characters.";
  if (!validAmount(amount)) errors.amount = amountMessage;
  return { data: { provider, amount }, errors };
}
