import { GENZ_CATEGORIES, GENZ_PRODUCTS } from './seed-genz.js';

/**
 * Starter gift catalog. Edit products in Admin → Products after the first start
 * (this list is only used to create data/db.json the first time).
 *
 * recipients: her, him, mom, dad, couple, kids, teen, friend, colleague, grandparent, baby
 * occasions:  birthday, anniversary, wedding, diwali, housewarming, valentine, thank-you, rakhi,
 *             christmas, baby-shower, graduation, retirement, farewell, any
 * interests:  tech, fitness, cooking, reading, music, travel, gaming, fashion, wellness, home-decor,
 *             gardening, art, coffee, tea, photography, sweets, jewellery, spiritual, office, outdoor
 */
export const CATEGORIES = [
  'Personalised',
  'Tech & Gadgets',
  'Home & Decor',
  'Wellness & Spa',
  'Food & Hampers',
  'Fashion & Accessories',
  'Kids & Toys',
  'Books & Stationery',
  'Plants & Flowers',
  'Experiences',
  ...GENZ_CATEGORIES,
];

const p = (id, name, category, price, mrp, emoji, color, description, recipients, occasions, interests, rating = 4.4) => ({
  id, name, category, price, mrp, emoji, color, description, recipients, occasions, interests, rating, active: true, imageUrl: '',
});

export const SEED_PRODUCTS = [
  p('GG-101', 'Custom Name Wooden Photo Frame', 'Personalised', 899, 1299, '🖼️', '#f6e7d7', 'Laser-engraved sheesham wood frame with a name and date of your choice. Fits a 6×8 photo.', ['her', 'him', 'couple', 'mom', 'dad', 'friend'], ['anniversary', 'birthday', 'wedding', 'valentine'], ['home-decor', 'photography'], 4.6),
  p('GG-102', 'Engraved Couple Mugs (Set of 2)', 'Personalised', 649, 999, '☕', '#fde8e8', 'Two ceramic mugs printed with your names and a short message. Dishwasher safe.', ['couple', 'her', 'him'], ['anniversary', 'valentine', 'wedding'], ['coffee', 'tea'], 4.3),
  p('GG-103', 'Personalised Leather Wallet', 'Personalised', 1199, 1799, '👛', '#efe3d3', 'Genuine leather bi-fold wallet with initials embossed. RFID-blocking lining.', ['him', 'dad', 'colleague'], ['birthday', 'anniversary', 'rakhi', 'retirement'], ['fashion', 'office'], 4.5),
  p('GG-104', 'Star Map of Your Special Night', 'Personalised', 1499, 2199, '✨', '#e3e6fb', 'A framed print of the night sky on a date and city you choose, with a custom caption.', ['couple', 'her', 'him'], ['anniversary', 'valentine', 'wedding'], ['home-decor', 'art'], 4.8),
  p('GG-105', 'Custom Caricature Desk Stand', 'Personalised', 1099, 1599, '🎨', '#fff1d6', 'Hand-drawn caricature from your photo, printed on an acrylic desk stand.', ['friend', 'colleague', 'him', 'her'], ['birthday', 'farewell', 'retirement', 'thank-you'], ['art', 'office'], 4.4),

  p('GG-201', 'Wireless Earbuds with ANC', 'Tech & Gadgets', 2999, 4999, '🎧', '#e2ecf9', 'Active noise cancellation, 30-hour battery with case, fast charging.', ['him', 'her', 'teen', 'friend'], ['birthday', 'graduation', 'diwali'], ['music', 'tech', 'travel', 'fitness'], 4.3),
  p('GG-202', 'Smart Fitness Band', 'Tech & Gadgets', 2499, 3999, '⌚', '#e4f4ec', 'Tracks steps, heart rate, SpO2 and sleep. 14-day battery, water resistant.', ['him', 'her', 'dad', 'mom'], ['birthday', 'anniversary', 'diwali'], ['fitness', 'wellness', 'tech'], 4.2),
  p('GG-203', 'Portable Bluetooth Speaker', 'Tech & Gadgets', 1799, 2999, '🔊', '#ece6fb', 'Splash-proof speaker with deep bass and 12-hour playback.', ['teen', 'him', 'friend'], ['birthday', 'graduation'], ['music', 'outdoor', 'travel'], 4.4),
  p('GG-204', 'Instant Film Camera', 'Tech & Gadgets', 5499, 6499, '📷', '#fde9f1', 'Prints credit-card-size photos in seconds. Includes 10 film sheets.', ['her', 'teen', 'friend', 'couple'], ['birthday', 'graduation', 'valentine'], ['photography', 'travel', 'art'], 4.7),
  p('GG-205', 'Kindle-style E-Reader', 'Tech & Gadgets', 8999, 10999, '📱', '#e9eef2', 'Glare-free 6" display, adjustable warm light and weeks of battery.', ['her', 'him', 'mom', 'dad', 'grandparent'], ['birthday', 'retirement', 'anniversary'], ['reading', 'tech', 'travel'], 4.8),
  p('GG-206', 'Retro Handheld Game Console', 'Tech & Gadgets', 1999, 2999, '🎮', '#fde3d3', '400 built-in classic games and a 3" colour screen. Rechargeable.', ['kids', 'teen', 'him'], ['birthday', 'christmas', 'diwali'], ['gaming', 'tech'], 4.1),

  p('GG-301', 'Brass Diya Set with Stand', 'Home & Decor', 1299, 1899, '🪔', '#fff0cf', 'Handcrafted brass diyas with a carved stand. Polished finish.', ['mom', 'grandparent', 'couple', 'colleague'], ['diwali', 'housewarming'], ['home-decor', 'spiritual'], 4.6),
  p('GG-302', 'Scented Soy Candle Trio', 'Home & Decor', 799, 1199, '🕯️', '#f3e9e1', 'Lavender, vanilla and sandalwood soy candles in glass jars. 25 hours each.', ['her', 'mom', 'friend', 'colleague'], ['birthday', 'housewarming', 'thank-you', 'christmas'], ['home-decor', 'wellness'], 4.4),
  p('GG-303', 'Ceramic Planter Duo', 'Home & Decor', 999, 1499, '🪴', '#e5f3e6', 'Two hand-glazed ceramic pots with drainage, ideal for desk plants.', ['friend', 'colleague', 'couple'], ['housewarming', 'thank-you', 'farewell'], ['gardening', 'home-decor'], 4.3),
  p('GG-304', 'Macramé Wall Hanging', 'Home & Decor', 1149, 1599, '🧶', '#f7efe2', 'Handwoven cotton macramé on a driftwood rod. 60 cm wide.', ['her', 'couple', 'friend'], ['housewarming', 'wedding'], ['home-decor', 'art'], 4.2),
  p('GG-305', 'Copper Water Bottle & Glass Set', 'Home & Decor', 1399, 1999, '🫗', '#f8e3d4', 'Pure copper bottle with two tumblers, in a gift box.', ['dad', 'mom', 'grandparent', 'colleague'], ['diwali', 'housewarming', 'retirement'], ['wellness', 'spiritual'], 4.5),

  p('GG-401', 'Aromatherapy Spa Hamper', 'Wellness & Spa', 1899, 2799, '🧖', '#efe7f7', 'Essential oils, bath salts, a body scrub and a loofah in a wicker basket.', ['her', 'mom', 'friend'], ['birthday', 'anniversary', 'valentine', 'thank-you'], ['wellness'], 4.6),
  p('GG-402', 'Premium Yoga Mat Kit', 'Wellness & Spa', 1599, 2299, '🧘', '#e2f2ef', '6 mm non-slip mat with a strap, block and cotton bag.', ['her', 'him', 'mom', 'friend'], ['birthday', 'any'], ['fitness', 'wellness'], 4.4),
  p('GG-403', 'Electric Neck & Shoulder Massager', 'Wellness & Spa', 2799, 3999, '💆', '#e8ecf6', 'Heated shiatsu massager with three intensity levels.', ['dad', 'mom', 'grandparent', 'colleague'], ['birthday', 'retirement', 'anniversary'], ['wellness'], 4.5),
  p('GG-404', 'Men\'s Grooming Kit', 'Wellness & Spa', 1299, 1899, '🪒', '#e6e9ee', 'Beard oil, face wash, balm and a wooden comb in a travel pouch.', ['him', 'dad'], ['birthday', 'rakhi', 'valentine'], ['wellness', 'fashion', 'travel'], 4.2),

  p('GG-501', 'Assorted Dry Fruit Box', 'Food & Hampers', 1499, 1999, '🥜', '#fbeedd', 'Almonds, cashews, pistachios and dates in a wooden box with brass handles.', ['mom', 'dad', 'colleague', 'grandparent', 'couple'], ['diwali', 'rakhi', 'housewarming', 'thank-you'], ['sweets'], 4.5),
  p('GG-502', 'Artisan Chocolate Box (16 pcs)', 'Food & Hampers', 999, 1299, '🍫', '#f0e1d8', 'Hand-made truffles in 8 flavours, from sea salt caramel to paan.', ['her', 'him', 'friend', 'couple', 'kids'], ['birthday', 'valentine', 'anniversary', 'thank-you', 'diwali'], ['sweets'], 4.7),
  p('GG-503', 'Single-Origin Coffee Tasting Kit', 'Food & Hampers', 1199, 1599, '🫘', '#efe4dc', 'Four 100 g bags of Indian estate coffees with a pour-over dripper.', ['him', 'her', 'colleague', 'friend'], ['birthday', 'thank-you', 'farewell'], ['coffee', 'cooking'], 4.6),
  p('GG-504', 'Darjeeling & Assam Tea Chest', 'Food & Hampers', 899, 1299, '🍵', '#e7f0de', 'Six loose-leaf teas in a carved wooden chest with an infuser.', ['mom', 'dad', 'grandparent', 'colleague'], ['diwali', 'birthday', 'retirement', 'thank-you'], ['tea'], 4.5),
  p('GG-505', 'Gourmet Baking Hamper', 'Food & Hampers', 1699, 2299, '🧁', '#fde9e4', 'Silicone moulds, vanilla, cocoa, sprinkles and a recipe card set.', ['her', 'mom', 'teen', 'friend'], ['birthday', 'christmas'], ['cooking', 'sweets'], 4.3),

  p('GG-601', 'Silver Plated Rakhi & Bracelet Set', 'Fashion & Accessories', 1099, 1499, '🧿', '#eef0f6', 'Sterling silver plated bracelet with a matching rakhi.', ['him', 'her'], ['rakhi'], ['jewellery', 'fashion'], 4.4),
  p('GG-602', 'Kundan Jhumka Earrings', 'Fashion & Accessories', 1499, 2299, '💎', '#fbe6ee', 'Handcrafted kundan jhumkas with pearl drops. Lightweight.', ['her', 'mom'], ['diwali', 'wedding', 'anniversary', 'birthday'], ['jewellery', 'fashion'], 4.6),
  p('GG-603', 'Minimalist Analog Watch', 'Fashion & Accessories', 2499, 3499, '⏱️', '#e8e6e1', 'Slim stainless steel case with a vegan leather strap. Unisex.', ['him', 'her', 'dad', 'couple'], ['anniversary', 'birthday', 'graduation'], ['fashion', 'office'], 4.4),
  p('GG-604', 'Pashmina Stole', 'Fashion & Accessories', 2199, 3199, '🧣', '#f2e6dc', 'Soft hand-woven pashmina blend stole in a gift tin.', ['mom', 'her', 'grandparent'], ['anniversary', 'birthday', 'diwali', 'christmas'], ['fashion', 'travel'], 4.5),
  p('GG-605', 'Canvas Travel Duffel', 'Fashion & Accessories', 1899, 2799, '🧳', '#e6ebe1', 'Water-resistant 40 L duffel with a shoe pocket. Cabin-friendly.', ['him', 'her', 'friend', 'colleague'], ['birthday', 'farewell', 'graduation'], ['travel', 'outdoor'], 4.3),

  p('GG-701', 'STEM Robot Building Kit', 'Kids & Toys', 1999, 2799, '🤖', '#e3ecfb', 'Build 12 robots with motors and sensors. Ages 8+.', ['kids'], ['birthday', 'christmas', 'diwali'], ['tech', 'gaming'], 4.6),
  p('GG-702', 'Watercolour Art Studio Box', 'Kids & Toys', 999, 1399, '🖌️', '#fdf0d8', '36 watercolours, brushes, a sketchbook and an easel in a wooden case.', ['kids', 'teen'], ['birthday', 'christmas'], ['art'], 4.5),
  p('GG-703', 'Plush Teddy with Name Tag', 'Kids & Toys', 699, 999, '🧸', '#f7e8dc', 'Super-soft 40 cm teddy with an embroidered name ribbon.', ['kids', 'baby', 'her'], ['birthday', 'baby-shower', 'valentine'], ['any'], 4.4),
  p('GG-704', 'Baby Welcome Hamper', 'Kids & Toys', 1799, 2499, '🍼', '#e5f1f7', 'Organic cotton onesies, a swaddle, rattle and a milestone card set.', ['baby', 'couple'], ['baby-shower'], ['any'], 4.7),

  p('GG-801', 'Bestseller Book Bundle (3 novels)', 'Books & Stationery', 1099, 1499, '📚', '#efe9df', 'Three popular contemporary novels, gift-wrapped with a bookmark.', ['her', 'him', 'friend', 'teen'], ['birthday', 'graduation', 'any'], ['reading'], 4.5),
  p('GG-802', 'Leather Journal & Fountain Pen', 'Books & Stationery', 1299, 1799, '🖋️', '#efe2d2', 'Refillable A5 leather journal with a brass fountain pen.', ['him', 'her', 'colleague', 'dad'], ['graduation', 'farewell', 'retirement', 'birthday'], ['reading', 'office', 'art'], 4.6),
  p('GG-803', 'Desk Organiser Set', 'Books & Stationery', 849, 1199, '🗂️', '#e6edf2', 'Bamboo organiser with phone stand, pen holder and a wireless charging pad.', ['colleague', 'him', 'her'], ['farewell', 'thank-you', 'birthday'], ['office', 'tech'], 4.2),

  p('GG-901', 'Red Roses Bouquet (24 stems)', 'Plants & Flowers', 1199, 1499, '🌹', '#fde4e4', 'Fresh long-stem red roses, hand-tied with a message card. Same-day delivery.', ['her', 'couple'], ['valentine', 'anniversary', 'birthday'], ['any'], 4.5),
  p('GG-902', 'Lucky Bamboo in Ceramic Pot', 'Plants & Flowers', 549, 799, '🎍', '#e3f3e3', 'Three-layer lucky bamboo, low maintenance, in a glossy pot.', ['colleague', 'friend', 'couple', 'mom'], ['housewarming', 'diwali', 'thank-you'], ['gardening', 'spiritual'], 4.3),
  p('GG-903', 'Succulent Garden Terrarium', 'Plants & Flowers', 1299, 1799, '🌵', '#e8f1e2', 'Glass terrarium with five succulents and decorative pebbles.', ['friend', 'her', 'colleague'], ['birthday', 'housewarming', 'thank-you'], ['gardening', 'home-decor'], 4.4),

  p('GG-951', 'Couples Candlelight Dinner Voucher', 'Experiences', 4999, 5999, '🍽️', '#f5e3ea', 'Three-course dinner for two at partner restaurants in 20+ cities.', ['couple'], ['anniversary', 'valentine'], ['cooking', 'travel'], 4.6),
  p('GG-952', 'Pottery Workshop for Two', 'Experiences', 2999, 3499, '🏺', '#f3e6da', 'A 3-hour hands-on pottery class. Take home what you make.', ['couple', 'friend', 'her'], ['birthday', 'anniversary'], ['art'], 4.7),
  p('GG-953', 'Weekend Trek Experience', 'Experiences', 3499, 4499, '🏔️', '#e1ecf3', 'Guided overnight trek with camping gear and meals included.', ['him', 'friend', 'teen'], ['birthday', 'graduation'], ['outdoor', 'travel', 'fitness'], 4.5),
  ...GENZ_PRODUCTS,
];
