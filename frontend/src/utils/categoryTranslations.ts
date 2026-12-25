import categoriesData from '@/constants/categories.json';

export type SupportedLang = 'en' | 'ru' | 'arm';

interface TranslationMap {
  en: string;
  ru: string;
  arm: string;
}

interface CategoryNode {
  id: string;
  name: TranslationMap;
  subcategories?: CategoryNode[];
}

const EXTRA_TRANSLATIONS: Record<string, TranslationMap> = {
  care: { en: 'Care', ru: 'Уход', arm: 'Խնամք' },
  skincare: { en: 'Skincare', ru: 'Уход за кожей', arm: 'Մաշկի խնամք' },
  new: { en: 'New', ru: 'Новинки', arm: 'Նորույթներ' },
  all: { en: 'All', ru: 'Все', arm: 'Բոլորը' },
  cleansers: { en: 'Cleansers', ru: 'Очищающие средства', arm: 'Մաքրող միջոցներ' },
  serums: { en: 'Serums', ru: 'Сыворотки', arm: 'Շիճուկներ' },
  moisturizers: { en: 'Moisturizers', ru: 'Увлажняющие кремы', arm: 'Խոնավեցնող քսուքներ' },
  'sun care': { en: 'Sun Care', ru: 'Защита от солнца', arm: 'Արևապաշտպան խնամք' },
  masks: { en: 'Masks', ru: 'Маски', arm: 'Դիմակներ' },
  women: { en: 'Women', ru: 'Женская', arm: 'Կանացի' },
  men: { en: 'Men', ru: 'Мужчинам', arm: 'Տղամարդկանց' },
  unisex: { en: 'Unisex', ru: 'Унисекс', arm: 'Ունիվերսալ' },
  'կանացի': { en: "Women's Perfume", ru: 'Женская парфюмерия', arm: 'Կանացի օծանելիք' },
  'տղամարդու': { en: "Men's Perfume", ru: 'Мужская парфюмерия', arm: 'Տղամարդու օծանելիք' },
  'ունիվերսալ': { en: 'Unisex Perfume', ru: 'Унисекс парфюмерия', arm: 'Ունիվերսալ օծանելիք' },
  nails: { en: 'Nails', ru: 'Ногти', arm: 'Մատնահարդարում' },
  body: { en: 'Body', ru: 'Тело', arm: 'Մարմին' },
};

const lookup = new Map<string, TranslationMap>();

function indexNodes(nodes: CategoryNode[]) {
  for (const node of nodes) {
    lookup.set(node.id.toLowerCase(), node.name);
    lookup.set(node.name.en.toLowerCase(), node.name);
    lookup.set(node.name.ru.toLowerCase(), node.name);
    lookup.set(node.name.arm.toLowerCase(), node.name);
    if (node.subcategories && node.subcategories.length > 0) {
      indexNodes(node.subcategories);
    }
  }
}

indexNodes(categoriesData as CategoryNode[]);

for (const [key, map] of Object.entries(EXTRA_TRANSLATIONS)) {
  if (!lookup.has(key)) {
    lookup.set(key, map);
  }
}

export function registerDynamicCategoryTranslations(
  entries: Record<string, TranslationMap> | undefined | null,
) {
  if (!entries || typeof entries !== 'object') return;
  for (const [key, map] of Object.entries(entries)) {
    if (!map || !map.en) continue;
    const normalized: TranslationMap = {
      en: map.en,
      ru: map.ru || map.en,
      arm: map.arm || map.en,
    };
    lookup.set(key.toLowerCase(), normalized);
    lookup.set(normalized.en.toLowerCase(), normalized);
    lookup.set(normalized.ru.toLowerCase(), normalized);
    lookup.set(normalized.arm.toLowerCase(), normalized);
  }
}

export function normalizeLang(lang: string): SupportedLang {
  if (lang === 'arm' || lang === 'ru') return lang;
  return 'en';
}

export function translateCategory(raw: string | undefined | null, lang: string): string {
  if (!raw) return '';
  const key = raw.trim().toLowerCase();
  const entry = lookup.get(key);
  const safeLang = normalizeLang(lang);
  if (entry) {
    return entry[safeLang] || entry.en;
  }
  return raw;
}
