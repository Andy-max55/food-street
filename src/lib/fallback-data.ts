export interface FallbackOptionItem {
  id: string;
  name: string;
  priceCents: number;
  isAvailable: boolean;
}

export interface FallbackOptionGroup {
  id: string;
  name: string;
  type: "SINGLE" | "MULTIPLE";
  isRequired: boolean;
  maxSelections: number | null;
  sortOrder: number;
  items: FallbackOptionItem[];
}

export interface FallbackMenuItem {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  imageUrl: string;
  isPopular: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  isAvailable: boolean;
  optionGroups?: FallbackOptionGroup[];
}

export const DEFAULT_OPTION_GROUPS_BY_CATEGORY: Record<string, FallbackOptionGroup[]> = {
  Pizzas: [
    {
      id: "grp-pizza-size",
      name: "Taille & Format Pizza",
      type: "SINGLE",
      isRequired: true,
      maxSelections: 1,
      sortOrder: 1,
      items: [
        { id: "opt-p-senior", name: "Taille Senior (Standard 33cm)", priceCents: 0, isAvailable: true },
        { id: "opt-p-mega", name: "Taille Mega Familiale (40cm)", priceCents: 500, isAvailable: true },
        { id: "opt-p-fine", name: "Pâte Fine Croustillante", priceCents: 0, isAvailable: true },
      ],
    },
    {
      id: "grp-remove-ing",
      name: "Retirer un ingrédient (Personnalisation)",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 5,
      sortOrder: 2,
      items: [
        { id: "opt-rm-oignon", name: "Sans Oignons", priceCents: 0, isAvailable: true },
        { id: "opt-rm-olive", name: "Sans Olives", priceCents: 0, isAvailable: true },
        { id: "opt-rm-biencuit", name: "Cuisson Bien Cuit", priceCents: 0, isAvailable: true },
      ],
    },
    {
      id: "grp-supplements",
      name: "Suppléments Fromages & Viandes",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 4,
      sortOrder: 3,
      items: [
        { id: "opt-sup-mozza", name: "Supplément Mozzarella Gratinée", priceCents: 150, isAvailable: true },
        { id: "opt-sup-cheddar", name: "Supplément Cheddar Fondant", priceCents: 100, isAvailable: true },
        { id: "opt-sup-poulet", name: "Supplément Poulet Tandoori", priceCents: 200, isAvailable: true },
        { id: "opt-sup-oeuf", name: "Supplément Œuf / Bacon Halal", priceCents: 120, isAvailable: true },
      ],
    },
    {
      id: "grp-boisson",
      name: "Boisson Fraîche 33cl",
      type: "SINGLE",
      isRequired: false,
      maxSelections: 1,
      sortOrder: 4,
      items: [
        { id: "opt-b-coca", name: "Coca-Cola Original 33cl", priceCents: 0, isAvailable: true },
        { id: "opt-b-zero", name: "Coca-Cola Zéro 33cl", priceCents: 0, isAvailable: true },
        { id: "opt-b-oasis", name: "Oasis Tropical 33cl", priceCents: 0, isAvailable: true },
        { id: "opt-b-icetea", name: "Lipton Ice Tea Pêche 33cl", priceCents: 0, isAvailable: true },
      ],
    },
    {
      id: "grp-dessert",
      name: "Ajouter un Dessert Gourmand",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 2,
      sortOrder: 5,
      items: [
        { id: "opt-d-tira-spec", name: "Tiramisu Maison Caramel Spéculoos", priceCents: 250, isAvailable: true },
        { id: "opt-d-tira-nut", name: "Tiramisu Maison Nutella / Oreo", priceCents: 250, isAvailable: true },
        { id: "opt-d-daim", name: "Véritable Tarte au Daim", priceCents: 250, isAvailable: true },
      ],
    },
  ],
  "Sandwichs & Naans": [
    {
      id: "grp-formule-pain",
      name: "Choix du Pain & Formule",
      type: "SINGLE",
      isRequired: true,
      maxSelections: 1,
      sortOrder: 1,
      items: [
        { id: "opt-f-naan", name: "Menu Complet en Pain Cheese Naan (Frites + Boisson 33cl)", priceCents: 0, isAvailable: true },
        { id: "opt-f-classique", name: "Menu Complet en Pain Classique (Frites + Boisson 33cl)", priceCents: 0, isAvailable: true },
        { id: "opt-f-cheddar", name: "Menu Maxi Frites Cheddar + Boisson 33cl", priceCents: 150, isAvailable: true },
      ],
    },
    {
      id: "grp-remove-ing",
      name: "Retirer un ingrédient (Personnalisation)",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 5,
      sortOrder: 2,
      items: [
        { id: "opt-rm-oignon", name: "Sans Oignons", priceCents: 0, isAvailable: true },
        { id: "opt-rm-tomate", name: "Sans Tomates", priceCents: 0, isAvailable: true },
        { id: "opt-rm-salade", name: "Sans Salade", priceCents: 0, isAvailable: true },
        { id: "opt-rm-biencuit", name: "Cuisson Bien Cuit", priceCents: 0, isAvailable: true },
      ],
    },
    {
      id: "grp-sauces",
      name: "Choix des Sauces (Max 2 offertes)",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 2,
      sortOrder: 3,
      items: [
        { id: "opt-s-alg", name: "Sauce Algérienne", priceCents: 0, isAvailable: true },
        { id: "opt-s-sam", name: "Sauce Samouraï", priceCents: 0, isAvailable: true },
        { id: "opt-s-biggy", name: "Sauce Biggy Burger", priceCents: 0, isAvailable: true },
        { id: "opt-s-blanche", name: "Sauce Blanche Maison", priceCents: 0, isAvailable: true },
        { id: "opt-s-bbq", name: "Sauce Barbecue", priceCents: 0, isAvailable: true },
        { id: "opt-s-curry", name: "Sauce Curry Mango", priceCents: 0, isAvailable: true },
      ],
    },
    {
      id: "grp-supplements",
      name: "Suppléments Fromages & Viandes",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 4,
      sortOrder: 4,
      items: [
        { id: "opt-sup-cheddar", name: "Supplément Cheddar Fondant", priceCents: 100, isAvailable: true },
        { id: "opt-sup-mozza", name: "Supplément Mozzarella Gratinée", priceCents: 150, isAvailable: true },
        { id: "opt-sup-boursin", name: "Supplément Boursin / Chèvre", priceCents: 120, isAvailable: true },
        { id: "opt-sup-steak", name: "Supplément Steak 45g", priceCents: 150, isAvailable: true },
      ],
    },
    {
      id: "grp-boisson",
      name: "Boisson Fraîche 33cl",
      type: "SINGLE",
      isRequired: false,
      maxSelections: 1,
      sortOrder: 5,
      items: [
        { id: "opt-b-coca", name: "Coca-Cola Original 33cl", priceCents: 0, isAvailable: true },
        { id: "opt-b-zero", name: "Coca-Cola Zéro 33cl", priceCents: 0, isAvailable: true },
        { id: "opt-b-oasis", name: "Oasis Tropical 33cl", priceCents: 0, isAvailable: true },
        { id: "opt-b-icetea", name: "Lipton Ice Tea Pêche 33cl", priceCents: 0, isAvailable: true },
      ],
    },
    {
      id: "grp-dessert",
      name: "Ajouter un Dessert Gourmand",
      type: "MULTIPLE",
      isRequired: false,
      maxSelections: 2,
      sortOrder: 6,
      items: [
        { id: "opt-d-tira-spec", name: "Tiramisu Maison Caramel Spéculoos", priceCents: 250, isAvailable: true },
        { id: "opt-d-tira-nut", name: "Tiramisu Maison Nutella / Oreo", priceCents: 250, isAvailable: true },
        { id: "opt-d-daim", name: "Véritable Tarte au Daim", priceCents: 250, isAvailable: true },
      ],
    },
  ],
};

DEFAULT_OPTION_GROUPS_BY_CATEGORY["Roll'Wichs & Tacos"] =
  DEFAULT_OPTION_GROUPS_BY_CATEGORY["Sandwichs & Naans"];

export const FALLBACK_MENU_ITEMS: FallbackMenuItem[] = [
  {
    id: "fs-item-1",
    name: "Pizza Food Street (Signature)",
    description:
      "Base crème fraîche, mozzarella fondante, poulet tandoori mariné et oignons. Disponible en Junior (7,50€), Senior (9,50€) ou Mega (14,50€). Prix affiché : taille Senior.",
    priceCents: 950,
    category: "Pizzas",
    imageUrl: "/images/menu/pizza-food-street.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Pizzas"],
  },
  {
    id: "fs-item-2",
    name: "Pizza Évry",
    description:
      "Base crème fraîche, mozzarella, escalope de poulet tendre, champignons frais, pommes de terre et olives. Taille Senior (Offre 2 Pizzas Senior à 18€ en magasin).",
    priceCents: 950,
    category: "Pizzas",
    imageUrl: "/images/menu/pizza-evry.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Pizzas"],
  },
  {
    id: "fs-item-3",
    name: "Pizza Cannibale",
    description:
      "Sauce barbecue savoureuse, mozzarella, merguez, viande hachée et poulet mariné. Cuite au four à la commande (Taille Senior).",
    priceCents: 950,
    category: "Pizzas",
    imageUrl: "/images/menu/pizza-cannibale.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Pizzas"],
  },
  {
    id: "fs-item-4",
    name: "Pizza Cheezy Mixte (4 Fromages)",
    description:
      "Sauce tomate, mozzarella, brie fondant, chèvre et fromage à raclette. Taille Senior (Junior à 7,00€ en restaurant).",
    priceCents: 900,
    category: "Pizzas",
    imageUrl: "/images/menu/pizza-cheezy-mixte.jpg",
    isPopular: false,
    isVegetarian: true,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Pizzas"],
  },
  {
    id: "fs-item-5",
    name: "Pizza Chèvre Miel",
    description:
      "Base crème fraîche onctueuse, mozzarella filante, bûche de chèvre et filet de miel doux (Taille Senior).",
    priceCents: 950,
    category: "Pizzas",
    imageUrl: "/images/menu/pizza-chevre-miel.jpg",
    isPopular: false,
    isVegetarian: true,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Pizzas"],
  },
  {
    id: "fs-item-6",
    name: "Pizza Orientale",
    description:
      "Sauce tomate, mozzarella, merguez grillées, poivrons, oignons et œuf (Taille Senior — Junior à 6,50€).",
    priceCents: 850,
    category: "Pizzas",
    imageUrl: "/images/menu/pizza-orientale.jpg",
    isPopular: false,
    isVegetarian: false,
    isSpicy: true,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Pizzas"],
  },
  {
    id: "fs-item-7",
    name: "Menu Sandwich Escalope du Chef",
    description:
      "Pain ou Cheese Naan moelleux fait minute : escalope de poulet marinée, champignons, œuf, fromage et crème fraîche. Servi en Menu avec frites chaudes et boisson 33cl (Seul : 7,50€).",
    priceCents: 850,
    category: "Sandwichs & Naans",
    imageUrl: "/images/menu/sandwich-escalope-chef.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Sandwichs & Naans"],
  },
  {
    id: "fs-item-8",
    name: "Menu Sandwich Cordon Tandoori",
    description:
      "Garni d'un cordon bleu croustillant et de poulet tikka tandoori juteux + fromage, servi en pain classique ou Cheese Naan avec frites et boisson 33cl (Seul : 7,50€).",
    priceCents: 850,
    category: "Sandwichs & Naans",
    imageUrl: "/images/menu/sandwich-cordon-tandoori.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: true,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Sandwichs & Naans"],
  },
  {
    id: "fs-item-9",
    name: "Menu Sandwich Radical",
    description:
      "Double steak 45g + 1 cordon bleu entier et fromage fondant. Servi en Menu complet avec frites et boisson 33cl (Seul : 7,50€).",
    priceCents: 850,
    category: "Sandwichs & Naans",
    imageUrl: "/images/menu/sandwich-radical.jpg",
    isPopular: false,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Sandwichs & Naans"],
  },
  {
    id: "fs-item-10",
    name: "Menu Sandwich Buffalo / Triples-S",
    description:
      "Au choix : Buffalo (2 steaks 45g, œuf, bacon Halal) ou Triples-S (3 steaks 45g, fromage). Servi avec frites et boisson 33cl (Seul : 7,00€).",
    priceCents: 800,
    category: "Sandwichs & Naans",
    imageUrl: "/images/menu/sandwich-buffalo-triples.jpg",
    isPopular: false,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Sandwichs & Naans"],
  },
  {
    id: "fs-item-11",
    name: "Menu Sandwich Cordon Bleu 1",
    description:
      "Le classique économique : 1 cordon bleu doré, fromage, crudités et sauce au choix. Servi avec frites et boisson 33cl (Seul : 6,00€).",
    priceCents: 700,
    category: "Sandwichs & Naans",
    imageUrl: "/images/menu/sandwich-cordon-bleu.jpg",
    isPopular: false,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Sandwichs & Naans"],
  },
  {
    id: "fs-item-12",
    name: "Menu Roll'Wich Montagnard",
    description:
      "Escalope de poulet tendre, pommes de terre, oignons frits, fromage à raclette et mozzarella gratinée. Servi en Menu avec frites et boisson.",
    priceCents: 950,
    category: "Roll'Wichs & Tacos",
    imageUrl: "/images/menu/rollwich-montagnard.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Roll'Wichs & Tacos"],
  },
  {
    id: "fs-item-13",
    name: "Menu Roll'Wich Bombay (Tandoori)",
    description:
      "Poulet Tandoori mariné aux épices, poivrons, olives, mozzarella et cheddar fondant. Servi en Menu avec frites et boisson.",
    priceCents: 950,
    category: "Roll'Wichs & Tacos",
    imageUrl: "/images/menu/rollwich-bombay.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: true,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Roll'Wichs & Tacos"],
  },
  {
    id: "fs-item-14",
    name: "Menu Roll'Wich Food Street (4 Steaks)",
    description:
      "Le Roll'Wich ultra-généreux : 4 steaks de 45g, bacon grillé, mozzarella et cheddar. Servi en Menu avec frites et boisson.",
    priceCents: 950,
    category: "Roll'Wichs & Tacos",
    imageUrl: "/images/menu/rollwich-food-street.jpg",
    isPopular: false,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Roll'Wichs & Tacos"],
  },
  {
    id: "fs-item-15",
    name: "Menu Roll'Wich Hot-N-Spicy",
    description:
      "Merguez, poulet épicé, piments jalapeños, sauce Tabasco, mozzarella et cheddar. Servi en Menu avec frites et boisson.",
    priceCents: 950,
    category: "Roll'Wichs & Tacos",
    imageUrl: "/images/menu/rollwich-hot-spicy.jpg",
    isPopular: false,
    isVegetarian: false,
    isSpicy: true,
    isAvailable: true,
    optionGroups: DEFAULT_OPTION_GROUPS_BY_CATEGORY["Roll'Wichs & Tacos"],
  },
  {
    id: "fs-item-16",
    name: "Assiette Mix Snacks (Tenders, Mozza Sticks, Oignon Rings)",
    description:
      "Nos snacks croustillants à partager : Tenders de poulet, Mozza Sticks filants, Oignon Rings, Cheese Balls ou Jalapeños panés avec sauces au choix.",
    priceCents: 600,
    category: "Snacks & Salades",
    imageUrl: "/images/menu/assiette-mix-snacks.jpg",
    isPopular: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
  },
  {
    id: "fs-item-17",
    name: "Formule Salade Fraîcheur + Boisson 33cl",
    description:
      "Salade composée préparée à la demande accompagnée d'une boisson 33cl fraîche.",
    priceCents: 600,
    category: "Snacks & Salades",
    imageUrl: "/images/menu/formule-salade-fraicheur.jpg",
    isPopular: false,
    isVegetarian: true,
    isSpicy: false,
    isAvailable: true,
  },
  {
    id: "fs-item-18",
    name: "Tiramisu au Choix (Spéculoos, Oreo, Daim, Nutella)",
    description:
      "Tiramisu gourmand préparé avec soin : parfum Caramel Spéculoos, Oreo, Daim ou Nutella au choix.",
    priceCents: 300,
    category: "Desserts & Boissons",
    imageUrl: "/images/menu/tiramisu-maison.jpg",
    isPopular: true,
    isVegetarian: true,
    isSpicy: false,
    isAvailable: true,
  },
  {
    id: "fs-item-19",
    name: "Tarte au Daim Croquante",
    description:
      "La véritable part de Tarte au Daim fondante et croquante au caramel et chocolat au lait.",
    priceCents: 300,
    category: "Desserts & Boissons",
    imageUrl: "/images/menu/tarte-au-daim.jpg",
    isPopular: false,
    isVegetarian: true,
    isSpicy: false,
    isAvailable: true,
  },
  {
    id: "fs-item-20",
    name: "Boisson Fraîche 33cl au Choix",
    description:
      "Canette 33cl ultra-fraîche servie bien glacée (Coca-Cola, Coca Zéro, Oasis Tropical, Ice Tea Pêche, Sprite, Fanta).",
    priceCents: 200,
    category: "Desserts & Boissons",
    imageUrl: "/images/menu/boissons-fraiches-33cl.jpg",
    isPopular: false,
    isVegetarian: true,
    isSpicy: false,
    isAvailable: true,
  },
];

export const FALLBACK_PROMOTION_CONFIG = {
  id: "promo-default",
  title: "Grand Tirage du Mois Food Street Évry",
  subtitle: "14 Place du 19 Mars 1962 — Gare de Bras de Fer (RER D)",
  description:
    "Partagez votre avis sur nos Pizzas, Cheese Naans ou Roll'Wichs en 30 secondes et recevez votre code promo immédiat !",
  promoType: "MONTHLY_RAFFLE" as const,
  prizeLabel: "1 Menu Roll'Wich ou 1 Pizza Senior offerte chaque semaine",
  googleReviewUrl:
    "https://search.google.com/local/writereview?placeid=ChIJVVa6fbDg5UcRfgep4aZ7ID4",
  isActive: true,
};

export const FALLBACK_MINI_GAMES = [
  {
    id: "game-1",
    slug: "wheel-of-fortune",
    name: "La Roue Food Street",
    description:
      "Tournez la roue Food Street et tentez de gagner une Pizza Senior, un Cheese Naan ou un Menu Roll'Wich !",
    isActive: false,
    cooldownDays: 7,
    prizesJson: [
      { id: "p1", label: "Menu Roll'Wich ou Pizza Senior Offert", probability: 5, isWinning: true },
      { id: "p2", label: "Sandwich Cheese Naan Offert", probability: 10, isWinning: true },
      { id: "p3", label: "Box Snacks (Mozza Sticks / Tenders)", probability: 25, isWinning: true },
      { id: "p4", label: "Boisson 33cl au choix Offerte", probability: 35, isWinning: true },
      { id: "p5", label: "Tiramisu Maison ou Tarte au Daim", probability: 15, isWinning: true },
      { id: "p6", label: "Dommage ! Retentez bientôt", probability: 10, isWinning: false },
    ],
  },
  {
    id: "game-2",
    slug: "scratch-card",
    name: "Ticket à Gratter Bras de Fer",
    description:
      "Grattez votre ticket digital pour découvrir votre récompense immédiate en caisse.",
    isActive: false,
    cooldownDays: 7,
    prizesJson: [
      { id: "s1", label: "Pizza Senior Food Street Offerte", probability: 5, isWinning: true },
      { id: "s2", label: "Menu Sandwich Escalope du Chef", probability: 15, isWinning: true },
      { id: "s3", label: "Tiramisu Caramel Spéculoos / Nutella", probability: 25, isWinning: true },
      { id: "s4", label: "Boisson Fraîche 33cl Offerte", probability: 40, isWinning: true },
      { id: "s5", label: "Perdu cette fois-ci !", probability: 15, isWinning: false },
    ],
  },
  {
    id: "game-3",
    slug: "mystery-box",
    name: "La Mystery Box Food Street",
    description:
      "Ouvrez l'une des 3 boîtes mystères Food Street et repartez avec votre cadeau !",
    isActive: false,
    cooldownDays: 7,
    prizesJson: [
      { id: "b1", label: "2 Pizzas Senior au choix Offertes", probability: 3, isWinning: true },
      { id: "b2", label: "Menu Roll'Wich Bombay ou Montagnard", probability: 12, isWinning: true },
      { id: "b3", label: "Portion Oignon Rings + Mozza Sticks", probability: 35, isWinning: true },
      { id: "b4", label: "Tarte au Daim Offerte", probability: 35, isWinning: true },
      { id: "b5", label: "Boîte vide... À la semaine prochaine !", probability: 15, isWinning: false },
    ],
  },
];

export function formatPriceEuros(priceCents: number): string {
  return (priceCents / 100).toFixed(2).replace(".", ",") + " €";
}
