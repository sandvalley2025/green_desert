import en from "./en.json";
import ar from "./ar.json";

const dictionaries = { en, ar };
export const getDictionary = (lang) => dictionaries[lang] || en;
