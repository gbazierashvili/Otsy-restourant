'use strict';

// Seeds the database with the default admin user, restaurant settings,
// menu categories and a realistic trilingual demo menu.
// Run: npm run seed

const db = require('./db');
const auth = require('./auth');

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'OtsY2024!admin';

function reset() {
  db.exec(`
    DELETE FROM dishes;
    DELETE FROM categories;
    DELETE FROM settings;
    DELETE FROM users;
    DELETE FROM sqlite_sequence WHERE name IN ('dishes','categories','users');
  `);
}

function seedAdmin() {
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run(ADMIN_USER, auth.hashPassword(ADMIN_PASS), 'owner');
}

function seedSettings() {
  const settings = {
    phone: '500 50 20 20',
    address_ka: 'იოანე შავთელის ქ. 20, ძველი თბილისი, 0105',
    address_en: '20 Ioane Shavteli St, Old Tbilisi, 0105',
    address_ru: 'ул. Иоане Шавтели 20, Старый Тбилиси, 0105',
    hours: '13:00 – 23:00',
    facebook: 'https://www.facebook.com/OtsY20',
    instagram: '',
    hero_image: '',
    about_ka: 'OtsY (ოცი) — ბუტიკ რესტორანია ძველი თბილისის გულში. შეფი გიორგი ნინუა ქართულ რეცეპტებს ევროპული ტექნიკით ხელახლა ქმნის. ინტიმური დარბაზი, ფრთხილად შერჩეული ინგრედიენტები და უმაღლესი მომსახურება.',
    about_en: 'OtsY is a chef-driven boutique restaurant in the heart of Old Tbilisi. Chef Giorgi Ninua reimagines Georgian recipes with European technique — an intimate dining room, carefully sourced ingredients and exceptional service.',
    about_ru: 'OtsY — бутик-ресторан в самом сердце Старого Тбилиси. Шеф-повар Гиорги Ниуа переосмысливает грузинские рецепты с европейской техникой — уютный зал, тщательно отобранные ингредиенты и безупречный сервис.',
  };
  const stmt = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(settings)) stmt.run(k, v);
}

const CATEGORIES = [
  { slug: 'starters', name_ka: 'ცივი კერძები', name_en: 'Starters', name_ru: 'Закуски', sort_order: 1 },
  { slug: 'salads', name_ka: 'სალათები', name_en: 'Salads', name_ru: 'Салаты', sort_order: 2 },
  { slug: 'khachapuri', name_ka: 'ხაჭაპური და პური', name_en: 'Khachapuri & Bread', name_ru: 'Хачапури и хлеб', sort_order: 3 },
  { slug: 'mains', name_ka: 'ცხელი კერძები', name_en: 'Main Courses', name_ru: 'Горячие блюда', sort_order: 4 },
  { slug: 'desserts', name_ka: 'დესერტები', name_en: 'Desserts', name_ru: 'Десерты', sort_order: 5 },
  { slug: 'drinks', name_ka: 'სასმელები', name_en: 'Drinks', name_ru: 'Напитки', sort_order: 6 },
];

// price in GEL (whole lari)
const DISHES = {
  starters: [
    { name_ka: 'OtsY-ის პურის კალათა', name_en: 'OtsY Bread Basket', name_ru: 'Хлебная корзина OtsY',
      desc_ka: 'ტკბილი სიმინდის პური, ბრტყელი ლავაში და დადუღებული აჯიკის დიპი', desc_en: 'Sweet cornbread, flat lavash and fermented ajika dip', desc_ru: 'Сладкий кукурузный хлеб, тонкий лаваш и ферментированный аджика-дип',
      price: 18, is_vegetarian: 1, is_signature: 1 },
    { name_ka: 'მტირალა პომიდორი', name_en: 'Crying Tomato', name_ru: 'Плачущий помидор',
      desc_ka: 'მზიური პომიდორი, მწვანილის კრემი კეშიუდან', desc_en: 'Heirloom tomatoes with cashew herb cream', desc_ru: 'Помидоры с травяным кремом из кешью',
      price: 26, is_vegetarian: 1, is_signature: 1 },
    { name_ka: 'ფხალი', name_en: 'Pkhali Trio', name_ru: 'Пхали ассорти',
      desc_ka: 'სეზონური ბოსტნეული ნიგვზის პასტითა და სანელებლებით', desc_en: 'Seasonal roasted vegetables with walnut paste and spices', desc_ru: 'Сезонные овощи с ореховой пастой и специями',
      price: 22, is_vegetarian: 1, is_gluten_free: 1 },
    { name_ka: 'ჩაჩაში დამარილებული ორაგული', name_en: 'Chacha-Cured Salmon', name_ru: 'Лосось в чаче',
      desc_ka: 'სახლის დამარილებული ორაგული, არაჟანი და კოჭა', desc_en: 'House chacha-cured salmon with crème and dill', desc_ru: 'Лосось домашнего посола в чаче со сметаной и укропом',
      price: 34, is_gluten_free: 1 },
  ],
  salads: [
    { name_ka: 'თხის ყველის სალათი', name_en: 'Goat Cheese Salad', name_ru: 'Салат с козьим сыром',
      desc_ka: 'მწვანილი, ხილის ნაჭრები და კარამელიზებული თესლი', desc_en: 'Greens, fresh fruit slices and caramelized seeds', desc_ru: 'Зелень, ломтики фруктов и карамелизированные семечки',
      price: 28, is_vegetarian: 1, is_gluten_free: 1, is_signature: 1 },
    { name_ka: 'კიტრისა და პომიდვრის სალათი', name_en: 'Cucumber & Tomato Salad', name_ru: 'Салат из огурцов и помидоров',
      desc_ka: 'კლასიკური სალათი ქინძითა და თხილის აჯიკით', desc_en: 'Classic salad with coriander and hazelnut ajika', desc_ru: 'Классический салат с кинзой и ореховой аджикой',
      price: 24, is_vegetarian: 1, is_gluten_free: 1 },
    { name_ka: 'კიბორჩხალისა და ავოკადოს სალათი', name_en: 'Crab & Avocado Salad', name_ru: 'Салат с крабом и авокадо',
      desc_ka: 'ნედლი კიბორჩხალა, ავოკადო და ციტრუსის დრესინგი', desc_en: 'Fresh crab, avocado and citrus dressing', desc_ru: 'Краб, авокадо и цитрусовая заправка',
      price: 38 },
  ],
  khachapuri: [
    { name_ka: 'მაწვნის ცომის ხაჭაპური', name_en: 'Matsoni Dough Khachapuri', name_ru: 'Хачапури на мацони',
      desc_ka: 'მაწვნის ცომი, სამი სახის ქართული ყველი', desc_en: 'Matsoni yogurt dough with three Georgian cheeses', desc_ru: 'Тесто на мацони с тремя грузинскими сырами',
      price: 26, is_vegetarian: 1, is_signature: 1 },
    { name_ka: 'შებოლილი ყველის ხაჭაპური', name_en: 'Smoked Cheese Khachapuri', name_ru: 'Хачапури с копчёным сыром',
      desc_ka: 'თხელი ცომი, შებოლილი ყველის კომპლექსური ღინი', desc_en: 'Thin dough with a complex smoked cheese filling', desc_ru: 'Тонкое тесто со сложной начинкой из копчёного сыра',
      price: 30, is_vegetarian: 1 },
  ],
  mains: [
    { name_ka: 'საფერავში დამზადებული ლოყები', name_en: 'Saperavi Braised Beef Cheeks', name_ru: 'Говяжьи щёки в Саперави',
      desc_ka: 'ნელ-ნელა მოშუშული საქონლის ლოყები, კარტოფილის პიურე', desc_en: 'Slow-braised beef cheeks in Saperavi wine, silky potato mash', desc_ru: 'Томлёные говяжьи щёки в вине Саперави, картофельное пюре',
      price: 52, is_gluten_free: 1, is_signature: 1 },
    { name_ka: 'ცხვრის ფილე შემწვარი ბოსტნეულით', name_en: 'Lamb Fillet with Charred Vegetables', name_ru: 'Филе ягнёнка с овощами гриль',
      desc_ka: 'ცხვრის ფილე, ნახშირზე შემწვარი სეზონური ბოსტნეული', desc_en: 'Lamb fillet with charred seasonal vegetables', desc_ru: 'Филе ягнёнка с обугленными сезонными овощами',
      price: 58, is_gluten_free: 1, is_signature: 1 },
    { name_ka: 'შქმერული', name_en: 'Chicken Shkmeruli', name_ru: 'Шкмерули',
      desc_ka: 'ქათამი ნივრის კარამელის სოუსში', desc_en: 'Chicken in garlic caramel sauce', desc_ru: 'Курица в чесночно-карамельном соусе',
      price: 42, is_gluten_free: 1 },
    { name_ka: 'ბორჯომული კალმახი', name_en: 'Borjomi Trout', name_ru: 'Боржомская форель',
      desc_ka: 'კალმახი შემწვარი სატაცურით', desc_en: 'Trout with grilled asparagus', desc_ru: 'Форель с жареной спаржей',
      price: 46, is_gluten_free: 1 },
    { name_ka: 'ნიორ-კარაქში მოშუშული კრევეტები', name_en: 'Coriander Garlic Butter Prawns', name_ru: 'Креветки в чесночном масле',
      desc_ka: 'წვნიანი კრევეტები არომატულ ნივრის კარაქის სოუსში', desc_en: 'Juicy prawns in fragrant garlic butter sauce', desc_ru: 'Сочные креветки в ароматном чесночном масле',
      price: 48, is_gluten_free: 1 },
  ],
  desserts: [
    { name_ka: 'ფახლავა', name_en: 'Baklava', name_ru: 'Пахлава',
      desc_ka: 'სახლის ფახლავა თაფლითა და ნიგვზით', desc_en: 'House baklava with honey and walnuts', desc_ru: 'Домашняя пахлава с мёдом и грецкими орехами',
      price: 18, is_vegetarian: 1 },
    { name_ka: 'კრემ-ბრიულე', name_en: 'Crème Brûlée', name_ru: 'Крем-брюле',
      desc_ka: 'ვანილის კრემი კარამელის ქერქით', desc_en: 'Vanilla custard with caramelized crust', desc_ru: 'Ванильный крем с карамельной корочкой',
      price: 20, is_vegetarian: 1, is_gluten_free: 1 },
    { name_ka: 'ჩიზქეიქი', name_en: 'Cheesecake', name_ru: 'Чизкейк',
      desc_ka: 'ნაზი ჩიზქეიქი სეზონური კენკრით', desc_en: 'Silky cheesecake with seasonal berries', desc_ru: 'Нежный чизкейк с сезонными ягодами',
      price: 22, is_vegetarian: 1 },
  ],
  drinks: [
    { name_ka: 'ლიმონათი', name_en: 'Homemade Lemonade', name_ru: 'Домашний лимонад',
      desc_ka: 'ტარხუნა, მსხალი ან ღვია', desc_en: 'Tarragon, pear or lime', desc_ru: 'Тархун, груша или лайм',
      price: 12, is_vegetarian: 1, is_gluten_free: 1 },
    { name_ka: 'ჭური ჩინებული (ჭიქა)', name_en: 'Churi Chinebuli (glass)', name_ru: 'Чури Чинебули (бокал)',
      desc_ka: 'მშრალი თეთრი ღვინო', desc_en: 'Dry white wine', desc_ru: 'Сухое белое вино',
      price: 16, is_vegetarian: 1, is_gluten_free: 1 },
    { name_ka: 'საფერავი ორგო (ჭიქა)', name_en: 'Orgo Saperavi (glass)', name_ru: 'Орго Саперави (бокал)',
      desc_ka: 'მშრალი წითელი ღვინო', desc_en: 'Dry red wine', desc_ru: 'Сухое красное вино',
      price: 18, is_vegetarian: 1, is_gluten_free: 1 },
    { name_ka: 'ყავა', name_en: 'Coffee', name_ru: 'Кофе',
      desc_ka: 'ესპრესო / კაპუჩინო / ფლეთ უაითი', desc_en: 'Espresso / cappuccino / flat white', desc_ru: 'Эспрессо / капучино / флэт уайт',
      price: 9, is_vegetarian: 1, is_gluten_free: 1 },
  ],
};

function seedMenu() {
  const catStmt = db.prepare(
    'INSERT INTO categories (slug, name_ka, name_en, name_ru, sort_order, is_active) VALUES (?,?,?,?,?,1)'
  );
  const dishStmt = db.prepare(
    `INSERT INTO dishes
      (category_id, name_ka, name_en, name_ru, desc_ka, desc_en, desc_ru,
       price, image, is_vegetarian, is_gluten_free, is_signature, is_available, sort_order)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)`
  );

  for (const c of CATEGORIES) {
    const info = catStmt.run(c.slug, c.name_ka, c.name_en, c.name_ru, c.sort_order);
    const catId = info.lastInsertRowid;
    const list = DISHES[c.slug] || [];
    list.forEach((d, i) => {
      dishStmt.run(
        catId, d.name_ka, d.name_en, d.name_ru,
        d.desc_ka || '', d.desc_en || '', d.desc_ru || '',
        d.price, d.image || '',
        d.is_vegetarian ? 1 : 0, d.is_gluten_free ? 1 : 0, d.is_signature ? 1 : 0,
        i + 1
      );
    });
  }
}

// Wipes everything and reseeds the demo menu. Destructive — only run
// explicitly via `npm run seed`.
function seedAll() {
  reset();
  seedAdmin();
  seedSettings();
  seedMenu();
}

// Seeds ONLY if the database has no users yet (first boot on a fresh volume).
// Never deletes existing data, so it is safe to call on every startup.
function seedIfEmpty() {
  const row = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  if (row.n === 0) {
    seedAll();
    console.log('Database was empty — seeded with demo menu.');
    return true;
  }
  return false;
}

module.exports = { seedAll, seedIfEmpty, ADMIN_USER, ADMIN_PASS };

// When run directly (`npm run seed`) perform a full destructive reseed.
if (require.main === module) {
  seedAll();
  console.log('Seed complete.');
  console.log(`  Admin login: ${ADMIN_USER} / ${ADMIN_PASS}`);
  console.log(`  Categories: ${CATEGORIES.length}`);
  const count = db.prepare('SELECT COUNT(*) AS n FROM dishes').get();
  console.log(`  Dishes: ${count.n}`);
}
