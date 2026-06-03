import { cookies } from "next/headers";

export type Locale = "en" | "id";

const dictionaries = {
  en: () => import("../dictionaries/en.json").then((module) => module.default),
  id: () => import("../dictionaries/id.json").then((module) => module.default),
};

export async function getDictionary(locale?: Locale) {
  if (!locale) {
    const cookieStore = await cookies();
    locale = (cookieStore.get("NEXT_LOCALE")?.value as Locale) || "en";
  }
  
  if (!dictionaries[locale]) {
    locale = "en";
  }
  
  return dictionaries[locale]();
}

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const loc = cookieStore.get("NEXT_LOCALE")?.value;
  if (loc === "id") return "id";
  return "en";
}
