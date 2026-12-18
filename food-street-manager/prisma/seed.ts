import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export interface PrizeItem {
  [key: string]: string | number | boolean;
  id: string;
  label: string;
  probability: number;
  isWinning: boolean;
}

const DEFAULT_PRIZES_WHEEL: PrizeItem[] = [
  { id: "p1", label: "Menu Roll'Wich ou Pizza Senior Offert", probability: 5, isWinning: true },
  { id: "p2", label: "Sandwich Cheese Naan Offert", probability: 10, isWinning: true },
  { id: "p3", label: "Box Snacks (Mozza Sticks / Tenders)", probability: 25, isWinning: true },
  { id: "p4", label: "Boisson 33cl au choix Offerte", probability: 35, isWinning: true },
  { id: "p5", label: "Tiramisu Maison ou Tarte au Daim", probability: 15, isWinning: true },
  { id: "p6", label: "Dommage ! Retentez bientôt", probability: 10, isWinning: false },
];

const DEFAULT_PRIZES_SCRATCH: PrizeItem[] = [
  { id: "s1", label: "Pizza Senior Food Street Offerte", probability: 5, isWinning: true },
  { id: "s2", label: "Menu Sandwich Escalope du Chef", probability: 15, isWinning: true },
  { id: "s3", label: "Tiramisu Caramel Spéculoos / Nutella", probability: 25, isWinning: true },
  { id: "s4", label: "Boisson Fraîche 33cl Offerte", probability: 40, isWinning: true },
  { id: "s5", label: "Perdu cette fois-ci !", probability: 15, isWinning: false },
];

const DEFAULT_PRIZES_BOX: PrizeItem[] = [
  { id: "b1", label: "2 Pizzas Senior au choix Offertes", probability: 3, isWinning: true },
  { id: "b2", label: "Menu Roll'Wich Bombay ou Montagnard", probability: 12, isWinning: true },
  { id: "b3", label: "Portion Oignon Rings + Mozza Sticks", probability: 35, isWinning: true },
  { id: "b4", label: "Tarte au Daim Offerte", probability: 35, isWinning: true },
  { id: "b5", label: "Boîte vide... À la semaine prochaine !", probability: 15, isWinning: false },
];

async function main() {
  console.log("🌱 Initialisation complète Food Street Évry (Site Public + POS Manager + Options + Stocks + Livraisons)...");

  const initialPassword =
    process.env.MANAGER_INITIAL_PASSWORD ||
    process.env.ADMIN_INITIAL_PASSWORD ||
    "FoodStreetEvry91!Admin";
  const managerHash = await bcrypt.hash(initialPassword, 12);
  const managerPinHash = await bcrypt.hash("0000", 12);

  // 1. Compte Gérant (MANAGER)
  const manager = await prisma.staffUser.upsert({
    where: { email: "gerant@foodstreet-evry.fr" },
    update: {
      passwordHash: managerHash,
      pinCodeHash: managerPinHash,
      role: "MANAGER",
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
    create: {
      name: "Gérant Food Street Évry",
      email: "gerant@foodstreet-evry.fr",
      passwordHash: managerHash,
      pinCodeHash: managerPinHash,
      role: "MANAGER",
      isActive: true,
    },
  });
  console.log(`✅ Compte Gérant initialisé : ${manager.email} (PIN: 0000)`);

  // 2. Compte Caissier de démo (CASHIER)
  const cashierPassHash = await bcrypt.hash("CaisseFoodStreet91!", 12);
  const cashierPinHash = await bcrypt.hash("1234", 12);

  const cashier = await prisma.staffUser.upsert({
    where: { email: "caisse1@foodstreet-evry.fr" },
    update: {
      passwordHash: cashierPassHash,
      pinCodeHash: cashierPinHash,
      role: "CASHIER",
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
    create: {
      name: "Caissier #1 (Bras de Fer)",
      email: "caisse1@foodstreet-evry.fr",
      passwordHash: cashierPassHash,
      pinCodeHash: cashierPinHash,
      role: "CASHIER",
      isActive: true,
    },
  });
  console.log(`✅ Compte Caissier initialisé : ${cashier.email} (PIN: 1234)`);

  // 3. StoreSettings par défaut
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      autoDisableDishesOnStockout: true,
    },
  });

  // 4. Catalogue : 20 produits si absents
  const existingMenuCount = await prisma.menuItem.count();
  if (existingMenuCount === 0) {
    const realMenuItems = [
      {
        name: "Pizza Food Street (Signature)",
        description:
          "Base crème fraîche, mozzarella fondante, poulet tandoori mariné et oignons. Disponible en Junior (7,50€), Senior (9,50€) ou Mega (14,50€). Prix affiché : taille Senior.",
        priceCents: 950,
        category: "Pizzas",
        imageUrl: "/images/menu/pizza-food-street.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 40,
        lowStockAlert: 5,
      },
      {
        name: "Pizza Évry",
        description:
          "Base crème fraîche, mozzarella, escalope de poulet tendre, champignons frais, pommes de terre et olives. Taille Senior (Offre 2 Pizzas Senior à 18€ en magasin).",
        priceCents: 950,
        category: "Pizzas",
        imageUrl: "/images/menu/pizza-evry.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 35,
        lowStockAlert: 5,
      },
      {
        name: "Pizza Cannibale",
        description:
          "Sauce barbecue savoureuse, mozzarella, merguez, viande hachée et poulet mariné. Cuite au four à la commande (Taille Senior).",
        priceCents: 950,
        category: "Pizzas",
        imageUrl: "/images/menu/pizza-cannibale.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 30,
        lowStockAlert: 5,
      },
      {
        name: "Pizza Cheezy Mixte (4 Fromages)",
        description:
          "Sauce tomate, mozzarella, brie fondant, chèvre et fromage à raclette. Taille Senior (Junior à 7,00€ en restaurant).",
        priceCents: 900,
        category: "Pizzas",
        imageUrl: "/images/menu/pizza-cheezy-mixte.jpg",
        isPopular: false,
        isVegetarian: true,
        isSpicy: false,
        stockQuantity: 25,
        lowStockAlert: 5,
      },
      {
        name: "Pizza Chèvre Miel",
        description:
          "Base crème fraîche onctueuse, mozzarella filante, bûche de chèvre et filet de miel doux (Taille Senior).",
        priceCents: 950,
        category: "Pizzas",
        imageUrl: "/images/menu/pizza-chevre-miel.jpg",
        isPopular: false,
        isVegetarian: true,
        isSpicy: false,
        stockQuantity: 25,
        lowStockAlert: 5,
      },
      {
        name: "Pizza Orientale",
        description:
          "Sauce tomate, mozzarella, merguez grillées, poivrons, oignons et œuf (Taille Senior — Junior à 6,50€).",
        priceCents: 850,
        category: "Pizzas",
        imageUrl: "/images/menu/pizza-orientale.jpg",
        isPopular: false,
        isVegetarian: false,
        isSpicy: true,
        stockQuantity: 30,
        lowStockAlert: 5,
      },
      {
        name: "Menu Sandwich Escalope du Chef",
        description:
          "Pain ou Cheese Naan moelleux fait minute : escalope de poulet marinée, champignons, œuf, fromage et crème fraîche. Servi en Menu avec frites chaudes et boisson 33cl (Seul : 7,50€).",
        priceCents: 850,
        category: "Sandwichs & Naans",
        imageUrl: "/images/menu/sandwich-escalope-chef.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 50,
        lowStockAlert: 8,
      },
      {
        name: "Menu Sandwich Cordon Tandoori",
        description:
          "Garni d'un cordon bleu croustillant et de poulet tikka tandoori juteux + fromage, servi en pain classique ou Cheese Naan avec frites et boisson 33cl (Seul : 7,50€).",
        priceCents: 850,
        category: "Sandwichs & Naans",
        imageUrl: "/images/menu/sandwich-cordon-tandoori.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: true,
        stockQuantity: 45,
        lowStockAlert: 8,
      },
      {
        name: "Menu Sandwich Radical",
        description:
          "Double steak 45g + 1 cordon bleu entier et fromage fondant. Servi en Menu complet avec frites et boisson 33cl (Seul : 7,50€).",
        priceCents: 850,
        category: "Sandwichs & Naans",
        imageUrl: "/images/menu/sandwich-radical.jpg",
        isPopular: false,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 30,
        lowStockAlert: 5,
      },
      {
        name: "Menu Sandwich Buffalo / Triples-S",
        description:
          "Au choix : Buffalo (2 steaks 45g, œuf, bacon Halal) ou Triples-S (3 steaks 45g, fromage). Servi avec frites et boisson 33cl (Seul : 7,00€).",
        priceCents: 800,
        category: "Sandwichs & Naans",
        imageUrl: "/images/menu/sandwich-buffalo-triples.jpg",
        isPopular: false,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 30,
        lowStockAlert: 5,
      },
      {
        name: "Menu Sandwich Cordon Bleu 1",
        description:
          "Le classique économique : 1 cordon bleu doré, fromage, crudités et sauce au choix. Servi avec frites et boisson 33cl (Seul : 6,00€).",
        priceCents: 700,
        category: "Sandwichs & Naans",
        imageUrl: "/images/menu/sandwich-cordon-bleu.jpg",
        isPopular: false,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 35,
        lowStockAlert: 5,
      },
      {
        name: "Menu Roll'Wich Montagnard",
        description:
          "Escalope de poulet tendre, pommes de terre, oignons frits, fromage à raclette et mozzarella gratinée. Servi en Menu avec frites et boisson.",
        priceCents: 950,
        category: "Roll'Wichs & Tacos",
        imageUrl: "/images/menu/rollwich-montagnard.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 40,
        lowStockAlert: 5,
      },
      {
        name: "Menu Roll'Wich Bombay (Tandoori)",
        description:
          "Poulet Tandoori mariné aux épices, poivrons, olives, mozzarella et cheddar fondant. Servi en Menu avec frites et boisson.",
        priceCents: 950,
        category: "Roll'Wichs & Tacos",
        imageUrl: "/images/menu/rollwich-bombay.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: true,
        stockQuantity: 40,
        lowStockAlert: 5,
      },
      {
        name: "Menu Roll'Wich Food Street (4 Steaks)",
        description:
          "Le Roll'Wich ultra-généreux : 4 steaks de 45g, bacon grillé, mozzarella et cheddar. Servi en Menu avec frites et boisson.",
        priceCents: 950,
        category: "Roll'Wichs & Tacos",
        imageUrl: "/images/menu/rollwich-food-street.jpg",
        isPopular: false,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 25,
        lowStockAlert: 5,
      },
      {
        name: "Menu Roll'Wich Hot-N-Spicy",
        description:
          "Merguez, poulet épicé, piments jalapeños, sauce Tabasco, mozzarella et cheddar. Servi en Menu avec frites et boisson.",
        priceCents: 950,
        category: "Roll'Wichs & Tacos",
        imageUrl: "/images/menu/rollwich-hot-spicy.jpg",
        isPopular: false,
        isVegetarian: false,
        isSpicy: true,
        stockQuantity: 25,
        lowStockAlert: 5,
      },
      {
        name: "Assiette Mix Snacks (Tenders, Mozza Sticks, Oignon Rings)",
        description:
          "Nos snacks croustillants à partager : Tenders de poulet, Mozza Sticks filants, Oignon Rings, Cheese Balls ou Jalapeños panés avec sauces au choix.",
        priceCents: 600,
        category: "Snacks & Salades",
        imageUrl: "/images/menu/assiette-mix-snacks.jpg",
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
        stockQuantity: 35,
        lowStockAlert: 5,
      },
      {
        name: "Formule Salade Fraîcheur + Boisson 33cl",
        description:
          "Salade composée préparée à la demande accompagnée d'une boisson 33cl fraîche.",
        priceCents: 600,
        category: "Snacks & Salades",
        imageUrl: "/images/menu/formule-salade-fraicheur.jpg",
        isPopular: false,
        isVegetarian: true,
        isSpicy: false,
        stockQuantity: 20,
        lowStockAlert: 4,
      },
      {
        name: "Tiramisu au Choix (Spéculoos, Oreo, Daim, Nutella)",
        description:
          "Tiramisu gourmand préparé avec soin : parfum Caramel Spéculoos, Oreo, Daim ou Nutella au choix.",
        priceCents: 300,
        category: "Desserts & Boissons",
        imageUrl: "/images/menu/tiramisu-maison.jpg",
        isPopular: true,
        isVegetarian: true,
        isSpicy: false,
        stockQuantity: 24,
        lowStockAlert: 5,
      },
      {
        name: "Tarte au Daim Croquante",
        description:
          "La véritable part de Tarte au Daim fondante et croquante au caramel et chocolat au lait.",
        priceCents: 300,
        category: "Desserts & Boissons",
        imageUrl: "/images/menu/tarte-au-daim.jpg",
        isPopular: false,
        isVegetarian: true,
        isSpicy: false,
        stockQuantity: 20,
        lowStockAlert: 4,
      },
      {
        name: "Boisson Fraîche 33cl au Choix",
        description:
          "Canette 33cl ultra-fraîche servie bien glacée (Coca-Cola, Coca Zéro, Oasis Tropical, Ice Tea Pêche, Sprite, Fanta).",
        priceCents: 200,
        category: "Desserts & Boissons",
        imageUrl: "/images/menu/boissons-fraiches-33cl.jpg",
        isPopular: false,
        isVegetarian: true,
        isSpicy: false,
        stockQuantity: 120,
        lowStockAlert: 15,
      },
    ];
    await prisma.menuItem.createMany({ data: realMenuItems });
    console.log(`✅ 20 produits initialisés.`);
  }

  // 5. Ingrédients Essentiels & Stocks Pro
  const ingredientsSeed = [
    { name: "Poulet Tandoori Mariné", unit: "kg", currentStock: 18.5, minStockAlert: 5, isEssential: true },
    { name: "Escalope de Poulet Fraîche", unit: "kg", currentStock: 16.0, minStockAlert: 5, isEssential: true },
    { name: "Pâte à Pizza Fraîche", unit: "portions", currentStock: 65, minStockAlert: 15, isEssential: true },
    { name: "Pain Cheese Naan", unit: "pièces", currentStock: 55, minStockAlert: 12, isEssential: true },
    { name: "Steak Haché 45g Halal", unit: "pièces", currentStock: 90, minStockAlert: 20, isEssential: true },
    { name: "Cordon Bleu Halal", unit: "pièces", currentStock: 42, minStockAlert: 10, isEssential: true },
    { name: "Mozzarella Filante", unit: "kg", currentStock: 14.0, minStockAlert: 4, isEssential: true },
    { name: "Frites Maison", unit: "kg", currentStock: 28.0, minStockAlert: 8, isEssential: true },
    { name: "Sauce Algérienne", unit: "L", currentStock: 6.5, minStockAlert: 2, isEssential: false },
    { name: "Sauce Samouraï", unit: "L", currentStock: 5.0, minStockAlert: 1.5, isEssential: false },
    { name: "Merguez Grillées", unit: "kg", currentStock: 8.5, minStockAlert: 3, isEssential: true },
    { name: "Canettes Boissons 33cl", unit: "pièces", currentStock: 140, minStockAlert: 24, isEssential: false },
  ];

  const ingMap = new Map<string, string>();
  for (const ing of ingredientsSeed) {
    const saved = await prisma.ingredient.upsert({
      where: { name: ing.name },
      update: {},
      create: {
        name: ing.name,
        unit: ing.unit,
        currentStock: ing.currentStock,
        minStockAlert: ing.minStockAlert,
        isEssential: ing.isEssential,
        isActive: true,
      },
    });
    ingMap.set(ing.name, saved.id);
  }
  console.log(`✅ ${ingMap.size} ingrédients professionnels initialisés.`);

  // Lier les plats aux ingrédients critiques
  const allDishes = await prisma.menuItem.findMany();
  for (const dish of allDishes) {
    const links: { ingredientName: string; qty: number; critical: boolean }[] = [];
    if (dish.category === "Pizzas") {
      links.push({ ingredientName: "Pâte à Pizza Fraîche", qty: 1, critical: true });
      links.push({ ingredientName: "Mozzarella Filante", qty: 0.18, critical: true });
      if (dish.name.includes("Food Street")) {
        links.push({ ingredientName: "Poulet Tandoori Mariné", qty: 0.15, critical: true });
      }
      if (dish.name.includes("Évry")) {
        links.push({ ingredientName: "Escalope de Poulet Fraîche", qty: 0.15, critical: true });
      }
      if (dish.name.includes("Orientale") || dish.name.includes("Cannibale")) {
        links.push({ ingredientName: "Merguez Grillées", qty: 0.15, critical: true });
      }
    } else if (dish.category === "Sandwichs & Naans") {
      links.push({ ingredientName: "Pain Cheese Naan", qty: 1, critical: true });
      links.push({ ingredientName: "Frites Maison", qty: 0.2, critical: false });
      if (dish.name.includes("Escalope")) {
        links.push({ ingredientName: "Escalope de Poulet Fraîche", qty: 0.16, critical: true });
      }
      if (dish.name.includes("Tandoori")) {
        links.push({ ingredientName: "Poulet Tandoori Mariné", qty: 0.15, critical: true });
        links.push({ ingredientName: "Cordon Bleu Halal", qty: 1, critical: true });
      }
      if (dish.name.includes("Cordon Bleu 1")) {
        links.push({ ingredientName: "Cordon Bleu Halal", qty: 1, critical: true });
      }
      if (dish.name.includes("Radical") || dish.name.includes("Buffalo")) {
        links.push({ ingredientName: "Steak Haché 45g Halal", qty: 2, critical: true });
      }
    } else if (dish.category === "Roll'Wichs & Tacos") {
      links.push({ ingredientName: "Pain Cheese Naan", qty: 1, critical: true });
      links.push({ ingredientName: "Mozzarella Filante", qty: 0.12, critical: true });
      if (dish.name.includes("Bombay")) {
        links.push({ ingredientName: "Poulet Tandoori Mariné", qty: 0.16, critical: true });
      } else if (dish.name.includes("Montagnard")) {
        links.push({ ingredientName: "Escalope de Poulet Fraîche", qty: 0.16, critical: true });
      } else if (dish.name.includes("4 Steaks")) {
        links.push({ ingredientName: "Steak Haché 45g Halal", qty: 4, critical: true });
      } else if (dish.name.includes("Spicy")) {
        links.push({ ingredientName: "Merguez Grillées", qty: 0.15, critical: true });
      }
    }

    for (const l of links) {
      const ingredientId = ingMap.get(l.ingredientName);
      if (!ingredientId) continue;
      await prisma.menuItemIngredient.upsert({
        where: {
          menuItemId_ingredientId: {
            menuItemId: dish.id,
            ingredientId,
          },
        },
        update: {
          quantityRequired: l.qty,
          isCritical: l.critical,
        },
        create: {
          menuItemId: dish.id,
          ingredientId,
          quantityRequired: l.qty,
          isCritical: l.critical,
        },
      });
    }
  }
  console.log(`✅ Recettes & liaisons MenuItem <-> Ingredient configurées.`);

  // 6. Groupes d'Options & Personnalisation des Plats (OptionGroup & OptionItem)
  const existingGroupsCount = await prisma.optionGroup.count();
  if (existingGroupsCount === 0) {
    const pizzasIds = allDishes.filter((d) => d.category === "Pizzas").map((d) => ({ id: d.id }));
    const sandwichsAndRollsIds = allDishes
      .filter((d) => d.category === "Sandwichs & Naans" || d.category === "Roll'Wichs & Tacos")
      .map((d) => ({ id: d.id }));
    const snacksIds = allDishes
      .filter((d) => d.category === "Snacks & Salades")
      .map((d) => ({ id: d.id }));
    const allSavoryIds = [...pizzasIds, ...sandwichsAndRollsIds, ...snacksIds];

    // Groupe 1 : Taille & Base Pizza
    await prisma.optionGroup.create({
      data: {
        name: "Taille & Format Pizza",
        type: "SINGLE",
        isRequired: true,
        maxSelections: 1,
        sortOrder: 1,
        menuItems: { connect: pizzasIds },
        items: {
          create: [
            { name: "Taille Senior (Standard 33cm)", priceCents: 0, isAvailable: true },
            { name: "Taille Mega Familiale (40cm)", priceCents: 500, isAvailable: true },
            { name: "Pâte Fine Croustillante", priceCents: 0, isAvailable: true },
          ],
        },
      },
    });

    // Groupe 2 : Formule & Pain (Sandwichs & Roll'Wichs)
    await prisma.optionGroup.create({
      data: {
        name: "Choix du Pain & Formule",
        type: "SINGLE",
        isRequired: true,
        maxSelections: 1,
        sortOrder: 1,
        menuItems: { connect: sandwichsAndRollsIds },
        items: {
          create: [
            {
              name: "Menu Complet en Pain Cheese Naan (Frites + Boisson 33cl)",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Pain Cheese Naan"),
            },
            {
              name: "Menu Complet en Pain Classique (Frites + Boisson 33cl)",
              priceCents: 0,
              isAvailable: true,
            },
            {
              name: "Menu Maxi Frites Cheddar + Boisson 33cl",
              priceCents: 150,
              isAvailable: true,
              ingredientId: ingMap.get("Frites Maison"),
            },
          ],
        },
      },
    });

    // Groupe 3 : Retirer un ingrédient (Crudités / Oignons)
    await prisma.optionGroup.create({
      data: {
        name: "Retirer un ingrédient (Personnalisation)",
        type: "MULTIPLE",
        isRequired: false,
        maxSelections: 5,
        sortOrder: 2,
        menuItems: { connect: [...pizzasIds, ...sandwichsAndRollsIds] },
        items: {
          create: [
            { name: "Sans Oignons", priceCents: 0, isAvailable: true },
            { name: "Sans Tomates", priceCents: 0, isAvailable: true },
            { name: "Sans Salade", priceCents: 0, isAvailable: true },
            { name: "Sans Olives", priceCents: 0, isAvailable: true },
            { name: "Cuisson Bien Cuit", priceCents: 0, isAvailable: true },
          ],
        },
      },
    });

    // Groupe 4 : Choix des Sauces (2 sauces offertes)
    await prisma.optionGroup.create({
      data: {
        name: "Choix des Sauces (Max 2 offertes)",
        type: "MULTIPLE",
        isRequired: false,
        maxSelections: 2,
        sortOrder: 3,
        menuItems: { connect: [...sandwichsAndRollsIds, ...snacksIds] },
        items: {
          create: [
            {
              name: "Sauce Algérienne",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Sauce Algérienne"),
            },
            {
              name: "Sauce Samouraï",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Sauce Samouraï"),
            },
            { name: "Sauce Biggy Burger", priceCents: 0, isAvailable: true },
            { name: "Sauce Blanche Maison", priceCents: 0, isAvailable: true },
            { name: "Sauce Barbecue", priceCents: 0, isAvailable: true },
            { name: "Sauce Curry Mango", priceCents: 0, isAvailable: true },
            { name: "Mayonnaise / Ketchup", priceCents: 0, isAvailable: true },
          ],
        },
      },
    });

    // Groupe 5 : Suppléments Gourmands
    await prisma.optionGroup.create({
      data: {
        name: "Suppléments Fromages & Viandes",
        type: "MULTIPLE",
        isRequired: false,
        maxSelections: 4,
        sortOrder: 4,
        menuItems: { connect: allSavoryIds },
        items: {
          create: [
            { name: "Supplément Cheddar Fondant", priceCents: 100, isAvailable: true },
            {
              name: "Supplément Mozzarella Gratinée",
              priceCents: 150,
              isAvailable: true,
              ingredientId: ingMap.get("Mozzarella Filante"),
            },
            { name: "Supplément Boursin / Chèvre", priceCents: 120, isAvailable: true },
            { name: "Supplément Œuf / Bacon Halal", priceCents: 120, isAvailable: true },
            {
              name: "Supplément Poulet Tandoori",
              priceCents: 200,
              isAvailable: true,
              ingredientId: ingMap.get("Poulet Tandoori Mariné"),
            },
            {
              name: "Supplément Steak 45g",
              priceCents: 150,
              isAvailable: true,
              ingredientId: ingMap.get("Steak Haché 45g Halal"),
            },
          ],
        },
      },
    });

    // Groupe 6 : Choix de la Boisson 33cl
    await prisma.optionGroup.create({
      data: {
        name: "Boisson Fraîche 33cl",
        type: "SINGLE",
        isRequired: false,
        maxSelections: 1,
        sortOrder: 5,
        menuItems: { connect: allSavoryIds },
        items: {
          create: [
            {
              name: "Coca-Cola Original 33cl",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Canettes Boissons 33cl"),
            },
            {
              name: "Coca-Cola Zéro 33cl",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Canettes Boissons 33cl"),
            },
            {
              name: "Oasis Tropical 33cl",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Canettes Boissons 33cl"),
            },
            {
              name: "Lipton Ice Tea Pêche 33cl",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Canettes Boissons 33cl"),
            },
            {
              name: "Fanta Orange / Sprite 33cl",
              priceCents: 0,
              isAvailable: true,
              ingredientId: ingMap.get("Canettes Boissons 33cl"),
            },
          ],
        },
      },
    });

    // Groupe 7 : Touche Sucrée / Dessert à prix réduit
    await prisma.optionGroup.create({
      data: {
        name: "Ajouter un Dessert Gourmand",
        type: "MULTIPLE",
        isRequired: false,
        maxSelections: 2,
        sortOrder: 6,
        menuItems: { connect: allSavoryIds },
        items: {
          create: [
            { name: "Tiramisu Maison Caramel Spéculoos", priceCents: 250, isAvailable: true },
            { name: "Tiramisu Maison Nutella / Oreo", priceCents: 250, isAvailable: true },
            { name: "Véritable Tarte au Daim", priceCents: 250, isAvailable: true },
          ],
        },
      },
    });

    console.log(`✅ 7 Groupes d'options (Formules, Sauces, Sans ingrédient, Suppléments, Boissons, Desserts) créés et liés aux plats.`);
  }

  // 7. Exemple de Livraison Fournisseur & Mouvements de stock
  const existingDeliveriesCount = await prisma.supplierDelivery.count();
  if (existingDeliveriesCount === 0) {
    const pouletId = ingMap.get("Poulet Tandoori Mariné");
    const mozzaId = ingMap.get("Mozzarella Filante");
    const fritesId = ingMap.get("Frites Maison");
    const boissonsId = ingMap.get("Canettes Boissons 33cl");

    if (pouletId && mozzaId && fritesId && boissonsId) {
      await prisma.supplierDelivery.create({
        data: {
          supplierName: "Metro Cash & Carry / Boucherie Halal Évry",
          invoiceRef: "FAC-2026-0891",
          totalCostCents: 34500, // 345,00 €
          notes: "Livraison hebdomadaire viandes marinées, mozzarella bloc et boissons.",
          items: {
            create: [
              { ingredientId: pouletId, quantityReceived: 15, unitCostCents: 850 },
              { ingredientId: mozzaId, quantityReceived: 10, unitCostCents: 690 },
              { ingredientId: fritesId, quantityReceived: 20, unitCostCents: 240 },
              { ingredientId: boissonsId, quantityReceived: 96, unitCostCents: 65 },
            ],
          },
        },
      });

      await prisma.stockMovement.createMany({
        data: [
          {
            ingredientId: pouletId,
            type: "DELIVERY",
            quantityDelta: 15,
            reason: "Réception livraison FAC-2026-0891",
            staffUserId: manager.id,
          },
          {
            ingredientId: mozzaId,
            type: "DELIVERY",
            quantityDelta: 10,
            reason: "Réception livraison FAC-2026-0891",
            staffUserId: manager.id,
          },
        ],
      });
      console.log(`✅ Livraison fournisseur initiale & mouvements de stock enregistrés.`);
    }
  }

  // 8. Session de caisse ouverte par défaut si aucune n'existe
  const openSession = await prisma.cashRegisterSession.findFirst({
    where: { status: "OPEN" },
  });
  if (!openSession) {
    await prisma.cashRegisterSession.create({
      data: {
        openedById: manager.id,
        openingFloatCents: 15000,
        expectedCashCents: 15000,
        status: "OPEN",
        notes: "Session d'ouverture automatique",
      },
    });
    console.log(`✅ Session de caisse initiale ouverte (Fond : 150,00 €).`);
  }

  // 9. Promotion & Mini-jeux si absents
  const promoCount = await prisma.promotionConfig.count();
  if (promoCount === 0) {
    await prisma.promotionConfig.create({
      data: {
        title: "Grand Tirage du Mois Food Street Évry",
        subtitle: "14 Place du 19 Mars 1962 — Gare de Bras de Fer (RER D)",
        description:
          "Partagez votre avis sur nos Pizzas, Cheese Naans ou Roll'Wichs en 30 secondes et recevez votre code promo immédiat !",
        promoType: "MONTHLY_RAFFLE",
        prizeLabel: "1 Menu Roll'Wich ou 1 Pizza Senior offerte chaque semaine",
        googleReviewUrl:
          "https://search.google.com/local/writereview?placeid=ChIJVVa6fbDg5UcRfgep4aZ7ID4",
        isActive: true,
      },
    });
  }

  const gamesCount = await prisma.miniGameConfig.count();
  if (gamesCount === 0) {
    await prisma.miniGameConfig.createMany({
      data: [
        {
          slug: "wheel-of-fortune",
          name: "La Roue Food Street",
          description:
            "Tournez la roue Food Street et tentez de gagner une Pizza Senior, un Cheese Naan ou un Menu Roll'Wich !",
          isActive: true,
          cooldownDays: 7,
          prizesJson: DEFAULT_PRIZES_WHEEL,
        },
        {
          slug: "scratch-card",
          name: "Ticket à Gratter Bras de Fer",
          description:
            "Grattez votre ticket digital pour découvrir votre récompense immédiate en caisse.",
          isActive: true,
          cooldownDays: 7,
          prizesJson: DEFAULT_PRIZES_SCRATCH,
        },
        {
          slug: "mystery-box",
          name: "La Mystery Box Food Street",
          description:
            "Ouvrez l'une des 3 boîtes mystères Food Street et repartez avec votre cadeau !",
          isActive: true,
          cooldownDays: 7,
          prizesJson: DEFAULT_PRIZES_BOX,
        },
      ],
    });
  }

  console.log("🚀 Seed partagé Food Street Évry terminé avec succès !");
}

main()
  .catch((e) => {
    console.error("Erreur lors du seed :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
