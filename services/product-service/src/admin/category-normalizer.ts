// Canonical category/subcategory normalization across EN, RU, and ARM labels
// Maps retail spreadsheet values (e.g. "Օծանելիք", "Տղամարդու", "Ունիվերսալ", "Կանացի")
// to the store's canonical IDs in frontend/src/constants/categories.json.

interface AliasEntry {
  id: string;
  aliases: string[];
}

const TOP_CATEGORIES: AliasEntry[] = [
  { id: 'brands', aliases: ['brands', 'бренды', 'բրենդներ'] },
  { id: 'makeup', aliases: ['makeup', 'макияж', 'դիմահարդարում'] },
  { id: 'nails', aliases: ['nails', 'ногти', 'մատնահարդարում'] },
  { id: 'body', aliases: ['body', 'тело', 'մարմին'] },
  { id: 'hair', aliases: ['hair', 'волосы', 'մազեր'] },
  { id: 'men', aliases: ['men', 'мужчинам', 'տղամարդկանց'] },
  {
    id: 'fragrance',
    aliases: ['fragrance', 'perfume', 'perfumes', 'парфюмерия', 'парфюм', 'օծանելիք'],
  },
];

const SUBCATEGORIES_BY_PARENT: Record<string, AliasEntry[]> = {
  fragrance: [
    {
      id: 'womens_perfume',
      aliases: [
        'womens_perfume',
        "women's perfume",
        'women',
        'female',
        'женская парфюмерия',
        'женская',
        'женский',
        'կանացի օծանելիք',
        'կանացի',
      ],
    },
    {
      id: 'mens_perfume',
      aliases: [
        'mens_perfume',
        "men's perfume",
        'men',
        'male',
        'мужская парфюмерия',
        'мужская',
        'мужской',
        'տղամարդու օծանելիք',
        'տղամարդու',
        'տղամարդկանց',
      ],
    },
    {
      id: 'unisex_perfume',
      aliases: [
        'unisex_perfume',
        'unisex perfume',
        'unisex',
        'universal',
        'унисекс парфюмерия',
        'унисекс',
        'универсальный',
        'ունիվերսալ օծանելիք',
        'ունիվերսալ',
        'ունիսեքս',
      ],
    },
    {
      id: 'fragrance_sets',
      aliases: ['fragrance_sets', 'sets', 'наборы', 'հավաքածուներ', 'հավաքածու'],
    },
  ],
  brands: [
    { id: 'premium', aliases: ['premium', 'премиум', 'պրեմիում'] },
    { id: 'mass_market', aliases: ['mass_market', 'mass market', 'масс-маркет', 'մաս-մարկետ'] },
  ],
  makeup: [
    { id: 'lips', aliases: ['lips', 'губы', 'շուրթեր'] },
    { id: 'face', aliases: ['face', 'лицо', 'դեմք'] },
    { id: 'eyes', aliases: ['eyes', 'глаза', 'աչքեր'] },
    { id: 'brows', aliases: ['brows', 'eyebrows', 'брови', 'հոնքեր'] },
    {
      id: 'fixing_spray',
      aliases: ['fixing_spray', 'fixing spray', 'фиксаторы макияжа', 'ֆիքսող միջոցներ'],
    },
    {
      id: 'skincare_face',
      aliases: ['skincare_face', 'face skincare', 'уход за лицом', 'դեմքի խնամք'],
    },
    {
      id: 'makeup_accessories',
      aliases: ['makeup_accessories', 'accessories', 'аксессуары', 'աքսեսուարներ'],
    },
  ],
  nails: [
    {
      id: 'nail_polishes',
      aliases: ['nail_polishes', 'nail polishes', 'лаки для ногтей', 'եղունգի լաքեր'],
    },
    {
      id: 'nail_care',
      aliases: ['nail_care', 'nail care', 'уход за ногтями', 'եղունգի խնամք'],
    },
    {
      id: 'nail_accessories',
      aliases: ['nail_accessories', 'accessories', 'аксессуары', 'աքսեսուարներ'],
    },
  ],
  body: [
    { id: 'shower_gel', aliases: ['shower_gel', 'shower gel', 'гель для душа', 'լոգանքի գել'] },
    { id: 'bath_salt', aliases: ['bath_salt', 'bath salt', 'соль для ванны', 'լոգանքի աղ'] },
    {
      id: 'body_sunscreen',
      aliases: ['body_sunscreen', 'sunscreen', 'солнцезащитные средства', 'արևապաշտպան միջոցներ'],
    },
    { id: 'deodorants', aliases: ['deodorants', 'дезодоранты', 'հոտազերծիչներ'] },
    { id: 'body_care', aliases: ['body_care', 'body care', 'уход за телом', 'մարմնի խնամք'] },
    { id: 'hand_care', aliases: ['hand_care', 'hand care', 'уход за руками', 'ձեռքերի խնամք'] },
    { id: 'foot_care', aliases: ['foot_care', 'foot care', 'уход за ногами', 'ոտքերի խնամք'] },
    {
      id: 'body_accessories',
      aliases: ['body_accessories', 'accessories', 'аксессуары', 'աքսեսուարներ'],
    },
  ],
  hair: [
    { id: 'hair_dye', aliases: ['hair_dye', 'hair dye', 'краска для волос', 'մազի ներկ'] },
    { id: 'shampoos', aliases: ['shampoos', 'шампуни', 'շամպուններ'] },
    { id: 'hair_care', aliases: ['hair_care', 'hair care', 'уход за волосами', 'մազի խնամք'] },
    {
      id: 'hair_accessories',
      aliases: ['hair_accessories', 'accessories', 'аксессуары', 'աքսեսուարներ'],
    },
  ],
  men: [
    { id: 'men_hair_care', aliases: ['men_hair_care', 'hair care', 'уход за волосами', 'մազի խնամք'] },
    { id: 'men_face_care', aliases: ['men_face_care', 'face care', 'уход за лицом', 'դեմքի խնամք'] },
    {
      id: 'shaving_products',
      aliases: ['shaving_products', 'shaving products', 'средства для бритья', 'սափրման միջոցներ'],
    },
  ],
  // Level-2 subcategories
  lips: [
    { id: 'lipstick', aliases: ['lipstick', 'lipstick (liquid, tint)', 'помада', 'շրթներկ', 'շրթներկ (հեղուկ, թինթ)'] },
    { id: 'lip_pencil', aliases: ['lip_pencil', 'lip pencil', 'карандаш для губ', 'շրթունքի մատիտ'] },
  ],
  face: [
    { id: 'concealer', aliases: ['concealer', 'консилер', 'քողարկիչ', 'քողարկիչ (կոնսիլեր)'] },
    { id: 'foundation', aliases: ['foundation', 'тональная основа', 'երանգակրեմ'] },
    { id: 'blush', aliases: ['blush', 'румяна', 'այտներկ'] },
    { id: 'powder', aliases: ['powder', 'пудра', 'դիմափոշի'] },
    { id: 'makeup_base', aliases: ['makeup_base', 'makeup base', 'база под макияж', 'հիմք շպարի'] },
    { id: 'highlighter', aliases: ['highlighter', 'хайлайтер', 'հայլայթեր'] },
  ],
  eyes: [
    { id: 'eyeshadow', aliases: ['eyeshadow', 'тени', 'ստվերաներկ'] },
    { id: 'mascara', aliases: ['mascara', 'тушь', 'թարթչաներկ'] },
    { id: 'eyeliner', aliases: ['eyeliner', 'подводка', 'ընդգծիչ', 'ընդգծիչ (սուրմա)'] },
    { id: 'eyeshadow_base', aliases: ['eyeshadow_base', 'eyeshadow base', 'база под тени', 'հիմք ստվերաներկի'] },
    { id: 'eye_pencil', aliases: ['eye_pencil', 'eye pencil', 'карандаш для глаз', 'աչքի մատիտ'] },
  ],
  brows: [
    { id: 'brow_gel', aliases: ['brow_gel', 'brow gel', 'гель для бровей', 'գել հոնքի'] },
    { id: 'brow_pencil', aliases: ['brow_pencil', 'brow pencil', 'карандаш для бровей', 'մատիտ հոնքի'] },
    { id: 'brow_tint', aliases: ['brow_tint', 'brow tint', 'краска для бровей', 'ներկ հոնքի'] },
    { id: 'brow_marker', aliases: ['brow_marker', 'brow marker', 'маркер для бровей', 'մարկեր հոնքի'] },
  ],
  skincare_face: [
    { id: 'face_mask', aliases: ['face_mask', 'face mask', 'маска для лица', 'դիմակ դեմքի'] },
    { id: 'face_cleanser', aliases: ['face_cleanser', 'cleanser', 'очищающее средство', 'դեմքը մաքրող միջոց'] },
    { id: 'face_cream', aliases: ['face_cream', 'face cream', 'крем для лица', 'դեմքի քսուք'] },
    { id: 'face_scrub', aliases: ['face_scrub', 'face scrub', 'скраб для лица', 'դեմքի սկրաբ'] },
    { id: 'face_serum', aliases: ['face_serum', 'face serum', 'сыворотка для лица', 'դեմքի շիճուկ'] },
    { id: 'patches', aliases: ['patches', 'патчи', 'պատչեր'] },
    { id: 'eye_care', aliases: ['eye_care', 'eye care', 'уход вокруг глаз', 'խնամք աչքերի շուրջ'] },
    { id: 'face_sunscreen', aliases: ['face_sunscreen', 'sunscreen', 'солнцезащитное средство', 'արևապաշտպան միջոց'] },
  ],
  nail_polishes: [
    { id: 'nail_polish', aliases: ['nail_polish', 'nail polish', 'лак для ногтей', 'լաք եղունգի'] },
    { id: 'shellac', aliases: ['shellac', 'шеллак', 'շելաք'] },
    { id: 'polish_remover', aliases: ['polish_remover', 'polish remover', 'жидкость для снятия лака', 'լաքահան միջոց'] },
  ],
  premium: [
    { id: 'dior', aliases: ['dior'] },
    { id: 'chanel', aliases: ['chanel'] },
  ],
  mass_market: [
    { id: 'loreal', aliases: ['loreal', "l'oreal"] },
  ],
};

function cleanKey(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

const topLookup = new Map<string, string>();
for (const entry of TOP_CATEGORIES) {
  topLookup.set(entry.id, entry.id);
  for (const alias of entry.aliases) {
    topLookup.set(cleanKey(alias), entry.id);
  }
}

const parentSubLookup = new Map<string, Map<string, string>>();
const globalSubLookup = new Map<string, string>();

for (const [parentId, entries] of Object.entries(SUBCATEGORIES_BY_PARENT)) {
  const map = new Map<string, string>();
  for (const entry of entries) {
    map.set(entry.id, entry.id);
    globalSubLookup.set(entry.id, entry.id);
    for (const alias of entry.aliases) {
      const k = cleanKey(alias);
      map.set(k, entry.id);
      if (!globalSubLookup.has(k)) {
        globalSubLookup.set(k, entry.id);
      }
    }
  }
  parentSubLookup.set(parentId, map);
}

export function normalizeCategoryId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return topLookup.get(cleanKey(trimmed)) || trimmed;
}

export function normalizeSubcategoryId(parentId: string, raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const k = cleanKey(trimmed);
  const scoped = parentSubLookup.get(parentId)?.get(k);
  if (scoped) return scoped;
  return globalSubLookup.get(k) || trimmed;
}
