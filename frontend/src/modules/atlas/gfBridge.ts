import { useState } from "react";

export type LangCode = "vi" | "en";

export function getLang(): LangCode {
  return "vi";
}

export function useLang(): { lang: LangCode; setLang: (l: LangCode) => void } {
  const [lang, setLang] = useState<LangCode>("vi");
  return { lang, setLang };
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`\\{\\s*${k}\\s*\\}`, "g"), String(v)),
    template
  );
}

export function t(key: string, vars?: Record<string, string | number>): string {
  return interpolate(key, vars);
}

export function tn(key: string, vars?: Record<string, string | number>): string {
  return interpolate(key, vars);
}
