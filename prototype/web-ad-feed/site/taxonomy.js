// Categories for the feed. `id` is Shopify's product taxonomy code; the catalog needs a search word too,
// so each subcategory is a few searches inside that code. Every search here is checked by probe.mjs.
export const CATEGORIES = [
  { id: 'aa', name: 'Fashion', subs: [
    { name: 'Clothing', queries: ['dress', 'jacket', 'hoodie', 'jeans', 't-shirt'] },
    { name: 'Shoes', queries: ['sneakers', 'boots', 'sandals', 'heels'] },
    { name: 'Jewelry', queries: ['necklace', 'earrings', 'ring', 'bracelet'] },
    { name: 'Bags', cats: ['aa', 'lb'], queries: ['handbag', 'backpack', 'wallet'] },
    { name: 'Accessories', queries: ['sunglasses', 'watch', 'hat', 'scarf'] },
  ] },
  { id: 'hb', name: 'Beauty', subs: [
    { name: 'Skincare', queries: ['serum', 'moisturizer', 'sunscreen', 'face mask'] },
    { name: 'Makeup', queries: ['lipstick', 'mascara', 'foundation'] },
    { name: 'Hair', queries: ['shampoo', 'hair oil', 'hair dryer'] },
    { name: 'Fragrance', queries: ['perfume', 'cologne'] },
    { name: 'Wellness', queries: ['vitamins', 'massager'] },
  ] },
  { id: 'hg', name: 'Home', subs: [
    { name: 'Decor', queries: ['wall art', 'vase', 'candle'] },
    { name: 'Kitchen', queries: ['cookware', 'coffee maker', 'mug', 'kitchen gadget'] },
    { name: 'Bedding', queries: ['bedding', 'pillow', 'blanket'] },
    { name: 'Lighting', queries: ['lamp', 'led lights'] },
    { name: 'Garden', queries: ['planter', 'garden tools'] },
    { name: 'Furniture', cats: ['fr'], queries: ['sofa', 'chair', 'desk', 'shelf'] },
  ] },
  { id: 'el', name: 'Tech', subs: [
    { name: 'Audio', queries: ['headphones', 'earbuds', 'speaker'] },
    { name: 'Phone', queries: ['phone case', 'charger', 'power bank'] },
    { name: 'Computers', queries: ['keyboard', 'mouse', 'monitor'] },
    { name: 'Gaming', queries: ['gaming', 'controller'] },
    { name: 'Cameras', cats: ['co'], queries: ['camera', 'tripod'] },
  ] },
  { id: 'sg', name: 'Sports', subs: [
    { name: 'Fitness', queries: ['yoga mat', 'dumbbell', 'gym'] },
    { name: 'Outdoor', queries: ['camping', 'hiking', 'bike'] },
    { name: 'Ball sports', queries: ['football', 'basketball', 'tennis'] },
  ] },
  { id: 'tg', name: 'Toys', subs: [
    { name: 'Toys', queries: ['toy', 'plush', 'building blocks'] },
    { name: 'Games', queries: ['board game', 'puzzle', 'card game'] },
  ] },
  { id: 'bt', name: 'Baby', subs: [
    { name: 'Baby', queries: ['baby clothes', 'stroller', 'baby toy'] },
  ] },
  { id: 'ap', name: 'Pets', subs: [
    { name: 'Dogs', queries: ['dog toy', 'dog bed', 'dog collar'] },
    { name: 'Cats', queries: ['cat toy', 'cat tree', 'cat bed'] },
  ] },
  { id: 'fb', name: 'Food', subs: [
    { name: 'Drinks', queries: ['coffee', 'tea'] },
    { name: 'Treats', queries: ['chocolate', 'snacks', 'honey'] },
    { name: 'Pantry', queries: ['olive oil', 'spices'] },
  ] },
  { id: 'ae', name: 'Hobbies', subs: [
    { name: 'Art', queries: ['art print', 'painting'] },
    { name: 'Crafts', queries: ['craft kit', 'yarn'] },
    { name: 'Music', queries: ['guitar', 'vinyl'] },
  ] },
  { id: 'vp', name: 'Cars', subs: [
    { name: 'Cars', queries: ['car accessories', 'car organizer'] },
    { name: 'Motorcycles', queries: ['motorcycle helmet', 'motorcycle'] },
  ] },
  { id: 'os', name: 'Office', subs: [
    { name: 'Stationery', queries: ['notebook', 'pen', 'planner'] },
  ] },
  { id: 'ha', name: 'Tools', subs: [
    { name: 'Tools', queries: ['tool set', 'drill'] },
  ] },
];

// Values the catalog accepts for its attribute filters.
export const GENDERS = [['Female', 'Women'], ['Male', 'Men'], ['Unisex', 'Unisex']];
export const COLORS = [
  ['Black', '#111'], ['White', '#fff'], ['Gray', '#8a8a8e'], ['Beige', '#d9c7a8'], ['Brown', '#7a4b2a'], ['Red', '#e5383b'],
  ['Pink', '#ff7eb6'], ['Orange', '#ff8c1a'], ['Yellow', '#ffd60a'], ['Green', '#2fa84f'], ['Blue', '#2f6bff'], ['Purple', '#8e4ec6'],
  ['Gold', '#c9a227'], ['Silver', '#c0c4c8'],
];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const PRICES = [
  { name: 'Under $25', max: 25 }, { name: '$25 to $50', min: 25, max: 50 }, { name: '$50 to $100', min: 50, max: 100 },
  { name: '$100 to $250', min: 100, max: 250 }, { name: 'Over $250', min: 250 },
];
export const TIERS = [['low', 'Budget'], ['medium', 'Mid-range'], ['high', 'Premium']];

// Every kind of product the feed can show, keyed like "aa/Shoes". Taste is learned per kind.
export const KINDS = new Map(CATEGORIES.flatMap((category) => category.subs.map((sub) => [
  `${category.id}/${sub.name}`,
  { cats: sub.cats ?? [category.id], queries: sub.queries },
])));

// Kinds of stored ads (#88) that Shopify is not searched for. A stored ad belongs to the kind named like its category
// in the database; one whose category is not a kind here still shows, but teaches nothing.
export const STORED_CATEGORIES = [
  { id: 'free', name: 'Free games', subs: [{ name: 'Free games' }] },
  { id: 'makers', name: 'New makers', subs: [{ name: 'New makers' }] }, // whatever shops and makers send us (#83)
  { id: 'films', name: 'Brand films', subs: [{ name: 'Brand films' }] }, // from brands' YouTube channels (#80)
];
export const kindsOf = (category) => category.subs.map((sub) => `${category.id}/${sub.name}`);
export const ALL_KINDS = [...CATEGORIES, ...STORED_CATEGORIES].flatMap(kindsOf); // what taste can learn

// The searches for one category or one subcategory, shuffled. The mixed feed picks by taste instead.
export function sourcesFor(categoryId, subName) {
  return [...KINDS]
    .filter(([kind]) => kind.startsWith(`${categoryId}/`) && (!subName || kind === `${categoryId}/${subName}`))
    .flatMap(([kind, { cats, queries }]) => queries.map((query) => ({ query, cats, kind, order: Math.random() })))
    .sort((a, b) => a.order - b.order);
}
