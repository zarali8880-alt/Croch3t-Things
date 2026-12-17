import { db, runMigrations, withTransaction } from './database.js';

const PERMISSIONS: Array<{ key: string; module: string; description: string }> = [
  { key: 'dashboard.view', module: 'Dashboard', description: 'View business overview dashboard' },
  { key: 'products.view', module: 'Products', description: 'View products list' },
  { key: 'products.create', module: 'Products', description: 'Create new products' },
  { key: 'products.edit', module: 'Products', description: 'Edit product details & images' },
  { key: 'products.delete', module: 'Products', description: 'Delete products' },
  { key: 'products.view_cost', module: 'Products', description: 'View sensitive product cost price' },
  { key: 'products.manage_prices', module: 'Products', description: 'Update product pricing' },
  { key: 'categories.manage', module: 'Categories', description: 'Create, edit, delete categories' },
  { key: 'inventory.view', module: 'Inventory', description: 'View stock & raw materials' },
  { key: 'inventory.adjust', module: 'Inventory', description: 'Adjust stock & materials' },
  { key: 'orders.view', module: 'Orders', description: 'View customer orders' },
  { key: 'orders.update_status', module: 'Orders', description: 'Update order & shipping status' },
  { key: 'orders.cancel', module: 'Orders', description: 'Cancel orders & release stock' },
  { key: 'custom_orders.view', module: 'Custom Orders', description: 'View custom order requests' },
  { key: 'custom_orders.manage', module: 'Custom Orders', description: 'Quote & convert custom orders' },
  { key: 'customers.view', module: 'Customers', description: 'View customer profiles' },
  { key: 'customers.edit', module: 'Customers', description: 'Edit customer notes & details' },
  { key: 'customers.export', module: 'Customers', description: 'Export customer data' },
  { key: 'coupons.manage', module: 'Marketing', description: 'Manage coupons & discounts' },
  { key: 'shipping.manage', module: 'Shipping', description: 'Manage shipping zones & shipments' },
  { key: 'payments.view', module: 'Finance', description: 'View payment transactions' },
  { key: 'payments.verify', module: 'Finance', description: 'Verify manual payments' },
  { key: 'payments.refund', module: 'Finance', description: 'Record order refunds' },
  { key: 'reviews.moderate', module: 'Reviews', description: 'Approve, reject & delete reviews' },
  { key: 'content.edit', module: 'Website', description: 'Edit homepage, banners, FAQs & policies' },
  { key: 'newsletter.view', module: 'Newsletter', description: 'View & export newsletter subscribers' },
  { key: 'reports.view', module: 'Reports', description: 'View sales & analytics reports' },
  { key: 'reports.export', module: 'Reports', description: 'Export reports' },
  { key: 'security.manage_users', module: 'Security', description: 'Manage admin users & roles' },
  { key: 'security.view_logs', module: 'Security', description: 'View admin activity audit logs' },
  { key: 'settings.manage', module: 'Settings', description: 'Manage business & store settings' },
  { key: 'backups.manage', module: 'Security', description: 'Create & manage database backups' },
];

const ROLES: Array<{ slug: string; name: string; description: string; perms: string[] }> = [
  {
    slug: 'super_admin',
    name: 'Super Admin / Owner',
    description: 'Full unrestricted access including admin users, cost prices, settings, and backups.',
    perms: PERMISSIONS.map((p) => p.key),
  },
  {
    slug: 'store_manager',
    name: 'Store Manager',
    description: 'Day-to-day store operations excluding user security & backups.',
    perms: PERMISSIONS.map((p) => p.key).filter(
      (k) => !['security.manage_users', 'backups.manage'].includes(k)
    ),
  },
  {
    slug: 'product_manager',
    name: 'Product Manager',
    description: 'Manage products, categories, pricing, and inventory.',
    perms: [
      'dashboard.view',
      'products.view',
      'products.create',
      'products.edit',
      'products.delete',
      'products.manage_prices',
      'categories.manage',
      'inventory.view',
      'inventory.adjust',
    ],
  },
  {
    slug: 'order_manager',
    name: 'Order Manager',
    description: 'Manage orders, fulfillment, shipping, and customer notes.',
    perms: [
      'dashboard.view',
      'orders.view',
      'orders.update_status',
      'orders.cancel',
      'shipping.manage',
      'customers.view',
      'customers.edit',
      'payments.view',
    ],
  },
  {
    slug: 'custom_order_manager',
    name: 'Custom Order Manager',
    description: 'Review custom requests, prepare quotations, and convert approved quotes.',
    perms: [
      'dashboard.view',
      'custom_orders.view',
      'custom_orders.manage',
      'orders.view',
      'customers.view',
      'products.view',
    ],
  },
  {
    slug: 'inventory_manager',
    name: 'Inventory Manager',
    description: 'Track stock levels, movements, and raw craft materials.',
    perms: ['dashboard.view', 'products.view', 'inventory.view', 'inventory.adjust'],
  },
  {
    slug: 'content_manager',
    name: 'Content Manager',
    description: 'Manage website CMS, banners, gallery, FAQs, reviews, and newsletter.',
    perms: [
      'dashboard.view',
      'content.edit',
      'reviews.moderate',
      'newsletter.view',
      'categories.manage',
      'products.view',
    ],
  },
  {
    slug: 'customer_support',
    name: 'Customer Support',
    description: 'View orders, custom requests, customers, and moderate reviews.',
    perms: [
      'dashboard.view',
      'orders.view',
      'custom_orders.view',
      'customers.view',
      'customers.edit',
      'reviews.moderate',
    ],
  },
  {
    slug: 'finance_manager',
    name: 'Finance Manager',
    description: 'Verify payments, record refunds, view cost prices, and export financial reports.',
    perms: [
      'dashboard.view',
      'products.view',
      'products.view_cost',
      'orders.view',
      'payments.view',
      'payments.verify',
      'payments.refund',
      'coupons.manage',
      'reports.view',
      'reports.export',
    ],
  },
  {
    slug: 'read_only_analyst',
    name: 'Read-only Analyst',
    description: 'View dashboard, orders, products, customers, and reports without modification rights.',
    perms: [
      'dashboard.view',
      'products.view',
      'orders.view',
      'custom_orders.view',
      'inventory.view',
      'customers.view',
      'payments.view',
      'reports.view',
    ],
  },
];

export async function seedDatabase(): Promise<void> {
  await runMigrations();

  const alreadySeeded = await db.get<{ roles_c: number; perms_c: number; settings_c: number }>(
    `SELECT
       (SELECT COUNT(*) FROM roles) AS roles_c,
       (SELECT COUNT(*) FROM permissions) AS perms_c,
       (SELECT COUNT(*) FROM business_settings) AS settings_c`
  );
  if (
    Number(alreadySeeded?.roles_c ?? 0) >= ROLES.length &&
    Number(alreadySeeded?.perms_c ?? 0) >= PERMISSIONS.length &&
    Number(alreadySeeded?.settings_c ?? 0) > 0
  ) {
    return;
  }

  await withTransaction(async () => {
    // 1. Batch Seed Permissions & Roles
    const permPlaceholders = PERMISSIONS.map(() => '(?, ?, ?)').join(', ');
    await db.run(
      `INSERT INTO permissions (key, module, description) VALUES ${permPlaceholders} ON CONFLICT DO NOTHING`,
      ...PERMISSIONS.flatMap((p) => [p.key, p.module, p.description])
    );

    const rolePlaceholders = ROLES.map(() => '(?, ?, ?, 1)').join(', ');
    await db.run(
      `INSERT INTO roles (slug, name, description, is_system) VALUES ${rolePlaceholders} ON CONFLICT DO NOTHING`,
      ...ROLES.flatMap((r) => [r.slug, r.name, r.description])
    );

    const [permRows, roleRows] = await Promise.all([
      db.all<{ id: number; key: string }>(`SELECT id, key FROM permissions`),
      db.all<{ id: number; slug: string }>(`SELECT id, slug FROM roles`),
    ]);
    const permByKey = new Map(permRows.map((p) => [p.key, Number(p.id)]));
    const roleBySlug = new Map(roleRows.map((r) => [r.slug, Number(r.id)]));

    const rolePermPairs: number[] = [];
    const rolePermTuples: string[] = [];
    for (const role of ROLES) {
      const rId = roleBySlug.get(role.slug);
      if (!rId) continue;
      for (const pKey of role.perms) {
        const pId = permByKey.get(pKey);
        if (pId) {
          rolePermTuples.push('(?, ?)');
          rolePermPairs.push(rId, pId);
        }
      }
    }
    if (rolePermTuples.length > 0) {
      await db.run(
        `INSERT INTO role_permissions (role_id, permission_id) VALUES ${rolePermTuples.join(', ')} ON CONFLICT DO NOTHING`,
        ...rolePermPairs
      );
    }

    // 2. Batch Seed Categories if empty
    const catCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM categories`))?.c ?? 0);
    if (catCount === 0) {
      const seedCats = [
        ['key-rings', 'Crochet Key Rings', 'ক্রোশেট কী-রিং', 'Charming handmade flower, heart, teddy, and character key rings crafted to brighten everyday keys and bags.', 'দৈনন্দিন চাবি ও ব্যাগের সৌন্দর্য বাড়াতে হাতে তৈরি ফুল, হার্ট ও কিউট কী-রিং।', '/images/categories/key-rings.jpg', 1, 1],
        ['bags', 'Crochet Bags', 'ক্রোশেট ব্যাগ', 'Warmly textured handmade tote bags, mini handbags, daisy bags, and shoulder bags stitched for style and everyday ease.', 'নান্দনিক ও টেকসই হাতে তৈরি টোট ব্যাগ, মিনি হ্যান্ডব্যাগ, ডেইজি ব্যাগ ও শোল্ডার ব্যাগ।', '/images/categories/bags.jpg', 1, 2],
        ['flowers', 'Crochet Flowers', 'ক্রোশেট ফুল', 'Everlasting handmade crochet rose bouquets, tulip arrangements, sunflowers, and delicate single stems.', 'চিরসবুজ ও প্রাণবন্ত হাতে তৈরি গোলাপ, টিউলিপ, সূর্যমুখী ও ডেইজি ফুলের তোড়া।', '/images/categories/flowers.jpg', 1, 3],
        ['amigurumi-toys', 'Amigurumi & Toys', 'অ্যামিগুরুমি ও খেলনা', 'Soft, lovable handmade amigurumi plush companions and collectible mini characters.', 'নরম ও আদুরে হাতে তৈরি অ্যামিগুরুমি পুতুল ও মিনি ক্যারেক্টার।', '/images/categories/amigurumi.jpg', 0, 4],
        ['accessories', 'Accessories', 'অ্যাক্সেসরিজ', 'Delicate crochet hair clips, scrunchies, coasters, and wearable handmade accents.', 'হাতে তৈরি ক্রোশেট হেয়ার ক্লিপ, কোস্টার ও নান্দনিক অ্যাক্সেসরিজ।', '/images/categories/accessories.jpg', 0, 5],
        ['home-decor', 'Home Decor', 'হোম ডেকর', 'Warm crochet storage baskets, table accents, and cozy touches for your space.', 'ঘরের সৌন্দর্য বাড়াতে হাতে তৈরি ক্রোশেট বাস্কেট ও টেবিল ডেকর।', '/images/categories/home-decor.jpg', 0, 6],
        ['handmade-gifts', 'Handmade Gifts', 'হাতে তৈরি গিফট', 'Thoughtfully curated crochet gift boxes and custom keepsakes for birthdays and special moments.', 'বিশেষ দিন ও প্রিয়জনের জন্য হাতে তৈরি ক্রোশেট গিফট সেট ও স্মারক।', '/images/categories/handmade-gifts.jpg', 0, 7],
      ] as const;

      const catPlaceholders = seedCats.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      await db.run(
        `INSERT INTO categories (slug, name_en, name_bn, description_en, description_bn, image_url, is_primary, display_order)
         VALUES ${catPlaceholders} ON CONFLICT DO NOTHING`,
        ...seedCats.flat()
      );
    }

    // 3. Seed Initial Editable Products if empty
    const prodCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM products`))?.c ?? 0);
    if (prodCount === 0) {
      const catRows = await db.all<{ id: number; slug: string }>(`SELECT id, slug FROM categories`);
      const catMap = new Map(catRows.map((c) => [c.slug, Number(c.id)]));
      const catId = async (slug: string) => catMap.get(slug)!;

      const initialProducts = [
        {
          slug: 'crochet-sunflower-key-ring',
          sku: 'CT-KR-001',
          name_en: 'Sunflower Keychain',
          name_bn: 'সূর্যমুখী ক্রোশেট কী-রিং',
          short_en: 'Hand-stitched golden sunflower key ring with soft cotton yarn and sturdy metal clasp.',
          short_bn: 'নরম কটন সুতায় হাতে বোনা উজ্জ্বল সূর্যমুখী ফুল ও মজবুত মেটাল ক্ল্যাস্পযুক্ত কী-রিং।',
          full_en: 'Brighten your keys, tote bag, or backpack with this cheerful handmade crochet sunflower key ring. Carefully stitched petal by petal with soft cotton-blend yarn and finished with a durable metal keyring clasp.',
          full_bn: 'আপনার চাবি, টোট ব্যাগ বা ব্যাকপ্যাকে আনন্দের ছোঁয়া যোগ করতে হাতে তৈরি ক্রোশেট সূর্যমুখী কী-রিং।',
          catSlug: 'key-rings',
          price: 250,
          sale_price: null,
          stock: 12,
          avail: 'made_to_order',
          featured: 1,
          image: '/images/categories/key-rings.jpg',
          colors: [{ name: { en: 'Sunflower Gold', bn: 'সোনালি হলুদ' }, hex: '#EAB308' }, { name: { en: 'Warm Mustard', bn: 'সরিষা হলুদ' }, hex: '#CA8A04' }],
          sizes: [{ en: 'Standard (~7 cm)', bn: 'স্ট্যান্ডার্ড (~৭ সেমি)' }],
        },
        {
          slug: 'crochet-cherry-blossom-key-ring',
          sku: 'CT-KR-002',
          name_en: 'Cherry Blossom Keychain',
          name_bn: 'চেরি ব্লসম ক্রোশেট কী-রিং',
          short_en: 'Delicate five-petal sakura flower key ring with embroidered center accents.',
          short_bn: 'সূক্ষ্ম পাঁচ পাপড়ির চেরি ব্লসম ফুল ও এমব্রয়ডারি কেন্দ্রযুক্ত হাতে তৈরি কী-রিং।',
          full_en: 'Inspired by soft spring blossoms, this lightweight crochet flower key ring features five neat petals and delicate hand-embroidered stamen details.',
          full_bn: 'বসন্তের কোমল ফুলে অনুপ্রাণিত এই হালকা ক্রোশেট ফুলের কী-রিংটিতে রয়েছে পাঁচটি নিখুঁত পাপড়ি।',
          catSlug: 'key-rings',
          price: 250,
          sale_price: null,
          stock: 10,
          avail: 'made_to_order',
          featured: 1,
          image: '/images/products/cherry-blossom-keychain.jpg',
          colors: [{ name: { en: 'Blush Pink', bn: 'ব্লাশ পিংক' }, hex: '#F4ACB7' }, { name: { en: 'Soft Cream', bn: 'সফট ক্রিম' }, hex: '#EAD2BD' }],
          sizes: [{ en: 'Standard (~6.5 cm)', bn: 'স্ট্যান্ডার্ড (~৬.৫ সেমি)' }],
        },
        {
          slug: 'crochet-teddy-bear-key-ring',
          sku: 'CT-KR-003',
          name_en: 'Crochet Teddy Bear Key Ring',
          name_bn: 'ক্রোশেট টেডি বিয়ার কী-রিং',
          short_en: 'Cuddly miniature amigurumi bear key ring crafted with snug stitches.',
          short_bn: 'নিখুঁত অ্যামিগুরুমি স্টিচে হাতে বোনা কিউট মিনিয়েচার টেডি বিয়ার কী-রিং।',
          full_en: 'A pocket-sized handmade teddy bear amigurumi key ring with sweet stitched features and a sturdy keyring clasp.',
          full_bn: 'ছোট্ট হাতে বোনা টেডি বিয়ার অ্যামিগুরুমি কী-রিং, যা চাবি বা ব্যাগে সহজেই ঝোলানো যায়।',
          catSlug: 'key-rings',
          price: 350,
          sale_price: null,
          stock: 6,
          avail: 'made_to_order',
          featured: 0,
          image: '/images/categories/amigurumi.jpg',
          colors: [{ name: { en: 'Honey Mocha', bn: 'হানি মোকা' }, hex: '#B47B49' }],
          sizes: [{ en: 'Mini (~8 cm)', bn: 'মিনি (~৮ সেমি)' }],
        },
        {
          slug: 'daisy-crochet-tote-bag',
          sku: 'CT-BG-001',
          name_en: 'Daisy Tote Bag',
          name_bn: 'ডেইজি ক্রোশেট টোট ব্যাগ',
          short_en: 'Warm caramel crochet tote bag adorned with a raised handmade daisy blossom.',
          short_bn: 'হাতে বোনা ডেইজি ফুলের মোটিফযুক্ত উষ্ণ ক্যারামেল রঙের ক্রোশেট টোট ব্যাগ।',
          full_en: 'Designed for everyday outings, our Daisy Tote Bag combines sturdy braided handles with dense, shapely stitches and a signature handmade daisy motif.',
          full_bn: 'দৈনন্দিন ব্যবহারের জন্য উপযোগী মজবুত হাতল ও ডেইজি ফুলের কাজ করা ক্রোশেট টোট ব্যাগ।',
          catSlug: 'bags',
          price: 950,
          sale_price: 750,
          stock: 4,
          avail: 'made_to_order',
          featured: 1,
          image: '/images/categories/bags.jpg',
          colors: [{ name: { en: 'Caramel Mocha', bn: 'ক্যারামেল মোকা' }, hex: '#9A6234' }, { name: { en: 'Warm Cream', bn: 'ওয়ার্ম ক্রিম' }, hex: '#EAD2BD' }],
          sizes: [{ en: 'Medium Everyday', bn: 'মাঝারি (দৈনন্দিন)' }, { en: 'Large Tote', bn: 'বড় টোট' }],
        },
        {
          slug: 'mini-crochet-handbag',
          sku: 'CT-BG-002',
          name_en: 'Mini Crochet Handbag',
          name_bn: 'মিনি ক্রোশেট হ্যান্ডব্যাগ',
          short_en: 'Softly structured cream crochet mini handbag ideal for brunch and festive occasions.',
          short_bn: 'হালকা ও স্টাইলিশ ক্রিম রঙের মিনি ক্রোশেট হ্যান্ডব্যাগ।',
          full_en: 'A charming compact crochet handbag that holds your phone, lip balm, keys, and small essentials.',
          full_bn: 'ফোন, চাবি ও প্রয়োজনীয় ছোট জিনিস রাখার জন্য আদর্শ কমপ্যাক্ট হাতে তৈরি মিনি হ্যান্ডব্যাগ।',
          catSlug: 'bags',
          price: 680,
          sale_price: null,
          stock: 5,
          avail: 'made_to_order',
          featured: 1,
          image: '/images/banners/hero-showcase.jpg',
          colors: [{ name: { en: 'Soft Ivory', bn: 'সফট আইভরি' }, hex: '#F3E7D8' }, { name: { en: 'Blush Pink', bn: 'ব্লাশ পিংক' }, hex: '#E9BFA9' }],
          sizes: [{ en: 'Mini (~20 x 16 cm)', bn: 'মিনি (~২০ x ১৬ সেমি)' }],
        },
        {
          slug: 'crochet-tulip-bouquet',
          sku: 'CT-FL-001',
          name_en: 'Tulip Flower Bouquet',
          name_bn: 'ক্রোশেট টিউলিপ ফুলের তোড়া',
          short_en: 'Everlasting pastel pink crochet tulips with sculpted green leaves that never wilt.',
          short_bn: 'কখনও না শুকানো প্যাস্টেল গোলাপি হাতে তৈরি টিউলিপ ফুল ও সবুজ পাতার তোড়া।',
          full_en: 'Hand-crocheted petal by petal over flexible stems so you can arrange them freely in a vase or gift wrap.',
          full_bn: 'নমনীয় ডাঁটার ওপর প্রতিটি পাপড়ি হাতে বুনে তৈরি করা টিউলিপ তোড়া।',
          catSlug: 'flowers',
          price: 450,
          sale_price: null,
          stock: 8,
          avail: 'made_to_order',
          featured: 1,
          image: '/images/products/tulip-bouquet.jpg',
          colors: [{ name: { en: 'Dusty Pink', bn: 'ডাস্টি পিংক' }, hex: '#E4A7B2' }, { name: { en: 'Cream White', bn: 'ক্রিম সাদা' }, hex: '#F5EDE4' }],
          sizes: [{ en: '3 Stems', bn: '৩টি ফুল' }, { en: '5 Stems', bn: '৫টি ফুল' }, { en: '7 Stems', bn: '৭টি ফুল' }],
        },
        {
          slug: 'crochet-rose-bouquet',
          sku: 'CT-FL-002',
          name_en: 'Crochet Rose Bouquet',
          name_bn: 'ক্রোশেট গোলাপ ফুলের তোড়া',
          short_en: 'Romantic layered dusty-rose crochet blooms with delicate veined leaves.',
          short_bn: 'স্তরে স্তরে বোনা ডাস্টি-রোজ ক্রোশেট গোলাপ ও সূক্ষ্ম পাতার চিরসবুজ তোড়া।',
          full_en: 'Layered cotton-yarn rose blooms crafted to preserve a meaningful moment forever.',
          full_bn: 'বিশেষ মুহূর্তকে চিরস্থায়ী করতে স্তরে স্তরে হাতে বোনা গোলাপ ফুলের তোড়া।',
          catSlug: 'flowers',
          price: 650,
          sale_price: null,
          stock: 5,
          avail: 'made_to_order',
          featured: 1,
          image: '/images/categories/flowers.jpg',
          colors: [{ name: { en: 'Dusty Rose', bn: 'ডাস্টি রোজ' }, hex: '#C98A95' }, { name: { en: 'Ruby Red', bn: 'গাঢ় লাল' }, hex: '#9E323D' }],
          sizes: [{ en: '3 Roses', bn: '৩টি গোলাপ' }, { en: '6 Roses', bn: '৬টি গোলাপ' }],
        },
        {
          slug: 'crochet-amigurumi-bear-companion',
          sku: 'CT-AM-001',
          name_en: 'Handmade Amigurumi Bear',
          name_bn: 'হাতে তৈরি অ্যামিগুরুমি বিয়ার',
          short_en: 'Softly stuffed handmade crochet bear plushie crafted with gentle cotton yarn.',
          short_bn: 'নরম কটন সুতায় হাতে বোনা আদুরে অ্যামিগুরুমি টেডি বিয়ার পুতুল।',
          full_en: 'A sweet keepsake plush companion crafted stitch-by-stitch with hypoallergenic fiberfill.',
          full_bn: 'ডেস্ক সাজানো বা উপহার দেওয়ার জন্য হাতে তৈরি নরম অ্যামিগুরুমি পুতুল।',
          catSlug: 'amigurumi-toys',
          price: 550,
          sale_price: null,
          stock: 4,
          avail: 'made_to_order',
          featured: 0,
          image: '/images/categories/amigurumi.jpg',
          colors: [{ name: { en: 'Warm Caramel', bn: 'ওয়ার্ম ক্যারামেল' }, hex: '#B47B49' }],
          sizes: [{ en: 'Small (~12 cm)', bn: 'ছোট (~১২ সেমি)' }],
        },
        {
          slug: 'crochet-daisy-clip-coaster-set',
          sku: 'CT-AC-001',
          name_en: 'Daisy Hair Clips & Lace Coaster',
          name_bn: 'ডেইজি হেয়ার ক্লিপ ও কোস্টার সেট',
          short_en: 'Handmade daisy hair clips paired with a scalloped cream crochet mug coaster.',
          short_bn: 'হাতে বোনা ডেইজি হেয়ার ক্লিপ এবং সুন্দর স্ক্যালপড ক্রিম ক্রোশেট কোস্টার।',
          full_en: 'Add soft botanical charm to everyday hair styling and coffee tables.',
          full_bn: 'দৈনন্দিন হেয়ার স্টাইল ও কফি টেবিলে কোমল সৌন্দর্য যোগ করতে ডেইজি ক্লিপ ও লেস কোস্টার।',
          catSlug: 'accessories',
          price: 320,
          sale_price: null,
          stock: 9,
          avail: 'made_to_order',
          featured: 0,
          image: '/images/categories/accessories.jpg',
          colors: [{ name: { en: 'Ivory & Sun Yellow', bn: 'আইভরি ও হলুদ' }, hex: '#F8EDE3' }],
          sizes: [{ en: 'Set of Clips / Coaster', bn: 'ক্লিপ ও কোস্টার সেট' }],
        },
        {
          slug: 'crochet-daisy-storage-basket',
          sku: 'CT-HD-001',
          name_en: 'Two-Tone Crochet Storage Basket',
          name_bn: 'হাতে বোনা ক্রোশেট স্টোরেজ বাস্কেট',
          short_en: 'Sturdy dusty-rose and cream crochet organizer basket with a sweet daisy detail.',
          short_bn: 'ড্রেসিং টেবিল বা ডেস্ক গুছিয়ে রাখার জন্য ডেইজি ফুলসহ মজবুত ক্রোশেট বাস্কেট।',
          full_en: 'Keep skincare, jewelry, yarn, or desk essentials neatly organized inside this thick-cord handmade crochet basket.',
          full_bn: 'স্কিনকেয়ার, গহনা বা ডেস্কের জিনিস গুছিয়ে রাখার জন্য ডাবল-থিক সুতায় হাতে বোনা সুন্দর বাস্কেট।',
          catSlug: 'home-decor',
          price: 590,
          sale_price: null,
          stock: 3,
          avail: 'made_to_order',
          featured: 0,
          image: '/images/categories/home-decor.jpg',
          colors: [{ name: { en: 'Dusty Rose & Cream', bn: 'ডাস্টি রোজ ও ক্রিম' }, hex: '#D8A39D' }],
          sizes: [{ en: 'Desk Organizer (~15 cm)', bn: 'ডেস্ক অর্গানাইজার (~১৫ সেমি)' }],
        },
        {
          slug: 'handmade-crochet-gift-box',
          sku: 'CT-GF-001',
          name_en: 'Curated Crochet Keepsake Gift Box',
          name_bn: 'কিউরেটেড ক্রোশেট গিফট বক্স',
          short_en: 'Gift-ready ribbon box combining a crochet sunflower and plush heart key ring.',
          short_bn: 'সাতিন রিবন মোড়ানো বক্সে সূর্যমুখী ফুল ও হার্ট কী-রিংয়ের বিশেষ গিফট সেট।',
          full_en: 'Thoughtfully packaged in a warm keepsake box with tissue and satin ribbon.',
          full_bn: 'বিশেষ দিনের উপহারের জন্য চমৎকার প্যাকেজিংয়ে সাজানো ক্রোশেট গিফট বক্স।',
          catSlug: 'handmade-gifts',
          price: 490,
          sale_price: null,
          stock: 5,
          avail: 'made_to_order',
          featured: 0,
          image: '/images/categories/handmade-gifts.jpg',
          colors: [{ name: { en: 'Sunflower & Blush', bn: 'সূর্যমুখী ও ব্লাশ' }, hex: '#E9BFA9' }],
          sizes: [{ en: 'Boutique Gift Box', bn: 'বুটিক গিফট বক্স' }],
        },
      ];

      for (const p of initialProducts) {
        const categoryId = await catId(p.catSlug);
        const productId = await db.insertId(
          `INSERT INTO products
           (slug, sku, name_en, name_bn, short_desc_en, short_desc_bn, full_desc_en, full_desc_bn,
            category_id, price, sale_price, stock_quantity, low_stock_threshold, availability_status,
            is_featured, is_active, is_customizable, colors_json, sizes_json, is_demo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5, ?, ?, 1, 1, ?, ?, 1)`,
          p.slug,
          p.sku,
          p.name_en,
          p.name_bn,
          p.short_en,
          p.short_bn,
          p.full_en,
          p.full_bn,
          categoryId,
          p.price,
          p.sale_price,
          p.stock,
          p.avail,
          p.featured,
          JSON.stringify(p.colors),
          JSON.stringify(p.sizes)
        );
        await db.run(
          `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_main) VALUES (?, ?, ?, 0, 1)`,
          productId,
          p.image,
          p.name_en
        );
        await db.run(
          `INSERT INTO inventory (product_id, available_qty, reserved_qty, low_stock_threshold, stock_mode)
           VALUES (?, ?, 0, 5, ?)`,
          productId,
          p.stock,
          p.avail
        );
      }
    }

    // 4. Seed Shipping Zones & Payment Methods if empty
    const shipCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM shipping_zones`))?.c ?? 0);
    if (shipCount === 0) {
      await db.run(
        `INSERT INTO shipping_zones (code, label_en, label_bn, district, charge, estimated_days, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?) ON CONFLICT DO NOTHING`,
        'inside-chattogram',
        'Inside Chattogram (Configurable Fee)',
        'চট্টগ্রামের ভেতরে (ফি কনফিগারযোগ্য)',
        'Chattogram',
        70,
        '2-3 days',
        1
      );
      await db.run(
        `INSERT INTO shipping_zones (code, label_en, label_bn, district, charge, estimated_days, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?) ON CONFLICT DO NOTHING`,
        'outside-chattogram',
        'Outside Chattogram / Across Bangladesh (Configurable Fee)',
        'চট্টগ্রামের বাইরে / সারা বাংলাদেশ',
        'All Districts',
        130,
        '3-5 days',
        2
      );
    }

    const payCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM payment_methods`))?.c ?? 0);
    if (payCount === 0) {
      const paymentSql = `INSERT INTO payment_methods (code, label_en, label_bn, description_en, description_bn, instructions, requires_reference, is_enabled, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`;
      await db.run(
        paymentSql,
        'confirm-via-message',
        'Confirm Payment via Facebook / WhatsApp',
        'ফেসবুক / হোয়াটসঅ্যাপে পেমেন্ট নিশ্চিত করুন',
        'Payment instructions and advance/COD confirmation are finalized directly with our team.',
        'পেমেন্ট নির্দেশনা সরাসরি আমাদের টিমের সাথে নিশ্চিত করা হবে।',
        'Our team will confirm your order total and preferred payment method before crafting/dispatch.',
        0,
        1,
        1
      );
      await db.run(
        paymentSql,
        'cash-on-delivery',
        'Cash on Delivery',
        'ক্যাশ অন ডেলিভারি',
        'Pay in cash upon parcel delivery (available when enabled by the store).',
        'পার্সেল হাতে পাওয়ার পর নগদ পরিশোধ করুন।',
        'Please keep the order total ready for the courier.',
        0,
        0,
        2
      );
      await db.run(
        paymentSql,
        'bkash-manual',
        'bKash (Manual Verification)',
        'বিকাশ (ম্যানুয়াল ভেরিফিকেশন)',
        'Send payment to configured bKash number and submit your Transaction ID.',
        'নির্ধারিত বিকাশ নম্বরে পেমেন্ট করে ট্রানজেকশন আইডি দিন।',
        'Configure your bKash Personal/Merchant number here in Admin Payment Settings before enabling.',
        1,
        0,
        3
      );
      await db.run(
        paymentSql,
        'nagad-manual',
        'Nagad (Manual Verification)',
        'নগদ (ম্যানুয়াল ভেরিফিকেশন)',
        'Send payment to configured Nagad number and submit your Transaction ID.',
        'নির্ধারিত নগদ নম্বরে পেমেন্ট করে ট্রানজেকশন আইডি দিন।',
        'Configure your Nagad number here in Admin Payment Settings before enabling.',
        1,
        0,
        4
      );
      await db.run(
        paymentSql,
        'bank-transfer',
        'Bank Transfer',
        'ব্যাংক ট্রান্সফার',
        'Direct bank transfer with reference number verification.',
        'রেফারেন্স নম্বরসহ সরাসরি ব্যাংক ট্রান্সফার।',
        'Configure bank account details in Admin Payment Settings before enabling.',
        1,
        0,
        5
      );
    }

    // 5. Seed Website Content, Gallery, FAQs & Business Settings
    const contentCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM website_content`))?.c ?? 0);
    if (contentCount === 0) {
      const contentSql = `INSERT INTO website_content (key, section, value_json, status) VALUES (?, ?, ?, 'published') ON CONFLICT DO NOTHING`;
      await db.run(
        contentSql,
        'announcement_bar',
        'homepage',
        JSON.stringify({
          enabled: true,
          messages: [
            { en: 'Handmade Crochet Products', bn: 'হাতে তৈরি ক্রোশেট পণ্য' },
            { en: 'Custom Orders Available', bn: 'কাস্টম অর্ডার নেওয়া হয়' },
            { en: 'Delivery Across Bangladesh', bn: 'সারা বাংলাদেশে ডেলিভারি' },
          ],
        })
      );
      await db.run(
        contentSql,
        'hero',
        'homepage',
        JSON.stringify({
          headingEn: 'Handmade with Love, Crafted Just for You.',
          headingBn: 'ভালোবাসায় হাতে তৈরি, আপনার জন্যই গড়া।',
          subheadingEn: 'Discover beautiful handmade crochet creations, thoughtfully designed to make every moment special.',
          subheadingBn: 'প্রতিটি বিশেষ মুহূর্তকে আরও সুন্দর করে তুলতে যত্ন ও ভালোবাসায় হাতে তৈরি ক্রোশেট কালেকশন ঘুরে দেখুন।',
          imageUrl: '/images/banners/hero-showcase.jpg',
          primaryCtaEn: 'Explore Collection',
          primaryCtaBn: 'কালেকশন দেখুন',
          primaryCtaUrl: '/shop',
          secondaryCtaEn: 'Create a Custom Order',
          secondaryCtaBn: 'কাস্টম অর্ডার করুন',
          secondaryCtaUrl: '/custom-orders',
        })
      );
      await db.run(
        contentSql,
        'brand_story',
        'homepage',
        JSON.stringify({
          titleEn: 'Every Stitch Tells a Story.',
          titleBn: 'প্রতিটি স্টিচে একটি গল্প।',
          bodyEn: 'Every handmade creation carries a little love, creativity, and care. We bring beautiful crochet ideas to life through thoughtful handmade craftsmanship.',
          bodyBn: 'আমাদের প্রতিটি হাতে তৈরি পণ্য ভালোবাসা, সৃজনশীলতা এবং যত্নের প্রতীক।',
          imageUrl: '/images/banners/story-flowers.jpg',
          ctaEn: 'Learn More',
          ctaBn: 'আরও জানুন',
        })
      );
      await db.run(
        contentSql,
        'custom_banner',
        'homepage',
        JSON.stringify({
          titleEn: 'Have Something Special in Mind?',
          titleBn: 'মনে কোনো বিশেষ ডিজাইন আছে?',
          bodyEn: 'Request your own personalized crochet creation and turn your ideas into something beautiful.',
          bodyBn: 'আপনার নিজের কাস্টম ক্রোশেট অর্ডার দিন এবং আপনার ভাবনাকে সুন্দর বাস্তবে রূপ দিন।',
          ctaEn: 'Request Custom Order',
          ctaBn: 'কাস্টম অর্ডার অনুরোধ করুন',
        })
      );
      await db.run(
        contentSql,
        'policies',
        'legal',
        JSON.stringify({
          shippingReturnsEn: 'Every Croch3t Things piece is handmade with care in Chattogram, Bangladesh. Delivery charges and estimated crafting timelines are confirmed with you before dispatch.',
          shippingReturnsBn: 'Croch3t Things-এর প্রতিটি পণ্য ভালোবাসা ও যত্ন নিয়ে হাতে তৈরি করা হয়। চট্টগ্রামসহ সারা বাংলাদেশে ডেলিভারি ব্যবস্থা রয়েছে।',
          privacyPolicyEn: 'Croch3t Things respects your privacy. Customer order and inquiry details are used exclusively to fulfill your crochet requests and orders.',
          privacyPolicyBn: 'আপনার অর্ডার ও অনুসন্ধানের তথ্য শুধুমাত্র আপনার ক্রোশেট অর্ডার সম্পন্ন করার জন্য ব্যবহৃত হয়।',
          termsConditionsEn: 'Because every creation is handcrafted by hand, slight natural variations in stitch texture and yarn dye lots are hallmarks of handmade crochet.',
          termsConditionsBn: 'সব ক্রোশেট পণ্য হাতে তৈরি হওয়ায় আকার ও সুতার শেডে সামান্য স্বাভাবিক বৈচিত্র্য থাকতে পারে।',
        })
      );
    }

    const galCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM gallery_images`))?.c ?? 0);
    if (galCount === 0) {
      const galSql = `INSERT INTO gallery_images (image_url, caption_en, caption_bn, alt_text, category_slug, sort_order, is_sample_preview)
         VALUES (?, ?, ?, ?, ?, ?, 1)`;
      await db.run(galSql, '/images/categories/flowers.jpg', 'Dusty-rose crochet rose bouquet', 'ডাস্টি-রোজ ক্রোশেট গোলাপের তোড়া', 'Crochet rose bouquet', 'flowers', 1);
      await db.run(galSql, '/images/categories/key-rings.jpg', 'Handmade sunflower key ring', 'হাতে তৈরি সূর্যমুখী কী-রিং', 'Crochet sunflower key ring', 'key-rings', 2);
      await db.run(galSql, '/images/categories/bags.jpg', 'Caramel daisy crochet tote bag', 'ডেইজি ক্রোশেট টোট ব্যাগ', 'Crochet daisy tote bag', 'bags', 3);
      await db.run(galSql, '/images/categories/amigurumi.jpg', 'Honey-brown crochet teddy bear key ring', 'ক্রোশেট টেডি বিয়ার কী-রিং', 'Crochet teddy bear key ring', 'amigurumi-toys', 4);
      await db.run(galSql, '/images/products/tulip-bouquet.jpg', 'Pastel pink crochet tulip bouquet', 'প্যাস্টেল গোলাপি টিউলিপ তোড়া', 'Crochet tulip bouquet', 'flowers', 5);
    }

    const faqCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM faqs`))?.c ?? 0);
    if (faqCount === 0) {
      const faqSql = `INSERT INTO faqs (category, question_en, question_bn, answer_en, answer_bn, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`;
      await db.run(faqSql, 'Ordering', 'How can I order a crochet product?', 'আমি কীভাবে একটি ক্রোশেট পণ্য অর্ডার করতে পারি?', 'Browse our collection, add items to your cart, and complete checkout to submit your order or send it via configured WhatsApp / Facebook.', 'পছন্দের পণ্য কার্টে যোগ করে চেকআউট সম্পন্ন করুন।', 1);
      await db.run(faqSql, 'Custom Orders', 'Do you accept custom orders?', 'আপনারা কি কাস্টম অর্ডার নেন?', 'Yes! Visit our Custom Orders page to share your preferred product, colors, size, budget, and optional reference photo.', 'হ্যাঁ! কাস্টম অর্ডার পেজে আপনার পছন্দের বিবরণ ও ছবি দিন।', 2);
      await db.run(faqSql, 'Customization', 'Can I choose product colors and sizes?', 'আমি কি পণ্যের রঙ ও মাপ বেছে নিতে পারব?', 'Yes, colors and sizes are customizable depending on yarn availability.', 'হ্যাঁ, সুতার প্রাপ্যতা অনুযায়ী রঙ ও মাপ কাস্টমাইজ করা যায়।', 3);
      await db.run(faqSql, 'Delivery', 'Do you deliver across Bangladesh?', 'আপনারা কি সারা বাংলাদেশে ডেলিভারি দেন?', 'Yes, we are based in Chattogram and arrange deliveries across Bangladesh.', 'হ্যাঁ, চট্টগ্রামসহ সারা বাংলাদেশে ডেলিভারি করা হয়।', 4);
    }

    const settingsCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM business_settings`))?.c ?? 0);
    if (settingsCount === 0) {
      const setSql = `INSERT INTO business_settings (key, value_json) VALUES (?, ?) ON CONFLICT DO NOTHING`;
      await db.run(
        setSql,
        'general',
        JSON.stringify({
          businessName: 'Croch3t Things',
          taglineEn: 'Handmade with Love',
          taglineBn: 'ভালোবাসায় হাতে তৈরি',
          shortIntroEn: 'Handmade with love, for a more colorful and creative life.',
          shortIntroBn: 'রঙিন ও সৃজনশীল জীবনের জন্য ভালোবাসায় হাতে তৈরি ক্রোশেট পণ্য।',
          logoPath: '/images/logo/croch3t-things-logo.png',
          currencyCode: 'BDT',
          currencySymbol: '৳',
          timezone: 'Asia/Dhaka',
          orderIdPrefix: 'CT-',
          locationEn: 'Chattogram, Bangladesh',
          locationBn: 'চট্টগ্রাম, বাংলাদেশ',
        })
      );
      await db.run(
        setSql,
        'contact',
        JSON.stringify({
          facebookUrl: 'https://www.facebook.com/Croch3tThings',
          instagramUrl: '',
          whatsappNumber: '',
          businessEmail: '',
          contactPhone: '',
          businessHoursEn: 'Configurable — Message us on Facebook anytime',
          businessHoursBn: 'সময়সূচি কনফিগারযোগ্য — যেকোনো সময় ফেসবুকে মেসেজ করুন',
        })
      );
      await db.run(
        setSql,
        'seo',
        JSON.stringify({
          defaultTitle: 'Croch3t Things | Handmade with Love — Chattogram, Bangladesh',
          defaultDescription: 'Discover handmade crochet key rings, crochet bags, crochet flowers, amigurumi, and custom crochet gifts crafted with love in Chattogram, Bangladesh.',
          siteUrl: '',
          googleAnalyticsId: '',
        })
      );
      await db.run(
        setSql,
        'notifications',
        JSON.stringify({
          whatsappProviderConfigured: false,
          emailProviderConfigured: false,
          smsProviderConfigured: false,
          templates: {
            orderReceived: 'Thank you {{customerName}}! We received order {{orderNumber}} ({{total}}).',
            orderConfirmed: 'Hi {{customerName}}, your order {{orderNumber}} has been confirmed!',
            orderShipped: 'Great news {{customerName}}! Order {{orderNumber}} has been shipped via {{courier}} ({{tracking}}).',
            customQuote: 'Hi {{customerName}}, we prepared a quote of {{price}} for your custom request {{requestNumber}}.',
          },
        })
      );
    }

    // Seed sample raw craft materials if empty (for Inventory Raw Materials module)
    const matCount = Number((await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM raw_materials`))?.c ?? 0);
    if (matCount === 0) {
      const matSql = `INSERT INTO raw_materials (name, category, unit, quantity, low_threshold, notes) VALUES (?, ?, ?, ?, ?, ?)`;
      await db.run(matSql, 'Milk Cotton Yarn — Cream', 'Yarn', 'skein', 14, 5, 'Primary base yarn');
      await db.run(matSql, 'Milk Cotton Yarn — Mocha Brown', 'Yarn', 'skein', 8, 4, 'Bags & sunflower centers');
      await db.run(matSql, 'Silver Lobster Keyring Clasps', 'Hardware', 'pcs', 40, 15, 'Key rings hardware');
      await db.run(matSql, 'Boutique Kraft Gift Boxes', 'Packaging', 'pcs', 20, 8, 'Custom & gift orders');
    }
  });
}

