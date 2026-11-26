/**
 * Gen Z gifts under ₹2,000 and Hyderabad outings: the same list the "Tara" call bot
 * (gift_genie_v2) suggests from. Having them in the store means every gift Tara names
 * on a call maps to a real product, so the shopper's picks are never empty.
 *
 * Prices are the middle of Tara's price range. Existing databases get any missing
 * product from this list on the next start (see db.js); products you edited are kept.
 */

const PERSONAS = {
  'soft-girl': { label: 'Soft girl / coquette', emoji: '🦋', color: '#fde7f1', recipients: ['her', 'teen', 'friend', 'couple'], extra: ['fashion'] },
  marvel: { label: 'Marvel fan', emoji: '🕷️', color: '#fde4e1', recipients: ['him', 'kids', 'teen', 'friend'], extra: [] },
  fidget: { label: 'Fidget kid', emoji: '🌀', color: '#e3f0fb', recipients: ['kids', 'teen'], extra: [] },
  gaming: { label: 'Gamer', emoji: '🎮', color: '#e8e4fb', recipients: ['him', 'teen', 'friend'], extra: ['tech'] },
  art: { label: 'Creative', emoji: '🎨', color: '#fbeedd', recipients: ['her', 'teen', 'friend', 'kids'], extra: [] },
  anime: { label: 'Anime / K-pop fan', emoji: '🍥', color: '#fbe3ea', recipients: ['teen', 'friend', 'her', 'him'], extra: [] },
  music: { label: 'Music lover', emoji: '🎧', color: '#e4f3ef', recipients: ['her', 'him', 'teen', 'friend'], extra: [] },
  fitness: { label: 'Sporty', emoji: '🏸', color: '#e6f4e1', recipients: ['him', 'teen', 'kids', 'friend'], extra: ['outdoor'] },
  reading: { label: 'Bookworm', emoji: '📖', color: '#efe9df', recipients: ['teen', 'kids', 'friend', 'her', 'him'], extra: [] },
  wellness: { label: 'Chill / self-care', emoji: '🕯️', color: '#f3e8fb', recipients: ['her', 'teen', 'friend', 'couple'], extra: ['home-decor'] },
};

// [name, persona, low, high, description, minAge?]
const ITEMS = [
  ['Butterfly Claw Clips Set (6–12 pcs)', 'soft-girl', 200, 400, 'Everyday trendy hair staple in pastel shades.'],
  ['Satin Ribbon Hair Bows Set', 'soft-girl', 200, 500, 'The coquette trend in one gift: black, pink and white bows.'],
  ['Butterfly Fairy Curtain Lights', 'soft-girl', 400, 700, 'Dreamy room glow-up. Hang them before she gets home.'],
  ['Butterfly Pendant / Charm Bracelet', 'soft-girl', 300, 800, 'Delicate and wearable. Add her initial charm.', 8],
  ['Ribbon-Tied Mini Hamper', 'soft-girl', 800, 1500, 'Scrunchies, lip balm, chocolates and a note, tied with a big satin bow.'],
  ['Bow-Print Pastel Tote Bag', 'soft-girl', 400, 700, 'Useful for college or tuition. Tuck a note inside.'],
  ['Kawaii Plushie (Kuromi / Cinnamoroll style)', 'soft-girl', 500, 1200, 'Comfort plus aesthetic. Name it together.'],
  ['LED Vanity Mirror (Heart / Round)', 'soft-girl', 500, 900, 'Get-ready-with-me ready.'],
  ['Pearl & Ribbon Phone Charm', 'soft-girl', 200, 400, 'A small add-on that makes any combo cuter.'],

  ['Marvel Bobblehead Figure (Spider-Man / Iron Man / Groot)', 'marvel', 900, 1500, 'Desk-shelf flex.'],
  ['Six-Inch Marvel Action Figure', 'marvel', 600, 1500, 'Collectible and posable. Add an "Avengers, assemble" note.'],
  ['Infinity Gauntlet LED Toy', 'marvel', 1200, 2000, 'Peak wow factor. Make them do the snap at the reveal.'],
  ['Spider-Man Web-Shooter Toy', 'marvel', 400, 800, 'Hilarious fun for younger fans.'],
  ['Mjolnir Keychain / Bottle Opener', 'marvel', 300, 700, '"Only the worthy can lift this."'],
  ['Captain America Shield Wall Clock / Mug', 'marvel', 400, 900, 'Everyday fandom.'],
  ['Marvel Brick-Build Minifigure Set', 'marvel', 400, 900, 'Building plus collecting.', 6],
  ['Marvel Graphic Tee', 'marvel', 700, 1100, 'Pick a quote from their favourite movie.'],

  ['Metal Fidget Spinner', 'fidget', 200, 600, 'A classic. Challenge them to a three-minute spin record.'],
  ['Beyblade-Style Battle Top Set with Arena', 'fidget', 600, 1500, 'Instant friend battles.'],
  ['Fidget Cube & Pop-It Combo', 'fidget', 200, 500, 'Great for study-time restlessness.'],
  ['Magnetic Balls / Building Sticks', 'fidget', 400, 900, 'Satisfying to build.', 14],
  ['Magnetic Speed Cube', 'fidget', 500, 900, 'Add a note saying "beat my time".'],
  ['RC Stunt Car', 'fidget', 800, 1800, 'Hours of play.', 6],
  ['Infinity Cube / Gyro Spinner', 'fidget', 300, 600, 'A desk toy they will actually use.'],

  ['Retro Handheld Console (Built-in Games)', 'gaming', 800, 1200, 'Nostalgia, plus a high-score battle.'],
  ['App-Controlled LED Strip Lights', 'gaming', 600, 1000, 'Instant gamer-room vibe.'],
  ['XXL RGB Mouse Pad', 'gaming', 500, 1000, 'A setup upgrade.'],
  ['Budget Gaming Mouse', 'gaming', 700, 1500, 'Useful flex.'],
  ['Mobile Gaming Triggers & Finger Sleeves', 'gaming', 200, 600, 'BGMI and Free Fire players love these.'],
  ['Budget Gaming Headset', 'gaming', 1200, 1900, 'Squad-call ready.'],
  ['Google Play / Steam Gift Card', 'gaming', 500, 2000, 'They pick exactly what they want.'],

  ['Scrapbook Kit with Washi Tapes & Stickers', 'art', 600, 1200, 'Fill the first page with a memory together.'],
  ['Brush Pens & Dot-Grid Journal', 'art', 600, 1000, 'Write their name on the cover in calligraphy.'],
  ['Crochet Amigurumi Starter Kit', 'art', 700, 1200, 'Add a note saying "make me one too!"', 10],
  ['Acrylic Paint Set with Mini Canvases', 'art', 600, 1000, 'Paint one together.'],
  ['Polymer Clay Jewellery Kit', 'art', 500, 900, 'Make-your-own earrings.', 10],
  ['Embroidery Hoop Kit', 'art', 400, 800, 'Calm and aesthetic.'],

  ['Anime Poster Set & Photocard Binder', 'anime', 400, 900, 'Include their favourite character or bias.'],
  ['Mini Anime Figure (Naruto / Luffy / Gojo)', 'anime', 600, 1500, 'Whoever they love.'],
  ['Anime Ramen Bowl Set', 'anime', 500, 900, 'Eat like Naruto.'],
  ['Naruto Headband / Cosplay Accessory', 'anime', 200, 500, 'Instant photo prop.'],
  ['Anime / K-Pop Hoodie', 'anime', 1200, 1900, 'Winter favourite.'],
  ['K-Pop Keychain & Album-Inspired Stationery', 'anime', 300, 800, 'Fandom on a budget.'],

  ['Custom Spotify-Code Acrylic Plaque', 'music', 500, 800, 'Use "your song" together.'],
  ['Mini Bluetooth Speaker', 'music', 900, 1500, 'Pair it with a playlist you made.'],
  ['Budget Wireless Earbuds', 'music', 1200, 1900, 'Daily essential.'],
  ['Kalimba Thumb Piano', 'music', 600, 1200, 'Easy to learn, very satisfying.'],
  ['Beginner Ukulele', 'music', 1400, 2000, 'Starts a new hobby.'],
  ['Vinyl-Record Wall Clock', 'music', 500, 900, 'Retro room decor.'],

  ['Football / Volleyball', 'fitness', 600, 1200, 'Write "game on" on it.'],
  ['Badminton Racquet Pair with Shuttles', 'fitness', 800, 1800, 'Play the first match together.'],
  ['Smart Counting Skipping Rope', 'fitness', 400, 800, 'Fitness that feels like a game.'],
  ['Insulated Sports Bottle with Name', 'fitness', 500, 900, 'Practical and personal.'],
  ['Resistance Bands Set', 'fitness', 400, 800, 'Home-gym starter.', 14],
  ['Basic Fitness Band', 'fitness', 1200, 2000, 'Tracks steps and sleep.'],

  ['Young-Adult Novel / Manga with Custom Bookmark', 'reading', 300, 700, 'Underline your favourite line.'],
  ['Clip-On Book Reading Light', 'reading', 400, 800, 'For night readers.'],
  ['1000-Piece Jigsaw Puzzle', 'reading', 600, 1200, 'Do it together.'],
  ['DIY Science / Robotics Kit', 'reading', 800, 1800, 'They build something real.'],
  ['Mini Galaxy Projector', 'reading', 700, 1500, 'Stars on the ceiling.'],

  ['Scented Candle Trio', 'wellness', 600, 1000, 'Scents like coffee or rain.', 14],
  ['Skincare Starter Kit (Indian brand)', 'wellness', 800, 1500, 'Add a "Sunday reset" note.', 14],
  ['Sunset Projection Lamp', 'wellness', 500, 900, 'Golden hour anytime.'],
  ['Silk / Heated Eye Mask with Sleep Spray', 'wellness', 500, 1000, 'Exam-stress saver.'],
  ['Fuzzy Socks & Hot Chocolate Hamper', 'wellness', 600, 1200, 'Cozy winter combo.'],
];

// [name, low, high, description, interests, recipients]
const OUTINGS = [
  ['Wonderla Day Pass (weekday)', 1300, 1800, 'Water rides and roller coasters near the ORR at Ravirala.', ['outdoor', 'fitness'], ['teen', 'friend', 'him', 'her']],
  ['Ramoji Film City Visit', 1350, 2000, 'Walk through real film sets in Hayathnagar. Super photo-worthy.', ['marvel', 'photography', 'travel'], ['teen', 'friend', 'kids', 'couple']],
  ['Snow World, Lower Tank Bund', 500, 800, 'Snow, in Hyderabad!', ['outdoor', 'fidget'], ['kids', 'teen', 'friend']],
  ['Golconda Fort Sound & Light Show', 150, 300, 'Climb up for the sunset, stay for the show.', ['travel', 'reading'], ['teen', 'friend', 'couple']],
  ['Charminar & Laad Bazaar Bangle Trip', 300, 1000, 'Bangles, then Irani chai and Osmania biscuits.', ['soft-girl', 'fashion', 'jewellery'], ['her', 'teen', 'friend']],
  ['Hussain Sagar Boat Ride & Necklace Road', 100, 400, 'Boat ride to the Buddha statue, then corn and chaat by the lake.', ['wellness', 'travel'], ['friend', 'couple', 'teen']],
  ['Durgam Cheruvu Cable Bridge Evening', 0, 300, 'The lit-up bridge is reel gold.', ['photography', 'soft-girl'], ['friend', 'couple', 'teen']],
  ['Lamakaan Open Mic Evening', 50, 300, 'Open mics and cheap chai in Banjara Hills (16+ or with an adult).', ['music', 'art'], ['friend', 'teen']],
  ['Board-Game Café Session', 300, 700, 'Gachibowli or Jubilee Hills. Perfect for nerdy friend groups.', ['gaming', 'reading'], ['friend', 'teen']],
  ['Escape Room Challenge', 800, 1200, 'Around Hitech City or Kondapur. For puzzlers and competitive types.', ['gaming', 'fidget'], ['friend', 'teen']],
  ['Go-Karting Session', 500, 1000, 'Gachibowli or Kompally. Check the track’s minimum age.', ['fitness', 'gaming'], ['him', 'teen', 'friend']],
  ['Mall Arcade Gaming Card', 500, 1500, 'Inorbit or Sarath City arcade zone.', ['gaming', 'fidget'], ['kids', 'teen', 'friend']],
  ['Pottery / Resin-Art Workshop', 1000, 2000, 'Jubilee Hills or Banjara Hills. They bring home something they made.', ['art'], ['her', 'teen', 'friend']],
  ['Shilparamam Crafts Village Visit', 50, 500, 'Crafts village in Madhapur.', ['art', 'soft-girl'], ['her', 'teen', 'friend']],
  ['Birla Planetarium & Science Museum', 100, 200, 'Naubat Pahad. For bookworms and curious kids.', ['reading'], ['kids', 'teen']],
  ['Nehru Zoological Park Day', 100, 300, 'For younger kids and nature lovers.', ['outdoor'], ['kids']],
  ['Khajaguda Rocks Sunrise Climb', 0, 0, 'Free. Daytime, with friends or family.', ['outdoor', 'fitness'], ['friend', 'teen']],
  ['KBR Park Walk & Café Brunch', 300, 800, 'A slow, chill morning.', ['wellness'], ['her', 'friend', 'couple']],
  ['Ananthagiri Hills Day Trip', 300, 800, 'About 80 km away, by bus or shared cab (18+ or with family).', ['outdoor', 'travel'], ['friend', 'couple']],
  ['Hyderabad Comic Con Pass (HITEX, seasonal)', 800, 1200, 'Only on certain dates, so check first.', ['marvel', 'anime'], ['teen', 'friend']],
];

// One picture per item, in the same order as ITEMS / OUTINGS, so no two cards look alike.
// The three butterfly items get their own drawn art (see ButterflyArt.jsx): pastel claw
// clips, glowing swallowtails on fairy lights, and a purple butterfly pendant.
const ITEM_ART = [
  ['🦋', 'butterfly-clips'], ['🎀'], ['💫', 'butterfly-lights'], ['💜', 'butterfly-pendant'], ['🧺'], ['👜'], ['🐰'], ['🪞'], ['🫧'],
  ['🕷️'], ['🦸'], ['🧤'], ['🕸️'], ['🔨'], ['🛡️'], ['🧱'], ['👕'],
  ['🌀'], ['🪀'], ['🎲'], ['🧲'], ['🟦'], ['🏎️'], ['💠'],
  ['👾'], ['🌈'], ['⌨️'], ['🖱️'], ['📲'], ['🎙️'], ['💳'],
  ['📒'], ['✒️'], ['🪡'], ['🖍️'], ['🌼'], ['🧵'],
  ['🎴'], ['🍥'], ['🍜'], ['🥷'], ['🧥'], ['🔑'],
  ['🎶'], ['📻'], ['🎵'], ['🎼'], ['🪕'], ['💿'],
  ['🏐'], ['🏸'], ['🪢'], ['🥤'], ['💪'], ['🏃'],
  ['📖'], ['🔦'], ['🧩'], ['🔬'], ['🌌'],
  ['🌿'], ['🧼'], ['🌅'], ['😴'], ['🧦'],
];
const OUTING_ART = ['🎢', '🎬', '❄️', '🏰', '🕌', '🚤', '🌉', '🎤', '♟️', '🗝️', '🏁', '🕹️', '⚱️', '🪆', '🔭', '🦁', '🌄', '🥐', '🌲', '🦹'];

// The old shared pictures (every soft-girl item was 🦋, every outing 📍). db.js swaps these
// for the new per-item ones in existing stores, unless an admin already changed them.
export const OLD_SHARED_EMOJI = new Set([...Object.values(PERSONAS).map((p) => p.emoji), '📍']);

// Pastel colour per item: hues spaced by the golden angle so neighbours never match.
const pastel = (i, s = 72, l = 89) => {
  const h = (i * 137.508 + 20) % 360;
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

const priceOf = (lo, hi) => {
  const mid = (lo + hi) / 2;
  if (mid <= 0) return 0;
  return Math.max(49, Math.round(mid / 50) * 50 - 1);
};
const mrpOf = (price) => (price ? Math.round((price * 1.3) / 100) * 100 - 1 : 0);
const prod = (id, name, category, price, emoji, color, description, recipients, occasions, interests, extra = {}) => ({
  id, name, category, price, mrp: mrpOf(price), emoji, color, description, recipients, occasions, interests, rating: 4.5, active: true, imageUrl: '', artVersion: 2, ...extra,
});

export const GENZ_CATEGORIES = ['Gen Z Picks', 'Hyderabad Outings'];

export const GENZ_PRODUCTS = [
  ...ITEMS.map(([name, persona, lo, hi, desc, minAge], i) => {
    const P = PERSONAS[persona];
    const kids = minAge && minAge >= 14 ? P.recipients.filter((r) => r !== 'kids') : P.recipients;
    return prod(
      `GG-${1001 + i}`,
      name,
      'Gen Z Picks',
      priceOf(lo, hi),
      ITEM_ART[i][0],
      pastel(i),
      `${desc}${minAge ? ` Ages ${minAge}+.` : ''} ${P.label} pick.`,
      kids,
      ['birthday', 'any'],
      [persona, ...P.extra],
      { persona, minAge: minAge || null, ...(ITEM_ART[i][1] && { art: ITEM_ART[i][1] }) },
    );
  }),
  ...OUTINGS.map(([name, lo, hi, desc, interests, recipients], i) =>
    prod(`GG-${1101 + i}`, name, 'Hyderabad Outings', priceOf(lo, hi), OUTING_ART[i], pastel(i + 65, 60, 88), `${desc} Prices and timings change, so check before going.`, recipients, ['birthday', 'any'], interests, { kind: 'outing' }),
  ),
];
