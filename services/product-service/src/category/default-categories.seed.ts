export interface SeedLocalizedName {
  en: string;
  ru: string;
  arm: string;
}

export interface SeedCategoryNode {
  id: string;
  name: SeedLocalizedName;
  subcategories?: SeedCategoryNode[];
}

export const DEFAULT_BRAND_GROUPS_SEED: Array<{
  id: string;
  name: SeedLocalizedName;
}> = [
  {
    id: 'premium',
    name: { en: 'Premium', ru: 'Премиум', arm: 'Պրեմիում' },
  },
  {
    id: 'mass_market',
    name: { en: 'Mass Market', ru: 'Масс-маркет', arm: 'Մաս-մարկետ' },
  },
];

export const DEFAULT_CATEGORIES_SEED: SeedCategoryNode[] = [
  {
    id: 'makeup',
    name: { en: 'Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
    subcategories: [
      {
        id: 'lips',
        name: { en: 'Lips', ru: 'Губы', arm: 'Շուրթեր' },
        subcategories: [
          {
            id: 'lipstick',
            name: {
              en: 'Lipstick (liquid, tint)',
              ru: 'Помада',
              arm: 'Շրթներկ (հեղուկ, թինթ)',
            },
          },
          {
            id: 'lip_pencil',
            name: { en: 'Lip Pencil', ru: 'Карандаш для губ', arm: 'Շրթունքի մատիտ' },
          },
        ],
      },
      {
        id: 'face',
        name: { en: 'Face', ru: 'Лицо', arm: 'Դեմք' },
        subcategories: [
          {
            id: 'concealer',
            name: { en: 'Concealer', ru: 'Консилер', arm: 'Քողարկիչ (կոնսիլեր)' },
          },
          {
            id: 'foundation',
            name: { en: 'Foundation', ru: 'Тональная основа', arm: 'Երանգակրեմ' },
          },
          { id: 'blush', name: { en: 'Blush', ru: 'Румяна', arm: 'Այտներկ' } },
          { id: 'powder', name: { en: 'Powder', ru: 'Пудра', arm: 'Դիմափոշի' } },
          {
            id: 'makeup_base',
            name: { en: 'Makeup Base', ru: 'База под макияж', arm: 'Հիմք շպարի' },
          },
          {
            id: 'highlighter',
            name: { en: 'Highlighter', ru: 'Хайлайтер', arm: 'Հայլայթեր' },
          },
        ],
      },
      {
        id: 'eyes',
        name: { en: 'Eyes', ru: 'Глаза', arm: 'Աչքեր' },
        subcategories: [
          {
            id: 'eyeshadow',
            name: { en: 'Eyeshadow', ru: 'Тени', arm: 'Ստվերաներկ' },
          },
          {
            id: 'mascara',
            name: { en: 'Mascara', ru: 'Тушь', arm: 'Թարթչաներկ' },
          },
          {
            id: 'eyeliner',
            name: { en: 'Eyeliner', ru: 'Подводка', arm: 'Ընդգծիչ (սուրմա)' },
          },
          {
            id: 'eyeshadow_base',
            name: {
              en: 'Eyeshadow Base',
              ru: 'База под тени',
              arm: 'Հիմք ստվերաներկի',
            },
          },
          {
            id: 'eye_pencil',
            name: { en: 'Eye Pencil', ru: 'Карандаш для глаз', arm: 'Աչքի մատիտ' },
          },
        ],
      },
      {
        id: 'brows',
        name: { en: 'Eyebrows', ru: 'Брови', arm: 'Հոնքեր' },
        subcategories: [
          {
            id: 'brow_gel',
            name: { en: 'Brow Gel', ru: 'Гель для бровей', arm: 'Գել հոնքի' },
          },
          {
            id: 'brow_pencil',
            name: {
              en: 'Brow Pencil',
              ru: 'Карандаш для бровей',
              arm: 'Մատիտ հոնքի',
            },
          },
          {
            id: 'brow_tint',
            name: { en: 'Brow Tint', ru: 'Краска для бровей', arm: 'Ներկ հոնքի' },
          },
          {
            id: 'brow_marker',
            name: {
              en: 'Brow Marker',
              ru: 'Маркер для бровей',
              arm: 'Մարկեր հոնքի',
            },
          },
        ],
      },
      {
        id: 'fixing_spray',
        name: {
          en: 'Fixing Spray',
          ru: 'Фиксаторы макияжа',
          arm: 'Ֆիքսող միջոցներ',
        },
      },
      {
        id: 'skincare_face',
        name: { en: 'Face Skincare', ru: 'Уход за лицом', arm: 'Դեմքի խնամք' },
        subcategories: [
          {
            id: 'face_mask',
            name: { en: 'Face Mask', ru: 'Маска для лица', arm: 'Դիմակ դեմքի' },
          },
          {
            id: 'face_cleanser',
            name: {
              en: 'Cleanser',
              ru: 'Очищающее средство',
              arm: 'Դեմքը մաքրող միջոց',
            },
          },
          {
            id: 'face_cream',
            name: { en: 'Face Cream', ru: 'Крем для лица', arm: 'Դեմքի քսուք' },
          },
          {
            id: 'face_scrub',
            name: { en: 'Face Scrub', ru: 'Скраб для лица', arm: 'Դեմքի սկրաբ' },
          },
          {
            id: 'face_serum',
            name: {
              en: 'Face Serum',
              ru: 'Сыворотка для лица',
              arm: 'Դեմքի շիճուկ',
            },
          },
          { id: 'patches', name: { en: 'Patches', ru: 'Патчи', arm: 'Պատչեր' } },
          {
            id: 'eye_care',
            name: {
              en: 'Eye Care',
              ru: 'Уход вокруг глаз',
              arm: 'Խնամք աչքերի շուրջ',
            },
          },
          {
            id: 'face_sunscreen',
            name: {
              en: 'Sunscreen',
              ru: 'Солнцезащитное средство',
              arm: 'Արևապաշտպան միջոց',
            },
          },
        ],
      },
      {
        id: 'makeup_accessories',
        name: { en: 'Accessories', ru: 'Аксессуары', arm: 'Աքսեսուարներ' },
      },
    ],
  },
  {
    id: 'nails',
    name: { en: 'Nails', ru: 'Ногти', arm: 'Մատնահարդարում' },
    subcategories: [
      {
        id: 'nail_polishes',
        name: {
          en: 'Nail Polishes',
          ru: 'Лаки для ногтей',
          arm: 'Եղունգի լաքեր',
        },
        subcategories: [
          {
            id: 'nail_polish',
            name: { en: 'Nail Polish', ru: 'Лак для ногтей', arm: 'Լաք եղունգի' },
          },
          { id: 'shellac', name: { en: 'Shellac', ru: 'Шеллак', arm: 'Շելաք' } },
          {
            id: 'polish_remover',
            name: {
              en: 'Polish Remover',
              ru: 'Жидкость для снятия лака',
              arm: 'Լաքահան միջոց',
            },
          },
        ],
      },
      {
        id: 'nail_care',
        name: { en: 'Nail Care', ru: 'Уход за ногтями', arm: 'Եղունգի խնամք' },
      },
      {
        id: 'nail_accessories',
        name: { en: 'Accessories', ru: 'Аксессуары', arm: 'Աքսեսուարներ' },
      },
    ],
  },
  {
    id: 'body',
    name: { en: 'Body', ru: 'Тело', arm: 'Մարմին' },
    subcategories: [
      {
        id: 'shower_gel',
        name: { en: 'Shower Gel', ru: 'Гель для душа', arm: 'Լոգանքի գել' },
      },
      {
        id: 'bath_salt',
        name: { en: 'Bath Salt', ru: 'Соль для ванны', arm: 'Լոգանքի աղ' },
      },
      {
        id: 'body_sunscreen',
        name: {
          en: 'Sunscreen',
          ru: 'Солнцезащитные средства',
          arm: 'Արևապաշտպան միջոցներ',
        },
      },
      {
        id: 'deodorants',
        name: { en: 'Deodorants', ru: 'Дезодоранты', arm: 'Հոտազերծիչներ' },
      },
      {
        id: 'body_care',
        name: { en: 'Body Care', ru: 'Уход за телом', arm: 'Մարմնի խնամք' },
      },
      {
        id: 'hand_care',
        name: { en: 'Hand Care', ru: 'Уход за руками', arm: 'Ձեռքերի խնամք' },
      },
      {
        id: 'foot_care',
        name: { en: 'Foot Care', ru: 'Уход за ногами', arm: 'Ոտքերի խնամք' },
      },
      {
        id: 'body_accessories',
        name: { en: 'Accessories', ru: 'Аксессуары', arm: 'Աքսեսուարներ' },
      },
    ],
  },
  {
    id: 'hair',
    name: { en: 'Hair', ru: 'Волосы', arm: 'Մազեր' },
    subcategories: [
      {
        id: 'hair_dye',
        name: { en: 'Hair Dye', ru: 'Краска для волос', arm: 'Մազի ներկ' },
      },
      {
        id: 'shampoos',
        name: { en: 'Shampoos', ru: 'Шампуни', arm: 'Շամպուններ' },
      },
      {
        id: 'hair_care',
        name: { en: 'Hair Care', ru: 'Уход за волосами', arm: 'Մազի խնամք' },
      },
      {
        id: 'hair_accessories',
        name: { en: 'Accessories', ru: 'Аксессуары', arm: 'Աքսեսուարներ' },
      },
    ],
  },
  {
    id: 'men',
    name: { en: 'Men', ru: 'Мужчинам', arm: 'Տղամարդկանց' },
    subcategories: [
      {
        id: 'men_hair_care',
        name: { en: 'Hair Care', ru: 'Уход за волосами', arm: 'Մազի խնամք' },
      },
      {
        id: 'men_face_care',
        name: { en: 'Face Care', ru: 'Уход за лицом', arm: 'Դեմքի խնամք' },
      },
      {
        id: 'shaving_products',
        name: {
          en: 'Shaving Products',
          ru: 'Средства для бритья',
          arm: 'Սափրման միջոցներ',
        },
      },
    ],
  },
  {
    id: 'fragrance',
    name: { en: 'Fragrance', ru: 'Парфюмерия', arm: 'Օծանելիք' },
    subcategories: [
      {
        id: 'womens_perfume',
        name: {
          en: "Women's Perfume",
          ru: 'Женская парфюмерия',
          arm: 'Կանացի օծանելիք',
        },
      },
      {
        id: 'mens_perfume',
        name: {
          en: "Men's Perfume",
          ru: 'Мужская парфюмерия',
          arm: 'Տղամարդու օծանելիք',
        },
      },
      {
        id: 'unisex_perfume',
        name: {
          en: 'Unisex Perfume',
          ru: 'Унисекс парфюмерия',
          arm: 'Ունիվերսալ օծանելիք',
        },
      },
      {
        id: 'fragrance_sets',
        name: { en: 'Sets', ru: 'Наборы', arm: 'Հավաքածուներ' },
      },
    ],
  },
];
