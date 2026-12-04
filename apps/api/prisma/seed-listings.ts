// =============================================================
// Listing Seeder
// - Deletes ALL existing listings (and their images/attributes)
// - Creates 10 ACTIVE listings per root category
// - Each listing is assigned the correct sub-category
// - Uses a real seller account found in the DB (or creates one)
//
// Run with:
//   cd apps/api  &&  npx tsx prisma/seed-listings.ts
// Or from monorepo root:
//   pnpm --filter api exec tsx prisma/seed-listings.ts
// =============================================================

import { PrismaClient, ListingStatus, ListingCondition } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// ── Placeholder image URLs (Picsum, stable and reliable) ───────
// Using picsum.photos with deterministic seeds so each category
// always gets sensible-looking placeholder images.
function img(seed: number) {
  return `https://picsum.photos/seed/${seed}/800/600`
}

// ── Category → 10 listings data ───────────────────────────────

type ListingData = {
  title: string
  description: string
  price: number
  condition: ListingCondition
  isNegotiable: boolean
  tags: string[]
  imageSeeds: number[]   // picsum seeds for 1-3 images
  subCategorySlug: string // which sub-category to use
}

const listingsByCategorySlug: Record<string, ListingData[]> = {

  // ── ELECTRONICS ──────────────────────────────────────────────
  electronics: [
    {
      subCategorySlug: 'phones-tablets',
      title: 'Samsung Galaxy A54 — 128GB, Excellent Condition',
      description: 'Lightly used Samsung Galaxy A54. 128GB storage, 8GB RAM. No scratches. Original charger and box included. Battery health 91%.',
      price: 28000, condition: 'LIKE_NEW', isNegotiable: true,
      tags: ['samsung', 'android', 'smartphone'],
      imageSeeds: [101, 102],
    },
    {
      subCategorySlug: 'phones-tablets',
      title: 'iPhone 13 — 256GB, Space Gray',
      description: 'iPhone 13 in great condition. FaceID works perfectly, screen has no cracks. Sold with original Apple cable.',
      price: 55000, condition: 'GOOD', isNegotiable: false,
      tags: ['iphone', 'apple', '5g'],
      imageSeeds: [103, 104],
    },
    {
      subCategorySlug: 'computers-laptops',
      title: 'Dell Latitude 5520 — Core i5, 16GB RAM, 512GB SSD',
      description: 'Business laptop in excellent shape. Windows 11 Pro, backlit keyboard, 15.6" FHD display. Perfect for office work.',
      price: 42000, condition: 'LIKE_NEW', isNegotiable: true,
      tags: ['laptop', 'dell', 'windows'],
      imageSeeds: [105, 106],
    },
    {
      subCategorySlug: 'computers-laptops',
      title: 'HP EliteBook 840 G7 — i7, 16GB, 256GB SSD',
      description: 'Slim and powerful HP business laptop. Fast SSD, long battery life, good webcam. Barely used — 6 months old.',
      price: 48000, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['hp', 'laptop', 'intel'],
      imageSeeds: [107],
    },
    {
      subCategorySlug: 'tvs-audio',
      title: 'Samsung 55" 4K Smart TV — QLED',
      description: 'Stunning 55-inch QLED 4K Smart TV. WiFi, Netflix, YouTube built-in. 1 year old, in perfect working condition.',
      price: 65000, condition: 'GOOD', isNegotiable: true,
      tags: ['tv', 'samsung', '4k', 'smart-tv'],
      imageSeeds: [108, 109],
    },
    {
      subCategorySlug: 'tvs-audio',
      title: 'LG 43" Full HD Smart TV',
      description: 'LG 43-inch Full HD Smart TV with webOS. Comes with remote and wall mount bracket. 2 years old, works perfectly.',
      price: 22000, condition: 'GOOD', isNegotiable: true,
      tags: ['lg', 'tv', 'smart-tv'],
      imageSeeds: [110],
    },
    {
      subCategorySlug: 'cameras',
      title: 'Canon EOS 1500D DSLR — 24MP with 18-55mm Lens',
      description: 'Canon entry-level DSLR perfect for beginners. Includes 18-55mm kit lens, bag, 32GB SD card and extra battery.',
      price: 35000, condition: 'GOOD', isNegotiable: false,
      tags: ['camera', 'canon', 'dslr', 'photography'],
      imageSeeds: [111, 112],
    },
    {
      subCategorySlug: 'cameras',
      title: 'DJI Mini 2 Drone — 4K Camera',
      description: 'DJI Mini 2 drone with 4K camera. Under 249g so no registration needed. Includes 2 batteries and carrying case.',
      price: 42000, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['drone', 'dji', '4k'],
      imageSeeds: [113],
    },
    {
      subCategorySlug: 'gaming',
      title: 'PlayStation 4 Pro — 1TB + 2 Controllers + 5 Games',
      description: 'PS4 Pro 1TB with 2 DualShock controllers and 5 game discs (FIFA 23, GTA V, God of War, Spider-Man, Mortal Kombat). Great condition.',
      price: 25000, condition: 'GOOD', isNegotiable: true,
      tags: ['playstation', 'ps4', 'gaming', 'console'],
      imageSeeds: [114, 115],
    },
    {
      subCategorySlug: 'other-electronics',
      title: 'JBL Charge 5 Bluetooth Speaker — Like New',
      description: 'Powerful JBL Charge 5 waterproof Bluetooth speaker. 20 hours battery. Barely used, perfect sound quality.',
      price: 8500, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['jbl', 'speaker', 'bluetooth'],
      imageSeeds: [116],
    },
  ],

  // ── VEHICLES ─────────────────────────────────────────────────
  vehicles: [
    {
      subCategorySlug: 'cars',
      title: 'Toyota Corolla 2018 — Automatic, 85,000km',
      description: 'Well-maintained 2018 Toyota Corolla. Automatic transmission, petrol, full service history. Silver color, Addis plate.',
      price: 1450000, condition: 'GOOD', isNegotiable: true,
      tags: ['toyota', 'corolla', 'automatic', 'sedan'],
      imageSeeds: [201, 202],
    },
    {
      subCategorySlug: 'cars',
      title: 'Hyundai Tucson 2020 SUV — 4WD, Diesel',
      description: 'Hyundai Tucson 2020 fully loaded. Leather seats, panoramic sunroof, reverse camera. 65,000km. Black color.',
      price: 2800000, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['hyundai', 'tucson', 'suv', '4wd'],
      imageSeeds: [203, 204],
    },
    {
      subCategorySlug: 'cars',
      title: 'Toyota Land Cruiser 200 — 2016, V8 Diesel',
      description: 'Toyota Land Cruiser LC200 2016. V8 diesel engine, 4WD, full option. Used by NGO, well maintained. White, 150,000km.',
      price: 5500000, condition: 'GOOD', isNegotiable: true,
      tags: ['land-cruiser', 'toyota', 'suv', '4wd', 'v8'],
      imageSeeds: [205, 206],
    },
    {
      subCategorySlug: 'cars',
      title: 'Suzuki Swift 2019 — Manual, Petrol, Low Mileage',
      description: 'Compact and fuel-efficient 2019 Suzuki Swift. 45,000km only. Manual, petrol, very economic. Perfect city car.',
      price: 950000, condition: 'LIKE_NEW', isNegotiable: true,
      tags: ['suzuki', 'swift', 'compact', 'petrol'],
      imageSeeds: [207],
    },
    {
      subCategorySlug: 'motorcycles',
      title: 'Bajaj Pulsar NS200 — 2022, Excellent Condition',
      description: '2022 Bajaj Pulsar NS200. Only 12,000km. All papers in order, no accidents. Red color, comes with helmet.',
      price: 85000, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['bajaj', 'pulsar', 'motorcycle'],
      imageSeeds: [208, 209],
    },
    {
      subCategorySlug: 'motorcycles',
      title: 'Honda CB150R — City Commuter',
      description: 'Honda CB150R perfect for Addis Ababa city commuting. Fuel-efficient, reliable, 25,000km. Blue color.',
      price: 72000, condition: 'GOOD', isNegotiable: true,
      tags: ['honda', 'motorcycle', 'commuter'],
      imageSeeds: [210],
    },
    {
      subCategorySlug: 'commercial-vehicles',
      title: 'Isuzu NPR Truck — 2015, 5-Ton',
      description: 'Isuzu NPR 5-ton cargo truck. 2015 model, 180,000km, diesel. Well maintained. Good for delivery business.',
      price: 1200000, condition: 'GOOD', isNegotiable: true,
      tags: ['isuzu', 'truck', 'cargo', 'commercial'],
      imageSeeds: [211, 212],
    },
    {
      subCategorySlug: 'commercial-vehicles',
      title: 'Toyota HiAce Minibus — 2017, 14-Seater',
      description: '2017 Toyota HiAce 14-seater minibus. Used as airport shuttle. Well maintained. Diesel, 220,000km.',
      price: 1800000, condition: 'GOOD', isNegotiable: false,
      tags: ['toyota', 'hiace', 'minibus', 'taxi'],
      imageSeeds: [213],
    },
    {
      subCategorySlug: 'spare-parts',
      title: 'Toyota Hilux Bumper — Front, 2010-2015 Series',
      description: 'Original Toyota Hilux front bumper for 2010-2015 models. Removed from accident car, body in perfect condition.',
      price: 15000, condition: 'GOOD', isNegotiable: true,
      tags: ['toyota', 'hilux', 'bumper', 'parts'],
      imageSeeds: [214],
    },
    {
      subCategorySlug: 'spare-parts',
      title: 'Hyundai i10 Engine — 1.1L Petrol, Low Mileage',
      description: 'Complete Hyundai i10 1.1L petrol engine. Removed from flooded car. Engine itself is in perfect condition, 60,000km.',
      price: 45000, condition: 'GOOD', isNegotiable: true,
      tags: ['hyundai', 'engine', 'spare-parts'],
      imageSeeds: [215],
    },
  ],

  // ── PROPERTY ─────────────────────────────────────────────────
  property: [
    {
      subCategorySlug: 'houses-for-sale',
      title: 'Modern Villa for Sale — Bole, 4 Bedrooms',
      description: '4-bedroom modern villa in Bole area. 2 floors, 300m² built area on 500m² land. Parking for 2 cars, garden, 24hr security.',
      price: 8500000, condition: 'NEW', isNegotiable: true,
      tags: ['villa', 'bole', 'house', 'sale'],
      imageSeeds: [301, 302],
    },
    {
      subCategorySlug: 'houses-for-sale',
      title: 'G+1 House — Yeka Sub-City, 3 Bedrooms',
      description: '3-bedroom G+1 house in Yeka. 180m², title deed ready. Quiet neighborhood, 5 min from main road. Water and power connected.',
      price: 4200000, condition: 'GOOD', isNegotiable: true,
      tags: ['house', 'yeka', 'g+1', 'sale'],
      imageSeeds: [303],
    },
    {
      subCategorySlug: 'apartments-for-rent',
      title: 'Modern 2BR Apartment for Rent — CMC Road',
      description: '2-bedroom furnished apartment near CMC. 90m², modern kitchen, 24hr water, backup generator, parking included. Available now.',
      price: 25000, condition: 'NEW', isNegotiable: false,
      tags: ['apartment', 'rent', 'cmc', 'furnished'],
      imageSeeds: [304, 305],
    },
    {
      subCategorySlug: 'apartments-for-rent',
      title: 'Studio Apartment — Sarbet, Fully Furnished',
      description: 'Cozy furnished studio near Sarbet. 45m², high-speed internet, hot water, 24hr security. Ideal for singles or students.',
      price: 12000, condition: 'GOOD', isNegotiable: false,
      tags: ['studio', 'rent', 'sarbet', 'furnished'],
      imageSeeds: [306],
    },
    {
      subCategorySlug: 'houses-for-rent',
      title: '4-Bedroom Family House for Rent — Kolfe',
      description: 'Spacious family house in Kolfe. 4 bedrooms, 2 bathrooms, large garden. Water tank and generator backup. 500m from main road.',
      price: 35000, condition: 'GOOD', isNegotiable: true,
      tags: ['house', 'rent', 'kolfe', 'family'],
      imageSeeds: [307, 308],
    },
    {
      subCategorySlug: 'houses-for-rent',
      title: 'Room for Rent — Lideta, Near Merkato',
      description: 'Single room for rent in Lideta area. Shared kitchen and bathroom. Water and electricity included. Ideal for students.',
      price: 3500, condition: 'GOOD', isNegotiable: false,
      tags: ['room', 'rent', 'lideta', 'budget'],
      imageSeeds: [309],
    },
    {
      subCategorySlug: 'land',
      title: 'Land for Sale — Bishoftu, 500m²',
      description: '500 square meter plot in Bishoftu (Debre Zeit). Title deed ready. Near the lake area, great for villa or guesthouse.',
      price: 1200000, condition: 'NEW', isNegotiable: true,
      tags: ['land', 'bishoftu', 'plot', 'sale'],
      imageSeeds: [310],
    },
    {
      subCategorySlug: 'land',
      title: 'Agricultural Land — Adama, 2 Hectares',
      description: '2-hectare farmland near Adama (Nazret). Fertile soil, water access, road access. Currently used for vegetable farming.',
      price: 1800000, condition: 'NEW', isNegotiable: true,
      tags: ['land', 'farm', 'adama', 'agricultural'],
      imageSeeds: [311],
    },
    {
      subCategorySlug: 'commercial-property',
      title: 'Office Space for Rent — Bole, 120m²',
      description: 'Modern open-plan office space in Bole. 120m², 4th floor with elevator, fiber internet ready, meeting room included.',
      price: 65000, condition: 'NEW', isNegotiable: false,
      tags: ['office', 'bole', 'commercial', 'rent'],
      imageSeeds: [312, 313],
    },
    {
      subCategorySlug: 'commercial-property',
      title: 'Shop for Rent — Merkato Area, Ground Floor',
      description: 'Prime location shop in Merkato. 60m² ground floor, high foot traffic. Suitable for retail, pharmacy, or café.',
      price: 45000, condition: 'GOOD', isNegotiable: true,
      tags: ['shop', 'merkato', 'commercial', 'rent'],
      imageSeeds: [314],
    },
  ],

  // ── FASHION ───────────────────────────────────────────────────
  fashion: [
    {
      subCategorySlug: 'mens-clothing',
      title: 'Men\'s Formal Suit — Navy Blue, Size L',
      description: 'Brand new navy blue 2-piece formal suit. Size L (chest 42", waist 36"). Perfect for office or weddings. Never worn.',
      price: 3500, condition: 'NEW', isNegotiable: false,
      tags: ['suit', 'formal', 'men', 'office'],
      imageSeeds: [401],
    },
    {
      subCategorySlug: 'mens-clothing',
      title: 'Casual Men\'s Jeans Bundle — 3 Pairs, Size 32',
      description: '3 pairs of men\'s casual jeans in size 32. Blue, black, and grey. All in excellent condition, worn twice each.',
      price: 1800, condition: 'LIKE_NEW', isNegotiable: true,
      tags: ['jeans', 'casual', 'men'],
      imageSeeds: [402],
    },
    {
      subCategorySlug: 'womens-clothing',
      title: 'Ladies Summer Dress Collection — 5 Pieces',
      description: '5 beautiful summer dresses for women. Sizes M-L. Various colors and patterns. All clean and in great condition.',
      price: 2200, condition: 'LIKE_NEW', isNegotiable: true,
      tags: ['dress', 'women', 'summer'],
      imageSeeds: [403, 404],
    },
    {
      subCategorySlug: 'womens-clothing',
      title: 'Professional Women\'s Blazer — Black, Size M',
      description: 'Elegant black women\'s blazer, size M. Perfect for office wear. Worn 2 times only. High quality fabric.',
      price: 1500, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['blazer', 'women', 'professional', 'office'],
      imageSeeds: [405],
    },
    {
      subCategorySlug: 'traditional-clothing',
      title: 'Ethiopian Habesha Kemis — Traditional White Dress',
      description: 'Beautiful hand-woven Habesha Kemis for women. White with colored border. Size fits M-L. Brand new, perfect for holidays.',
      price: 2800, condition: 'NEW', isNegotiable: false,
      tags: ['habesha', 'kemis', 'traditional', 'ethiopian'],
      imageSeeds: [406, 407],
    },
    {
      subCategorySlug: 'traditional-clothing',
      title: 'Gabi — Hand-Woven Ethiopian Cotton Blanket',
      description: 'Authentic hand-woven Ethiopian Gabi (shawl). Pure cotton, traditional pattern. Keeps you warm, great gift idea.',
      price: 1200, condition: 'NEW', isNegotiable: false,
      tags: ['gabi', 'traditional', 'ethiopian', 'cotton'],
      imageSeeds: [408],
    },
    {
      subCategorySlug: 'shoes',
      title: 'Nike Air Max 270 — Size 42, Black',
      description: 'Original Nike Air Max 270 sneakers. Size 42 (EU), black colorway. Used 3 times, looks new. Comes with box.',
      price: 4500, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['nike', 'sneakers', 'shoes', 'sports'],
      imageSeeds: [409],
    },
    {
      subCategorySlug: 'shoes',
      title: 'Women\'s Leather Heels — Size 38, Brown',
      description: 'Elegant brown leather heels for women. Size 38, 7cm height. Bought from Dubai, used once. Perfect condition.',
      price: 1800, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['heels', 'women', 'leather', 'shoes'],
      imageSeeds: [410],
    },
    {
      subCategorySlug: 'bags-accessories',
      title: 'Leather Laptop Bag — 15" Briefcase Style',
      description: 'Genuine leather laptop briefcase bag. Fits up to 15" laptops. Multiple compartments, shoulder strap included. Dark brown.',
      price: 2500, condition: 'GOOD', isNegotiable: true,
      tags: ['bag', 'laptop', 'leather', 'briefcase'],
      imageSeeds: [411, 412],
    },
    {
      subCategorySlug: 'childrens-clothing',
      title: 'Kids School Uniform Set — Age 8-10',
      description: 'Complete school uniform set for kids aged 8-10. Includes 2 shirts, 2 trousers, tie, and belt. All in good condition.',
      price: 650, condition: 'GOOD', isNegotiable: false,
      tags: ['kids', 'school', 'uniform', 'children'],
      imageSeeds: [413],
    },
  ],

  // ── HOME & FURNITURE ─────────────────────────────────────────
  'home-furniture': [
    {
      subCategorySlug: 'furniture',
      title: 'L-Shaped Sofa — 5 Seater, Grey Fabric',
      description: 'Modern L-shaped sofa, 5-seat capacity. Grey fabric, excellent cushioning. 1 year old, no tears or stains. Must sell — relocating.',
      price: 18000, condition: 'GOOD', isNegotiable: true,
      tags: ['sofa', 'couch', 'living-room', 'furniture'],
      imageSeeds: [501, 502],
    },
    {
      subCategorySlug: 'furniture',
      title: 'Queen Size Bed Frame + Mattress — Solid Wood',
      description: 'Queen size solid wood bed frame with spring mattress. 2 years old, good condition. Delivery available within Addis.',
      price: 12000, condition: 'GOOD', isNegotiable: true,
      tags: ['bed', 'bedroom', 'furniture', 'mattress'],
      imageSeeds: [503],
    },
    {
      subCategorySlug: 'furniture',
      title: 'Office Desk + Chair Set — Ergonomic',
      description: 'Work-from-home setup: wooden desk (140x70cm) with cable management + ergonomic office chair with lumbar support.',
      price: 8500, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['desk', 'chair', 'office', 'wfh'],
      imageSeeds: [504, 505],
    },
    {
      subCategorySlug: 'home-appliances',
      title: 'Samsung 350L Double Door Refrigerator',
      description: 'Samsung 350-liter double door fridge. No Frost technology, 2 years old. Works perfectly. White, delivery available.',
      price: 22000, condition: 'GOOD', isNegotiable: true,
      tags: ['fridge', 'refrigerator', 'samsung', 'appliance'],
      imageSeeds: [506, 507],
    },
    {
      subCategorySlug: 'home-appliances',
      title: 'LG 7KG Washing Machine — Front Loader',
      description: 'LG front-loading washing machine, 7kg capacity. 1.5 years old, all functions working. Quiet operation. White.',
      price: 18000, condition: 'GOOD', isNegotiable: false,
      tags: ['washing-machine', 'lg', 'laundry', 'appliance'],
      imageSeeds: [508],
    },
    {
      subCategorySlug: 'home-appliances',
      title: 'Ariston Gas Stove — 4-Burner with Oven',
      description: 'Ariston 4-burner gas stove with built-in oven. 1 year old. All burners work. Easy to clean. Stainless steel finish.',
      price: 15000, condition: 'GOOD', isNegotiable: true,
      tags: ['gas-stove', 'oven', 'kitchen', 'ariston'],
      imageSeeds: [509],
    },
    {
      subCategorySlug: 'kitchen-dining',
      title: 'Ethiopian Coffee Ceremony Set — Jebena & Cups',
      description: 'Authentic Ethiopian coffee ceremony set. Clay Jebena, 6 ceramic cups, and tray. Perfect gift. Brand new.',
      price: 1500, condition: 'NEW', isNegotiable: false,
      tags: ['coffee', 'ethiopian', 'ceremony', 'kitchen'],
      imageSeeds: [510, 511],
    },
    {
      subCategorySlug: 'kitchen-dining',
      title: 'Non-Stick Cookware Set — 6 Pieces',
      description: '6-piece non-stick cookware set. Pots and pans in various sizes. Used 4 months, in great condition. Induction compatible.',
      price: 3500, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['cookware', 'pots', 'pans', 'kitchen'],
      imageSeeds: [512],
    },
    {
      subCategorySlug: 'bedding',
      title: 'King Size Duvet + 2 Pillows — Egyptian Cotton',
      description: 'Egyptian cotton king-size duvet set. Includes 2 pillows. Machine washable. Very soft, keeps warm. Brand new, unused.',
      price: 4500, condition: 'NEW', isNegotiable: false,
      tags: ['duvet', 'pillow', 'bedding', 'cotton'],
      imageSeeds: [513],
    },
    {
      subCategorySlug: 'garden-outdoor',
      title: 'Garden Furniture Set — Table + 4 Chairs, Plastic',
      description: 'Outdoor garden set with round table and 4 chairs. UV resistant plastic, weatherproof. White color. Used one season.',
      price: 6500, condition: 'GOOD', isNegotiable: true,
      tags: ['garden', 'outdoor', 'furniture', 'patio'],
      imageSeeds: [514],
    },
  ],

  // ── SERVICES ─────────────────────────────────────────────────
  services: [
    {
      subCategorySlug: 'it-tech-services',
      title: 'Professional Website Development Service',
      description: 'Full-stack web developer offering website development. React, Node.js, mobile apps. Portfolio available. Fast delivery.',
      price: 15000, condition: 'NEW', isNegotiable: true,
      tags: ['web-development', 'programming', 'it', 'react'],
      imageSeeds: [601],
    },
    {
      subCategorySlug: 'it-tech-services',
      title: 'Laptop & Computer Repair — Home Service',
      description: 'Certified technician for laptop and PC repair. Screen replacement, virus removal, data recovery, OS installation.',
      price: 500, condition: 'NEW', isNegotiable: true,
      tags: ['laptop-repair', 'computer', 'it', 'technician'],
      imageSeeds: [602],
    },
    {
      subCategorySlug: 'construction-repair',
      title: 'Professional House Painting Service',
      description: 'Experienced painters for interior and exterior house painting. We supply all materials. Free quote, guaranteed quality.',
      price: 2500, condition: 'NEW', isNegotiable: true,
      tags: ['painting', 'construction', 'house', 'interior'],
      imageSeeds: [603, 604],
    },
    {
      subCategorySlug: 'construction-repair',
      title: 'Plumbing & Electrical Repair Service',
      description: 'Licensed plumber and electrician. Water pipe repairs, electrical wiring, fixture installation. Available 7 days a week.',
      price: 800, condition: 'NEW', isNegotiable: true,
      tags: ['plumbing', 'electrical', 'repair', 'construction'],
      imageSeeds: [605],
    },
    {
      subCategorySlug: 'education-tutoring',
      title: 'English Language Tutoring — All Levels',
      description: 'Certified English teacher offering private lessons. Conversational English, grammar, IELTS/TOEFL preparation. Online or in-person.',
      price: 300, condition: 'NEW', isNegotiable: false,
      tags: ['english', 'tutoring', 'education', 'ielts'],
      imageSeeds: [606],
    },
    {
      subCategorySlug: 'education-tutoring',
      title: 'Mathematics & Physics Tutoring — Grade 9-12',
      description: 'University graduate offering math and physics tutoring for high school students. Ethiopian curriculum. Home visits available.',
      price: 250, condition: 'NEW', isNegotiable: false,
      tags: ['math', 'physics', 'tutoring', 'highschool'],
      imageSeeds: [607],
    },
    {
      subCategorySlug: 'photography-video',
      title: 'Professional Wedding Photography Package',
      description: 'Full-day wedding photography + videography. 500+ edited photos, highlight video. 10 years experience in Ethiopian weddings.',
      price: 25000, condition: 'NEW', isNegotiable: true,
      tags: ['wedding', 'photography', 'videography', 'events'],
      imageSeeds: [608, 609],
    },
    {
      subCategorySlug: 'events-catering',
      title: 'Ethiopian Catering Service — Traditional Food',
      description: 'Traditional Ethiopian catering for weddings, meetings, and parties. Injera, tibs, doro wot, and more. Minimum 20 persons.',
      price: 350, condition: 'NEW', isNegotiable: true,
      tags: ['catering', 'ethiopian-food', 'events', 'wedding'],
      imageSeeds: [610],
    },
    {
      subCategorySlug: 'moving-logistics',
      title: 'House Moving Service — Addis Ababa',
      description: 'Professional house moving service within Addis. Packing, loading, transport, unloading. Truck with helpers. Insurance included.',
      price: 3000, condition: 'NEW', isNegotiable: true,
      tags: ['moving', 'logistics', 'transport', 'relocation'],
      imageSeeds: [611],
    },
    {
      subCategorySlug: 'health-beauty-services',
      title: 'Mobile Hair Salon — Home Visits, Ladies',
      description: 'Professional hairdresser comes to your home. Haircut, braiding, coloring, treatment. All tools and products provided.',
      price: 400, condition: 'NEW', isNegotiable: false,
      tags: ['hair', 'salon', 'beauty', 'hairstyle'],
      imageSeeds: [612],
    },
  ],

  // ── AGRICULTURE ───────────────────────────────────────────────
  agriculture: [
    {
      subCategorySlug: 'livestock',
      title: 'Dairy Cows for Sale — Friesian Crossbreed, x3',
      description: '3 Friesian crossbreed dairy cows, each producing 15-18 liters per day. 3-5 years old, vaccinated. Sold together or separately.',
      price: 55000, condition: 'NEW', isNegotiable: true,
      tags: ['cow', 'dairy', 'livestock', 'farming'],
      imageSeeds: [701, 702],
    },
    {
      subCategorySlug: 'livestock',
      title: 'Fat-Tailed Sheep — 10 Head, Ready for Sale',
      description: '10 healthy fat-tailed sheep ready for market. All vaccinated and dewormed. Good weight. Available in Bishoftu.',
      price: 8500, condition: 'NEW', isNegotiable: true,
      tags: ['sheep', 'livestock', 'farm'],
      imageSeeds: [703],
    },
    {
      subCategorySlug: 'crops-seeds',
      title: 'Teff (ጤፍ) — 1 Quintal, Grade 1 Quality',
      description: 'Premium Grade 1 White Teff from Mojo area. 100kg (1 quintal). Clean and dry, ready for use. Direct from farm.',
      price: 7500, condition: 'NEW', isNegotiable: true,
      tags: ['teff', 'grain', 'crops', 'ethiopian'],
      imageSeeds: [704],
    },
    {
      subCategorySlug: 'crops-seeds',
      title: 'Avocado — 500 Trees Farm, Jimma Region',
      description: 'Avocado farm with 500 mature trees. Harvested twice yearly. 3-hectare farm in Jimma. Buyer visits welcome.',
      price: 180000, condition: 'NEW', isNegotiable: true,
      tags: ['avocado', 'farm', 'crops', 'jimma'],
      imageSeeds: [705, 706],
    },
    {
      subCategorySlug: 'farm-equipment',
      title: 'Water Pump — 2-Inch Diesel, 3HP',
      description: '3HP diesel water pump. Used for irrigation 2 seasons. Well maintained, starts easily. Comes with 20m of pipe.',
      price: 18000, condition: 'GOOD', isNegotiable: true,
      tags: ['water-pump', 'irrigation', 'farm-equipment'],
      imageSeeds: [707],
    },
    {
      subCategorySlug: 'farm-equipment',
      title: 'Hand Tractor (Power Tiller) — 12HP Diesel',
      description: '12HP diesel hand tractor / power tiller. Used one season for rice farming. Perfect working condition. Ready for delivery.',
      price: 65000, condition: 'GOOD', isNegotiable: true,
      tags: ['tractor', 'power-tiller', 'farm-equipment'],
      imageSeeds: [708, 709],
    },
    {
      subCategorySlug: 'poultry',
      title: '500 Layer Hens — 6 Months Old, Rhodes Island',
      description: '500 Rhodes Island Red layer hens, 6 months old and already laying. 85-90% lay rate. Vaccinated. Farm in Adama.',
      price: 450, condition: 'NEW', isNegotiable: true,
      tags: ['poultry', 'hens', 'layer', 'eggs'],
      imageSeeds: [710],
    },
    {
      subCategorySlug: 'poultry',
      title: 'Day-Old Broiler Chicks — 1000 Minimum Order',
      description: 'Day-old broiler chicks from certified hatchery. Vaccinated (Marek\'s, NDV). Delivery available within Addis. 1000 min order.',
      price: 65, condition: 'NEW', isNegotiable: false,
      tags: ['chicks', 'broiler', 'poultry', 'hatchery'],
      imageSeeds: [711],
    },
    {
      subCategorySlug: 'livestock',
      title: 'Honey Bees — 10 Hive Starter Kit, Jimma',
      description: '10 established bee hives with Italian queens. Includes 2 honey supers each. Good honey production. Training available.',
      price: 25000, condition: 'NEW', isNegotiable: true,
      tags: ['bees', 'honey', 'beekeeping', 'hive'],
      imageSeeds: [712],
    },
    {
      subCategorySlug: 'crops-seeds',
      title: 'Ethiopian Sidama Coffee Beans — 50kg, Washed',
      description: 'Premium washed Sidama coffee beans. Grade 1, sun-dried. Harvested 2026 season. 50kg available. Perfect for export or local.',
      price: 15000, condition: 'NEW', isNegotiable: true,
      tags: ['coffee', 'sidama', 'beans', 'export'],
      imageSeeds: [713, 714],
    },
  ],

  // ── BABY & KIDS ───────────────────────────────────────────────
  'baby-kids': [
    {
      subCategorySlug: 'baby-clothes',
      title: 'Baby Clothes Bundle — 0-3 Months, 20 Pieces',
      description: '20-piece baby clothing bundle for 0-3 months. Onesies, sleepsuits, socks, hats. All clean and in good condition.',
      price: 1200, condition: 'GOOD', isNegotiable: false,
      tags: ['baby', 'newborn', 'clothes', 'bundle'],
      imageSeeds: [801],
    },
    {
      subCategorySlug: 'baby-clothes',
      title: 'Baby Girl Summer Bundle — 6-12 Months',
      description: 'Adorable summer baby girl clothes. 6-12 months. Dresses, shorts, tops. All washed and clean. Some worn once.',
      price: 950, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['baby-girl', 'clothes', 'summer'],
      imageSeeds: [802],
    },
    {
      subCategorySlug: 'toys',
      title: 'LEGO Classic Set — 500+ Pieces, Ages 6+',
      description: 'LEGO Classic brick set, 500+ pieces. All pieces present, cleaned. Great for creative play. Comes in original box.',
      price: 2500, condition: 'GOOD', isNegotiable: false,
      tags: ['lego', 'toys', 'kids', 'creative'],
      imageSeeds: [803, 804],
    },
    {
      subCategorySlug: 'toys',
      title: 'Kids Ride-On Electric Car — 12V, Remote Control',
      description: 'Kids electric ride-on car. 12V battery, remote control for parents. Max speed 5km/h. Music and lights. Blue color.',
      price: 8500, condition: 'GOOD', isNegotiable: true,
      tags: ['ride-on', 'electric-car', 'kids-toy', 'remote-control'],
      imageSeeds: [805],
    },
    {
      subCategorySlug: 'toys',
      title: 'Educational Wooden Puzzle Set — 5 Puzzles',
      description: '5 educational wooden puzzles for toddlers (ages 2-5). Numbers, animals, alphabet. Bright colors. All pieces intact.',
      price: 800, condition: 'GOOD', isNegotiable: false,
      tags: ['puzzle', 'educational', 'toddler', 'wooden'],
      imageSeeds: [806],
    },
    {
      subCategorySlug: 'strollers-gear',
      title: 'Chicco Baby Stroller — Travel System with Car Seat',
      description: 'Chicco travel system: stroller + infant car seat. Foldable, lightweight. Excellent condition, used 8 months. Grey.',
      price: 15000, condition: 'GOOD', isNegotiable: true,
      tags: ['stroller', 'car-seat', 'chicco', 'baby'],
      imageSeeds: [807, 808],
    },
    {
      subCategorySlug: 'strollers-gear',
      title: 'Baby Cot — Wooden with Mattress, Converts to Toddler Bed',
      description: 'Solid wood baby cot that converts to toddler bed. Adjustable mattress height. Includes new mattress. White color.',
      price: 9500, condition: 'GOOD', isNegotiable: true,
      tags: ['cot', 'crib', 'baby', 'bed'],
      imageSeeds: [809],
    },
    {
      subCategorySlug: 'strollers-gear',
      title: 'Medela Breast Pump — Electric Double',
      description: 'Medela Swing Maxi double electric breast pump. Used 4 months. All accessories present. Sterilized and in perfect working order.',
      price: 6500, condition: 'GOOD', isNegotiable: false,
      tags: ['breast-pump', 'medela', 'baby', 'feeding'],
      imageSeeds: [810],
    },
    {
      subCategorySlug: 'baby-clothes',
      title: 'Baby Boy Clothes — 12-18 Months, 15 Pieces',
      description: '15 pieces of baby boy clothing for 12-18 months. T-shirts, trousers, shoes, and jacket included. All good condition.',
      price: 1100, condition: 'GOOD', isNegotiable: false,
      tags: ['baby-boy', 'clothes', '12-months'],
      imageSeeds: [811],
    },
    {
      subCategorySlug: 'toys',
      title: 'Kids Bicycle — 16-Inch Wheels, Age 4-7',
      description: 'Children\'s 16-inch bicycle with training wheels. Suitable for age 4-7. Helmet included. Blue and white. Good condition.',
      price: 3500, condition: 'GOOD', isNegotiable: true,
      tags: ['bicycle', 'kids', 'bike', 'outdoor'],
      imageSeeds: [812],
    },
  ],

  // ── SPORTS & FITNESS ─────────────────────────────────────────
  'sports-fitness': [
    {
      subCategorySlug: 'sports-equipment',
      title: 'Professional Football — Size 5, Adidas',
      description: 'Adidas Finale Champions League football. Size 5, official weight. Used in 10 matches. Very good condition.',
      price: 1200, condition: 'GOOD', isNegotiable: false,
      tags: ['football', 'soccer', 'adidas', 'sports'],
      imageSeeds: [901],
    },
    {
      subCategorySlug: 'sports-equipment',
      title: 'Tennis Racket Set — 2 Wilson Rackets + Bag',
      description: '2 Wilson tennis rackets with carry bag and 3 balls. Adult size. Used one season. Great for beginners or recreational play.',
      price: 3500, condition: 'GOOD', isNegotiable: true,
      tags: ['tennis', 'racket', 'wilson', 'sports'],
      imageSeeds: [902],
    },
    {
      subCategorySlug: 'gym-fitness',
      title: 'Adjustable Dumbbell Set — 5-30kg, Pair',
      description: 'Adjustable dumbbell pair, 5-30kg each. Quick-adjust mechanism. Excellent home gym solution. Like new, used 3 months.',
      price: 12000, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['dumbbell', 'gym', 'weights', 'fitness'],
      imageSeeds: [903, 904],
    },
    {
      subCategorySlug: 'gym-fitness',
      title: 'Treadmill — Electric, 1-16 km/h',
      description: 'Electric treadmill with 12 speed settings. Incline adjustment, heart rate monitor, calorie counter. 1.5 years old.',
      price: 35000, condition: 'GOOD', isNegotiable: true,
      tags: ['treadmill', 'gym', 'cardio', 'fitness'],
      imageSeeds: [905, 906],
    },
    {
      subCategorySlug: 'gym-fitness',
      title: 'Yoga Mat + Block + Strap Bundle',
      description: 'Complete yoga starter kit. 6mm thick non-slip mat (183x61cm), 2 cork blocks, and 1 cotton strap. Barely used. Purple.',
      price: 1800, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['yoga', 'mat', 'fitness', 'wellness'],
      imageSeeds: [907],
    },
    {
      subCategorySlug: 'bicycles',
      title: 'Mountain Bike — 29" Shimano 21-Speed',
      description: '29-inch mountain bike with Shimano 21-speed gears. Front suspension fork, disc brakes. Good condition. Blue frame.',
      price: 22000, condition: 'GOOD', isNegotiable: true,
      tags: ['bicycle', 'mountain-bike', 'shimano', 'cycling'],
      imageSeeds: [908, 909],
    },
    {
      subCategorySlug: 'bicycles',
      title: 'Road Bike — Lightweight Aluminum, 700C',
      description: 'Lightweight aluminum road bike. 700C wheels, 18-speed Shimano gears. Great for commuting or fitness riding. Black.',
      price: 18000, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['road-bike', 'cycling', 'bicycle', 'commute'],
      imageSeeds: [910],
    },
    {
      subCategorySlug: 'sports-equipment',
      title: 'Boxing Gloves + Punching Bag — Set',
      description: 'Complete boxing set: 12oz gloves, hand wraps, and 70cm punching bag with wall bracket. All in good condition.',
      price: 4500, condition: 'GOOD', isNegotiable: true,
      tags: ['boxing', 'gloves', 'punching-bag', 'martial-arts'],
      imageSeeds: [911],
    },
    {
      subCategorySlug: 'gym-fitness',
      title: 'Pull-Up Bar + Resistance Bands Set',
      description: 'Doorframe pull-up bar (fits 70-100cm doors) + set of 5 resistance bands. Home workout essentials. Like new.',
      price: 2200, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['pull-up', 'resistance-bands', 'home-gym', 'fitness'],
      imageSeeds: [912],
    },
    {
      subCategorySlug: 'sports-equipment',
      title: 'Swimming Goggles + Swim Cap — Speedo Set',
      description: 'Speedo adult swimming set. Anti-fog UV-protection goggles (size universal) + silicone swim cap. Blue. Used twice.',
      price: 850, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['swimming', 'goggles', 'speedo', 'sports'],
      imageSeeds: [913],
    },
  ],

  // ── BOOKS & EDUCATION ─────────────────────────────────────────
  'books-education': [
    {
      subCategorySlug: 'books',
      title: 'Ethiopian Grade 12 Textbook Bundle — All Subjects',
      description: 'Complete Grade 12 textbook set. Math, Physics, Chemistry, Biology, English, History. Good condition, notes inside.',
      price: 850, condition: 'GOOD', isNegotiable: false,
      tags: ['textbooks', 'grade-12', 'school', 'ethiopian'],
      imageSeeds: [1001],
    },
    {
      subCategorySlug: 'books',
      title: '"Fiker Eske Mekabir" (ፍቅር እስከ መቃብር) — Haddis Alemayehu',
      description: 'Classic Ethiopian novel by Haddis Alemayehu. Good condition, all pages intact. Must-read Ethiopian literature.',
      price: 250, condition: 'GOOD', isNegotiable: false,
      tags: ['amharic', 'novel', 'ethiopian', 'literature'],
      imageSeeds: [1002],
    },
    {
      subCategorySlug: 'books',
      title: 'Software Engineering Textbooks — 4 University Books',
      description: '4 Computer Science university textbooks: Algorithms, OS, Database Systems, Computer Networks. Good condition.',
      price: 1500, condition: 'GOOD', isNegotiable: true,
      tags: ['computer-science', 'university', 'programming', 'textbooks'],
      imageSeeds: [1003, 1004],
    },
    {
      subCategorySlug: 'books',
      title: 'Self-Help Book Bundle — 10 Popular Titles in English',
      description: '10 popular self-help books: Atomic Habits, 7 Habits, Rich Dad Poor Dad, Mindset, etc. All in good condition.',
      price: 2000, condition: 'GOOD', isNegotiable: true,
      tags: ['self-help', 'books', 'motivation', 'reading'],
      imageSeeds: [1005],
    },
    {
      subCategorySlug: 'school-supplies',
      title: 'Scientific Calculator — Casio FX-991ES Plus',
      description: 'Casio FX-991ES Plus scientific calculator. Perfect for high school and university math. All functions working. No scratches.',
      price: 650, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['calculator', 'casio', 'school', 'math'],
      imageSeeds: [1006],
    },
    {
      subCategorySlug: 'school-supplies',
      title: 'School Backpack — Ergonomic 30L, Grade 5-10',
      description: 'Durable ergonomic school backpack. 30L capacity, padded back, laptop compartment. Used one school year. Blue.',
      price: 550, condition: 'GOOD', isNegotiable: false,
      tags: ['backpack', 'school-bag', 'student'],
      imageSeeds: [1007],
    },
    {
      subCategorySlug: 'books',
      title: 'Medical Reference Books — Harrison\'s Principles + Robbins Pathology',
      description: 'Two essential medical reference books: Harrison\'s Principles of Internal Medicine + Robbins Basic Pathology. Good condition.',
      price: 4500, condition: 'GOOD', isNegotiable: true,
      tags: ['medical', 'medicine', 'textbooks', 'university'],
      imageSeeds: [1008, 1009],
    },
    {
      subCategorySlug: 'school-supplies',
      title: 'Stationery Bundle — Pens, Notebooks, Rulers (50-piece)',
      description: '50-piece stationery pack. 20 pens, 10 notebooks, 5 rulers, 10 pencils, 5 highlighters. All new, branded quality.',
      price: 450, condition: 'NEW', isNegotiable: false,
      tags: ['stationery', 'school', 'pens', 'notebooks'],
      imageSeeds: [1010],
    },
    {
      subCategorySlug: 'books',
      title: 'Ethiopian Business Law — Fasika Tadesse (Amharic)',
      description: 'Ethiopian commercial code and business law reference book in Amharic. Essential for law students and business owners.',
      price: 350, condition: 'GOOD', isNegotiable: false,
      tags: ['law', 'ethiopian', 'amharic', 'business'],
      imageSeeds: [1011],
    },
    {
      subCategorySlug: 'school-supplies',
      title: 'Art Supplies Kit — Drawing and Painting, 60 Pieces',
      description: '60-piece professional art kit: colored pencils, watercolors, brushes, sketchpad, eraser. Perfect for students.',
      price: 1200, condition: 'NEW', isNegotiable: false,
      tags: ['art', 'drawing', 'painting', 'school-supplies'],
      imageSeeds: [1012],
    },
  ],

  // ── BEAUTY & PERSONAL CARE ────────────────────────────────────
  'beauty-personal-care': [
    {
      subCategorySlug: 'skincare',
      title: 'CeraVe Moisturizing Cream + Cleanser Set',
      description: 'CeraVe starter skincare set: 340g moisturizing cream + 473ml hydrating cleanser. Both sealed and new. USA version.',
      price: 1800, condition: 'NEW', isNegotiable: false,
      tags: ['skincare', 'cerave', 'moisturizer', 'cleanser'],
      imageSeeds: [1101],
    },
    {
      subCategorySlug: 'skincare',
      title: 'Vitamin C Serum + Sunscreen Bundle — Korean Skincare',
      description: 'Korean skincare duo: 30ml Vitamin C serum + SPF 50 sunscreen. Both new and sealed. Great for brightening skin.',
      price: 2200, condition: 'NEW', isNegotiable: false,
      tags: ['vitamin-c', 'serum', 'sunscreen', 'korean-skincare'],
      imageSeeds: [1102, 1103],
    },
    {
      subCategorySlug: 'hair-care',
      title: 'Ethiopian Castor Oil — Pure, Cold Pressed, 500ml',
      description: 'Pure cold-pressed Ethiopian castor oil. Excellent for hair growth, scalp treatment, and skin care. No additives.',
      price: 450, condition: 'NEW', isNegotiable: false,
      tags: ['castor-oil', 'hair-care', 'natural', 'ethiopian'],
      imageSeeds: [1104],
    },
    {
      subCategorySlug: 'hair-care',
      title: 'Professional Hair Straightener — Babyliss 230°C',
      description: 'Babyliss Pro hair straightener with ceramic plates. 230°C max temp, ionic technology. Used 5 times. Like new.',
      price: 3500, condition: 'LIKE_NEW', isNegotiable: false,
      tags: ['straightener', 'hair-tools', 'babyliss', 'hair-care'],
      imageSeeds: [1105],
    },
    {
      subCategorySlug: 'makeup',
      title: 'Makeup Starter Bundle — Foundation, Lipstick, Mascara',
      description: '5-piece makeup bundle: foundation (medium shade), 2 lipsticks, mascara, and eyeshadow palette. All new and sealed.',
      price: 2800, condition: 'NEW', isNegotiable: false,
      tags: ['makeup', 'foundation', 'lipstick', 'mascara'],
      imageSeeds: [1106, 1107],
    },
    {
      subCategorySlug: 'makeup',
      title: 'Eyeshadow Palette — 42 Colors, Urban Decay Style',
      description: '42-color professional eyeshadow palette. Matte and shimmer shades. Great pigmentation. Brand new, sealed.',
      price: 1500, condition: 'NEW', isNegotiable: false,
      tags: ['eyeshadow', 'palette', 'makeup', 'beauty'],
      imageSeeds: [1108],
    },
    {
      subCategorySlug: 'perfumes',
      title: 'Oud Wood Perfume — Arabic Style, 100ml',
      description: 'Rich Oud Wood perfume, Arabic style. Long-lasting (10+ hours). 100ml EDP. New and sealed. Great as a gift.',
      price: 2500, condition: 'NEW', isNegotiable: false,
      tags: ['perfume', 'oud', 'arabic', 'fragrance'],
      imageSeeds: [1109],
    },
    {
      subCategorySlug: 'perfumes',
      title: 'Chanel Chance Eau Tendre — 100ml EDP (Inspired)',
      description: 'High-quality Chanel Chance Eau Tendre-inspired perfume. 100ml EDP. Fresh floral scent. Lasts 6-8 hours. New.',
      price: 1800, condition: 'NEW', isNegotiable: false,
      tags: ['perfume', 'chanel', 'fragrance', 'floral'],
      imageSeeds: [1110],
    },
    {
      subCategorySlug: 'skincare',
      title: 'Aloe Vera Gel — 100% Pure, 200g',
      description: 'Pure aloe vera gel, 200g. Multi-purpose: moisturizer, after-sun, hair gel, wound healing. Organic and natural.',
      price: 350, condition: 'NEW', isNegotiable: false,
      tags: ['aloe-vera', 'natural', 'skincare', 'organic'],
      imageSeeds: [1111],
    },
    {
      subCategorySlug: 'hair-care',
      title: 'Hair Relaxer Kit — Strength + Neutralizer + Conditioner',
      description: 'Complete hair relaxer kit: relaxer (regular strength), neutralizing shampoo, and deep conditioner. For shoulder-length hair.',
      price: 850, condition: 'NEW', isNegotiable: false,
      tags: ['hair-relaxer', 'hair-care', 'hair-treatment'],
      imageSeeds: [1112],
    },
  ],

  // ── FOOD & BEVERAGES ─────────────────────────────────────────
  'food-beverages': [
    {
      subCategorySlug: 'fresh-produce',
      title: 'Fresh Organic Vegetables Box — Weekly Delivery, Addis',
      description: 'Weekly organic vegetable box. Tomatoes, cabbage, carrots, onions, peppers and seasonal produce. Farm-fresh, delivered to your door.',
      price: 350, condition: 'NEW', isNegotiable: false,
      tags: ['vegetables', 'organic', 'fresh', 'delivery'],
      imageSeeds: [1201, 1202],
    },
    {
      subCategorySlug: 'fresh-produce',
      title: 'Avocado — 20kg Box, Fresh Jimma',
      description: 'Fresh avocados from Jimma farm. 20kg box, ripe and ready. Great for juice, guacamole, or salad. Available weekly.',
      price: 1200, condition: 'NEW', isNegotiable: true,
      tags: ['avocado', 'fresh', 'jimma', 'fruit'],
      imageSeeds: [1203],
    },
    {
      subCategorySlug: 'fresh-produce',
      title: 'Ethiopian Honey — Pure Raw Honey, 1kg',
      description: 'Pure raw Ethiopian honey from highland bees. Unprocessed, no additives. Dark amber color, rich flavor. 1kg jar.',
      price: 650, condition: 'NEW', isNegotiable: false,
      tags: ['honey', 'ethiopian', 'raw', 'natural'],
      imageSeeds: [1204],
    },
    {
      subCategorySlug: 'packaged-food',
      title: 'Injera (ኢንጀራ) — 30 Pieces, Fresh Daily',
      description: 'Freshly made traditional Ethiopian injera. 30 pieces per order. Made with 100% teff. Available for pickup or delivery in Addis.',
      price: 450, condition: 'NEW', isNegotiable: false,
      tags: ['injera', 'ethiopian-food', 'teff', 'traditional'],
      imageSeeds: [1205, 1206],
    },
    {
      subCategorySlug: 'packaged-food',
      title: 'Berbere Spice Mix — Authentic Ethiopian, 500g',
      description: 'Authentic homemade Berbere spice blend. Perfectly balanced for tibs, doro wot, and stews. 500g bag. No preservatives.',
      price: 180, condition: 'NEW', isNegotiable: false,
      tags: ['berbere', 'spice', 'ethiopian', 'cooking'],
      imageSeeds: [1207],
    },
    {
      subCategorySlug: 'packaged-food',
      title: 'Niter Kibbeh (ቅቤ) — Spiced Clarified Butter, 500g',
      description: 'Traditional Niter Kibbeh (Ethiopian spiced clarified butter). 500g jar. Perfect for tibs, eggs, or bread. Homemade.',
      price: 220, condition: 'NEW', isNegotiable: false,
      tags: ['kibbeh', 'butter', 'ethiopian', 'cooking'],
      imageSeeds: [1208],
    },
    {
      subCategorySlug: 'beverages',
      title: 'Tej (ጠጅ) — Traditional Ethiopian Honey Wine, 1L',
      description: 'Homemade traditional Ethiopian Tej (honey wine). 1-liter bottle. Well fermented, naturally sweet. Local pickup only.',
      price: 350, condition: 'NEW', isNegotiable: false,
      tags: ['tej', 'honey-wine', 'ethiopian', 'beverage'],
      imageSeeds: [1209],
    },
    {
      subCategorySlug: 'beverages',
      title: 'Cold-Pressed Juice Box — 12 Bottles, Mango & Passion Fruit',
      description: '12-bottle box of cold-pressed mango and passion fruit juice. No added sugar or preservatives. 300ml each. Fresh weekly.',
      price: 480, condition: 'NEW', isNegotiable: false,
      tags: ['juice', 'mango', 'cold-pressed', 'beverages'],
      imageSeeds: [1210, 1211],
    },
    {
      subCategorySlug: 'fresh-produce',
      title: 'Mango — 10kg Box, Arba Minch Variety',
      description: 'Sweet Arba Minch mangoes. 10kg box, perfectly ripe. Available June-August. Wholesale price, minimum 5 boxes.',
      price: 800, condition: 'NEW', isNegotiable: true,
      tags: ['mango', 'fruit', 'arba-minch', 'fresh'],
      imageSeeds: [1212],
    },
    {
      subCategorySlug: 'packaged-food',
      title: 'Ethiopian Popcorn (ፖፕኮርን) — Flavored, 10 Bags',
      description: 'Homemade Ethiopian-style flavored popcorn. Berbere, butter, and cheese flavors. 10 bags of 150g each. Preservative-free.',
      price: 300, condition: 'NEW', isNegotiable: false,
      tags: ['popcorn', 'snack', 'ethiopian', 'homemade'],
      imageSeeds: [1213],
    },
  ],

  // ── INDUSTRIAL & BUSINESS ─────────────────────────────────────
  'industrial-business': [
    {
      subCategorySlug: 'office-equipment',
      title: 'HP LaserJet Pro Printer — MFP, Print/Scan/Copy',
      description: 'HP LaserJet Pro MFP. Prints, scans, and copies. WiFi connectivity, 25ppm. 1 year old, well maintained. Comes with extra toner.',
      price: 18000, condition: 'GOOD', isNegotiable: true,
      tags: ['printer', 'hp', 'laserjet', 'office'],
      imageSeeds: [1301, 1302],
    },
    {
      subCategorySlug: 'office-equipment',
      title: 'Office Chairs — Ergonomic, Set of 5',
      description: '5 ergonomic office chairs with armrests and lumbar support. Mesh back, adjustable height. Good condition. Sold as set.',
      price: 15000, condition: 'GOOD', isNegotiable: true,
      tags: ['office-chairs', 'ergonomic', 'furniture', 'office'],
      imageSeeds: [1303],
    },
    {
      subCategorySlug: 'office-equipment',
      title: 'UPS (Uninterruptible Power Supply) — 1500VA',
      description: '1500VA UPS for PC or server protection. Protects against power cuts and surges. 1 year old, 25-min backup time.',
      price: 8500, condition: 'GOOD', isNegotiable: false,
      tags: ['ups', 'power-backup', 'office', 'electronics'],
      imageSeeds: [1304],
    },
    {
      subCategorySlug: 'industrial-machinery',
      title: 'Industrial Sewing Machine — Brother DB2-B755',
      description: 'Industrial lockstitch sewing machine. 5000rpm, direct drive motor. Ideal for garment factories. 2 years old, full service.',
      price: 55000, condition: 'GOOD', isNegotiable: true,
      tags: ['sewing-machine', 'industrial', 'garment', 'brother'],
      imageSeeds: [1305, 1306],
    },
    {
      subCategorySlug: 'industrial-machinery',
      title: 'Generator — Diesel 20KVA, Perkins Engine',
      description: '20KVA diesel generator with Perkins engine. Soundproofed canopy. 1500 hours run. Well maintained. Good for small factory.',
      price: 350000, condition: 'GOOD', isNegotiable: true,
      tags: ['generator', 'diesel', 'perkins', 'power'],
      imageSeeds: [1307, 1308],
    },
    {
      subCategorySlug: 'industrial-machinery',
      title: 'Welding Machine — MIG 350A with Gas Regulator',
      description: 'MIG welder 350A with CO2 gas regulator and wire spool. Great for metal fabrication. 2 years old, works perfectly.',
      price: 45000, condition: 'GOOD', isNegotiable: true,
      tags: ['welding', 'mig', 'metal', 'fabrication'],
      imageSeeds: [1309],
    },
    {
      subCategorySlug: 'raw-materials',
      title: 'Iron Rods — 10mm, 100 Pieces',
      description: '10mm construction iron rods, 100 pieces x 12 meters. Grade 60, locally sourced. Delivery available in Addis.',
      price: 85000, condition: 'NEW', isNegotiable: true,
      tags: ['iron-rods', 'construction', 'rebar', 'steel'],
      imageSeeds: [1310],
    },
    {
      subCategorySlug: 'raw-materials',
      title: 'Cement — 100 Bags, Messebo Brand',
      description: '100 bags of Messebo Portland cement (50kg each). Grade 42.5. Fresh batch, stored properly. Wholesale price.',
      price: 70000, condition: 'NEW', isNegotiable: true,
      tags: ['cement', 'messebo', 'construction', 'building'],
      imageSeeds: [1311],
    },
    {
      subCategorySlug: 'office-equipment',
      title: 'Cash Register — Electronic, POS System',
      description: 'Electronic cash register with receipt printer and cash drawer. For retail shop. 1 year old, all functions working.',
      price: 12000, condition: 'GOOD', isNegotiable: true,
      tags: ['cash-register', 'pos', 'retail', 'shop'],
      imageSeeds: [1312],
    },
    {
      subCategorySlug: 'industrial-machinery',
      title: 'Air Compressor — 50L Tank, 2HP Electric',
      description: '50-liter air compressor with 2HP electric motor. 8 bar max pressure. For tire inflation, spray painting, tools. 18 months old.',
      price: 22000, condition: 'GOOD', isNegotiable: false,
      tags: ['compressor', 'air-compressor', 'tools', 'industrial'],
      imageSeeds: [1313],
    },
  ],

  // ── JOBS ─────────────────────────────────────────────────────
  jobs: [
    {
      subCategorySlug: 'full-time-jobs',
      title: 'Accountant Needed — Addis Ababa, Full Time',
      description: 'Looking for an experienced accountant. Requirements: degree in accounting, 3+ years experience, QuickBooks knowledge. Salary negotiable.',
      price: 15000, condition: 'NEW', isNegotiable: true,
      tags: ['accounting', 'finance', 'job', 'addis'],
      imageSeeds: [1401],
    },
    {
      subCategorySlug: 'full-time-jobs',
      title: 'Software Developer — React Native & Node.js',
      description: 'Hiring full-stack developer. React Native mobile + Node.js backend. 2+ years experience, portfolio required. Remote/hybrid.',
      price: 35000, condition: 'NEW', isNegotiable: true,
      tags: ['developer', 'programming', 'tech', 'react-native'],
      imageSeeds: [1402],
    },
    {
      subCategorySlug: 'full-time-jobs',
      title: 'Restaurant Manager — 5-Star Hotel, Addis',
      description: 'Luxury hotel seeking experienced restaurant manager. Hospitality degree + 5 years experience. English fluency required.',
      price: 25000, condition: 'NEW', isNegotiable: true,
      tags: ['restaurant', 'hotel', 'manager', 'hospitality'],
      imageSeeds: [1403],
    },
    {
      subCategorySlug: 'part-time-jobs',
      title: 'Evening Data Entry Clerk — Work From Home',
      description: 'Part-time data entry job, 4 hours per evening. Good typing speed required. Payment per task. Training provided.',
      price: 5000, condition: 'NEW', isNegotiable: false,
      tags: ['data-entry', 'part-time', 'wfh', 'remote'],
      imageSeeds: [1404],
    },
    {
      subCategorySlug: 'part-time-jobs',
      title: 'Weekend Sales Representative',
      description: 'Part-time weekend sales rep for consumer electronics store. Good communication skills, honest, Addis resident.',
      price: 4000, condition: 'NEW', isNegotiable: false,
      tags: ['sales', 'part-time', 'weekend', 'retail'],
      imageSeeds: [1405],
    },
    {
      subCategorySlug: 'freelance',
      title: 'Graphic Design Projects — Freelance Available',
      description: 'Experienced graphic designer available for freelance projects. Logo design, social media graphics, flyers, branding. Portfolio available.',
      price: 2500, condition: 'NEW', isNegotiable: true,
      tags: ['graphic-design', 'freelance', 'logo', 'branding'],
      imageSeeds: [1406],
    },
    {
      subCategorySlug: 'freelance',
      title: 'Amharic-English Translator — Certified',
      description: 'Certified Amharic-English translator. Legal, medical, and business documents. Fast turnaround. Rate: per page or per hour.',
      price: 500, condition: 'NEW', isNegotiable: true,
      tags: ['translation', 'amharic', 'english', 'freelance'],
      imageSeeds: [1407],
    },
    {
      subCategorySlug: 'internships',
      title: 'Software Engineering Intern — 3 Months, Paid',
      description: 'Paid software engineering internship. 3-month program. Work on real projects. Must be final year CS student. Addis Ababa.',
      price: 5000, condition: 'NEW', isNegotiable: false,
      tags: ['internship', 'software', 'programming', 'paid'],
      imageSeeds: [1408],
    },
    {
      subCategorySlug: 'full-time-jobs',
      title: 'Nurse / Medical Professional — Private Clinic',
      description: 'Private clinic in Bole hiring qualified nurses. BSc Nursing required, 2+ years experience. Good salary + benefits.',
      price: 18000, condition: 'NEW', isNegotiable: true,
      tags: ['nurse', 'medical', 'clinic', 'healthcare'],
      imageSeeds: [1409],
    },
    {
      subCategorySlug: 'freelance',
      title: 'Video Editing — Social Media Content Specialist',
      description: 'Freelance video editor specializing in YouTube, TikTok, and Instagram. Fast turnaround, affordable rates. DM for portfolio.',
      price: 1500, condition: 'NEW', isNegotiable: true,
      tags: ['video-editing', 'social-media', 'youtube', 'freelance'],
      imageSeeds: [1410],
    },
  ],

  // ── OTHER ─────────────────────────────────────────────────────
  other: [
    {
      subCategorySlug: 'other',
      title: 'Ethiopian Pottery — Handmade Decorative Set',
      description: 'Set of 3 handmade Ethiopian pottery pieces. Decorative jars with traditional patterns. Great for home décor or gifts.',
      price: 1800, condition: 'NEW', isNegotiable: false,
      tags: ['pottery', 'handmade', 'ethiopian', 'decoration'],
      imageSeeds: [1501],
    },
    {
      subCategorySlug: 'other',
      title: 'Ethiopian Cross — Silver, Handcrafted',
      description: 'Handcrafted silver Ethiopian Orthodox cross. 15cm tall. Beautiful traditional design. Great as a religious gift.',
      price: 3500, condition: 'NEW', isNegotiable: false,
      tags: ['cross', 'ethiopian', 'orthodox', 'silver'],
      imageSeeds: [1502],
    },
    {
      subCategorySlug: 'other',
      title: 'Handwoven Basket Collection — Set of 5',
      description: '5-piece handwoven Ethiopian basket set. Various sizes, traditional colorful patterns. Used for mesob dining or decoration.',
      price: 2200, condition: 'NEW', isNegotiable: false,
      tags: ['basket', 'handwoven', 'ethiopian', 'traditional'],
      imageSeeds: [1503, 1504],
    },
    {
      subCategorySlug: 'other',
      title: 'Collectible Ethiopian Coins — Set of 20 Birr Coins',
      description: 'Collection of old Ethiopian Birr coins from Emperor Haile Selassie era. 20 coins in various denominations. Good condition.',
      price: 5000, condition: 'GOOD', isNegotiable: true,
      tags: ['coins', 'collectible', 'ethiopian', 'haile-selassie'],
      imageSeeds: [1505],
    },
    {
      subCategorySlug: 'other',
      title: 'Mesob ( መሶብ) — Traditional Ethiopian Dining Table',
      description: 'Authentic Ethiopian Mesob (wicker dining table). Used for traditional injera dining. 60cm diameter, good condition.',
      price: 2800, condition: 'GOOD', isNegotiable: false,
      tags: ['mesob', 'ethiopian', 'traditional', 'dining'],
      imageSeeds: [1506],
    },
    {
      subCategorySlug: 'other',
      title: 'Pet Dog — Labrador Mix, 6 Months',
      description: 'Friendly 6-month-old Labrador mix puppy. Vaccinated and dewormed. Good with children. Looking for loving home.',
      price: 8000, condition: 'NEW', isNegotiable: true,
      tags: ['dog', 'puppy', 'labrador', 'pet'],
      imageSeeds: [1507, 1508],
    },
    {
      subCategorySlug: 'other',
      title: 'Puzzle — 1000 Pieces, Ethiopian Scenery',
      description: '1000-piece jigsaw puzzle featuring Ethiopian landscape. All pieces present, good condition. Great family activity.',
      price: 600, condition: 'GOOD', isNegotiable: false,
      tags: ['puzzle', 'family', 'game', 'ethiopian'],
      imageSeeds: [1509],
    },
    {
      subCategorySlug: 'other',
      title: 'Camping Tent — 4-Person, Waterproof',
      description: '4-person dome camping tent. Waterproof 3000mm, UV-resistant. Includes carry bag and pegs. Used twice. Great for Entoto or Bale.',
      price: 7500, condition: 'LIKE_NEW', isNegotiable: true,
      tags: ['camping', 'tent', 'outdoor', 'hiking'],
      imageSeeds: [1510, 1511],
    },
    {
      subCategorySlug: 'other',
      title: 'Musical Instrument — Krar (ክራር), Handmade',
      description: 'Traditional Ethiopian Krar (lyre). Handmade from local wood and cowhide. 5-string. Good sound. For musicians or collectors.',
      price: 4500, condition: 'GOOD', isNegotiable: true,
      tags: ['krar', 'music', 'ethiopian', 'traditional'],
      imageSeeds: [1512],
    },
    {
      subCategorySlug: 'other',
      title: 'Gift Hamper — Ethiopian Handcrafts Box',
      description: 'Premium Ethiopian gift hamper: honey, coffee, berbere, Habesha scarf, pottery cup, and basket. Perfect corporate or personal gift.',
      price: 3800, condition: 'NEW', isNegotiable: false,
      tags: ['gift', 'hamper', 'ethiopian', 'handcraft'],
      imageSeeds: [1513, 1514],
    },
  ],
}

// ── Utility: pick one item from array cyclically ───────────────
function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length]!
}

// ─────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────

export async function seedListings(
  prismaClient: PrismaClient,
  options: { reset?: boolean } = {},
): Promise<number> {
  if (!options.reset) {
    const existingCount = await prismaClient.listing.count()
    if (existingCount > 0) {
      console.log(`⏭️  Skipping listing seed (${existingCount} listings already exist).`)
      return 0
    }
  } else {
    console.log('\n🗑️  Deleting all existing listings...')
    // deleteMany cascades to ListingImage and ListingAttribute via Prisma schema
    const deleted = await prismaClient.listing.deleteMany({})
    console.log(`   ✅ Deleted ${deleted.count} listings\n`)
  }

  // ── Find or create a seller user ──────────────────────────
  console.log('👤 Finding seller account...')

  // Try to find an existing seller profile
  let sellerProfile = await prismaClient.sellerProfile.findFirst({
    include: { user: true },
  })

  if (!sellerProfile) {
    console.log('   No seller found — creating demo seller...')
    const passwordHash = await bcrypt.hash('Demo1234!', 10)

    const demoUser = await prismaClient.user.upsert({
      where: { email: 'demo.seller@ethiomarket.com' },
      update: {},
      create: {
        email: 'demo.seller@ethiomarket.com',
        passwordHash,
        firstName: 'Demo',
        lastName: 'Seller',
        status: 'ACTIVE',
        emailVerified: true,
      },
    })
    // Assign SELLER role
    await prismaClient.userRole_Assignment.upsert({
      where: { userId_role: { userId: demoUser.id, role: 'SELLER' } },
      update: {},
      create: { userId: demoUser.id, role: 'SELLER' },
    })

    sellerProfile = await prismaClient.sellerProfile.upsert({
      where: { userId: demoUser.id },
      update: {},
      create: {
        userId: demoUser.id,
        businessName: 'EthioMarket Demo Store',
        isVerified: true,
        verificationStatus: 'VERIFIED',
      },
      include: { user: true },
    })
    console.log(`   ✅ Created demo seller: ${demoUser.email}`)
  } else {
    console.log(`   ✅ Using existing seller: ${sellerProfile.user.email}`)
  }

  const sellerId = sellerProfile.userId

  // ── Load all categories and locations ─────────────────────
  console.log('\n📦 Loading categories and locations...')

  const allCategories = await prismaClient.category.findMany({
    where: { isActive: true },
    select: { id: true, slug: true, parentId: true, name: true },
  })

  const slugToId = new Map(allCategories.map((c) => [c.slug, c.id]))

  const allLocations = await prismaClient.location.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  })

  if (allLocations.length === 0) {
    throw new Error('No locations found — run the main seed first: pnpm --filter api prisma:seed')
  }

  const publishedAt = new Date()
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 60)

  // ── Insert listings per category ──────────────────────────
  let totalCreated = 0

  for (const [rootSlug, listings] of Object.entries(listingsByCategorySlug)) {
    const rootCatId = slugToId.get(rootSlug)
    if (!rootCatId) {
      console.warn(`  ⚠ Root category not found: ${rootSlug} — skipping`)
      continue
    }

    console.log(`\n📂 ${rootSlug} (${listings.length} listings)`)

    for (let i = 0; i < listings.length; i++) {
      const data = listings[i]!

      // Use the specified sub-category, fall back to root
      const catId = slugToId.get(data.subCategorySlug) ?? rootCatId

      // Pick a location round-robin
      const location = pick(allLocations, totalCreated + i)

      // Build a URL-safe slug
      const slugBase = data.title
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 60)
        .replace(/-$/, '')
      const slug = `${slugBase}-${Date.now()}-${i}`

      await prismaClient.listing.create({
        data: {
          sellerId,
          categoryId: catId,
          locationId: location.id,
          title: data.title,
          description: data.description,
          price: data.price,
          currency: 'ETB',
          isNegotiable: data.isNegotiable,
          condition: data.condition,
          status: ListingStatus.ACTIVE,
          slug,
          tags: data.tags,
          publishedAt,
          expiresAt,
          images: {
            create: data.imageSeeds.map((seed, idx) => ({
              url: img(seed),
              thumbnailUrl: img(seed),
              isPrimary: idx === 0,
              sortOrder: idx,
            })),
          },
        },
      })

      console.log(`   ✅ [${i + 1}/${listings.length}] ${data.title.slice(0, 50)}...`)
      totalCreated++
    }
  }

  console.log(`\n🎉 Done! Created ${totalCreated} listings across ${Object.keys(listingsByCategorySlug).length} categories.\n`)
  return totalCreated
}

if (require.main === module) {
  seedListings(prisma, { reset: true })
    .catch((err) => {
      console.error('❌ Seed failed:', err)
      process.exit(1)
    })
    .finally(() => prisma.$disconnect())
}
