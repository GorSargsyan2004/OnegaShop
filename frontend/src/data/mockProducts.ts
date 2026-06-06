export interface ProductTranslation {
  en: string;
  ru: string;
  arm: string;
}

export interface Product {
  id: number;
  name: ProductTranslation;
  price: number; // in AMD
  discountPrice?: number; // in AMD
  category: string;
  subcategory: string;
  isNew: boolean;
  images: string[];
  likesCount: number;
  description: ProductTranslation;
}

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 1,
    name: {
      en: "Velvet Glow Serum",
      ru: "Бархатная Сыворотка для Сияния",
      arm: "Թավշյա Փայլի Շիճուկ"
    },
    price: 10000,
    discountPrice: 8000,
    category: "Care",
    subcategory: "Subcategory 1",
    isNew: true,
    images: ['💧', '✨', '🌸'],
    likesCount: 124,
    description: {
      en: "A luxurious serum that deeply hydrates and leaves your skin with a velvety, radiant glow. Formulated with natural botanical extracts.",
      ru: "Роскошная сыворотка, которая глубоко увлажняет и придает коже бархатистое, сияющее свечение. Содержит натуральные растительные экстракты.",
      arm: "Շքեղ շիճուկ, որը խորապես խոնավեցնում է և տալիս ձեր մաշկին թավշյա, շողշողացող տեսք: Պարունակում է բնական բուսական մզվածքներ:"
    }
  },
  {
    id: 2,
    name: {
      en: "Cyan Mist Toner",
      ru: "Освежающий Тоник Cyan",
      arm: "Թարմացնող Տոնիկ Cyan"
    },
    price: 7400,
    category: "Care",
    subcategory: "Subcategory 2",
    isNew: false,
    images: ['🌊', '❄️'],
    likesCount: 89,
    description: {
      en: "Refreshing cyan mist that balances skin pH and tightens pores. Perfect for a midday hydration boost.",
      ru: "Освежающий тоник, который балансирует pH кожи и сужает поры. Идеально подходит для дневного увлажнения.",
      arm: "Թարմացնող տոնիկ, որը հավասարակշռում է մաշկի pH-ը և նեղացնում ծակոտիները: Իդեալական է օրվա ընթացքում խոնավեցման համար:"
    }
  },
  {
    id: 3,
    name: {
      en: "Salmon Rose Lipstick",
      ru: "Помада Salmon Rose",
      arm: "Շրթներկ Salmon Rose"
    },
    price: 8800,
    category: "Makeup",
    subcategory: "Subcategory 1",
    isNew: true,
    images: ['💄', '💋', '🌹'],
    likesCount: 256,
    description: {
      en: "A long-lasting matte lipstick in our signature salmon rose shade. Provides full coverage without drying.",
      ru: "Стойкая матовая помада в нашем фирменном лососево-розовом оттенке. Обеспечивает полное покрытие без пересушивания.",
      arm: "Երկարակյաց անփայլ շրթներկ մեր հեղինակային սաղմոնագույն-վարդագույն երանգով: Ապահովում է ամբողջական ծածկույթ առանց չորացնելու:"
    }
  },
  {
    id: 4,
    name: {
      en: "Pure Light Cleanser",
      ru: "Очищающее Средство Pure Light",
      arm: "Մաքրող Միջոց Pure Light"
    },
    price: 6400,
    category: "Care",
    subcategory: "Subcategory 3",
    isNew: false,
    images: ['🧼', '🫧'],
    likesCount: 112,
    description: {
      en: "Gentle foaming cleanser that removes impurities while maintaining the skin's natural moisture barrier.",
      ru: "Мягкое пенящееся очищающее средство, которое удаляет загрязнения, сохраняя естественный водный барьер кожи.",
      arm: "Նուրբ փրփրող մաքրող միջոց, որը հեռացնում է աղտոտվածությունները՝ պահպանելով մաշկի բնական խոնավությունը:"
    }
  },
  {
    id: 5,
    name: {
      en: "Midnight Fragrance",
      ru: "Аромат Midnight",
      arm: "Օծանելիք Midnight"
    },
    price: 22000,
    category: "Fragrance",
    subcategory: "Subcategory 1",
    isNew: true,
    images: ['🌙', '💫'],
    likesCount: 430,
    description: {
      en: "An intoxicating blend of dark vanilla, jasmine, and sandalwood. Perfect for evening wear.",
      ru: "Опьяняющая смесь темной ванили, жасмина и сандалового дерева. Идеально подходит для вечера.",
      arm: "Մուգ վանիլի, հասմիկի և ճանդանի արբեցնող խառնուրդ: Իդեալական է երեկոյան օգտագործման համար:"
    }
  },
  {
    id: 6,
    name: {
      en: "Ocean Breeze Shampoo",
      ru: "Шампунь Ocean Breeze",
      arm: "Շամպուն Ocean Breeze"
    },
    price: 5000,
    category: "Hair",
    subcategory: "Subcategory 2",
    isNew: false,
    images: ['🧴', '🚿'],
    likesCount: 175,
    description: {
      en: "Revitalizing shampoo that brings life back to dull hair. Leaves a fresh ocean scent.",
      ru: "Восстанавливающий шампунь, возвращающий жизнь тусклым волосам. Оставляет свежий океанский аромат.",
      arm: "Վերականգնող շամպուն, որը վերադարձնում է կյանքը խամրած մազերին: Թողնում է թարմ օվկիանոսի բույր:"
    }
  },
  {
    id: 7,
    name: {
      en: "Men's Styling Clay",
      ru: "Глина для Укладки для Мужчин",
      arm: "Տղամարդկանց Մազերի Կավ"
    },
    price: 8000,
    category: "Men",
    subcategory: "Subcategory 1",
    isNew: false,
    images: ['🧔', '💇‍♂️'],
    likesCount: 95,
    description: {
      en: "Strong hold styling clay for men. Provides a natural matte finish that lasts all day.",
      ru: "Глина для укладки сильной фиксации для мужчин. Обеспечивает естественный матовый финиш на весь день.",
      arm: "Ուժեղ ֆիքսացիայով մազերի կավ տղամարդկանց համար: Ապահովում է բնական անփայլ տեսք ամբողջ օրվա ընթացքում:"
    }
  },
  {
    id: 8,
    name: {
      en: "Luxe Brand Foundation",
      ru: "Тональная Основа Luxe Brand",
      arm: "Տոնային Քսուք Luxe Brand"
    },
    price: 18000,
    category: "Brands",
    subcategory: "Subcategory 3",
    isNew: true,
    images: ['🪞', '✨'],
    likesCount: 310,
    description: {
      en: "Flawless coverage foundation from our premium luxury line. Adapts to your unique skin tone.",
      ru: "Тональная основа безупречного покрытия из нашей премиальной линии. Адаптируется к вашему уникальному тону кожи.",
      arm: "Անթերի ծածկույթով տոնային քսուք մեր պրեմիում շարքից: Հարմարվում է ձեր մաշկի եզակի երանգին:"
    }
  },
  {
    id: 9,
    name: {
      en: "Daily Moisture Cream",
      ru: "Дневной Увлажняющий Крем",
      arm: "Ամենօրյա Խոնավեցնող Կրեմ"
    },
    price: 11200,
    category: "New",
    subcategory: "Subcategory 2",
    isNew: true,
    images: ['🌞', '💧'],
    likesCount: 150,
    description: {
      en: "Lightweight daily moisturizer with SPF 30. Protects and hydrates without feeling greasy.",
      ru: "Легкий ежедневный увлажняющий крем с SPF 30. Защищает и увлажняет без ощущения жирности.",
      arm: "Թեթև ամենօրյա խոնավեցնող կրեմ SPF 30-ով: Պաշտպանում և խոնավեցնում է առանց յուղոտության զգացողության:"
    }
  },
  {
    id: 10,
    name: {
      en: "Volume Mascara",
      ru: "Объемная Тушь",
      arm: "Ծավալային Թարթչաներկ"
    },
    price: 6000,
    category: "Makeup",
    subcategory: "Subcategory 3",
    isNew: false,
    images: ['👁️', '✨'],
    likesCount: 220,
    description: {
      en: "Intense black mascara that thickens and lengthens lashes for a dramatic look.",
      ru: "Интенсивная черная тушь, которая утолщает и удлиняет ресницы для драматичного взгляда.",
      arm: "Ինտենսիվ սև թարթչաներկ, որը հաստացնում և երկարացնում է թարթիչները տպավորիչ տեսքի համար:"
    }
  }
];
