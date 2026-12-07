// =============================================================
// Database Seed
// Seeds:
//   1. Ethiopian location hierarchy (Regions → Major Cities)
//   2. Marketplace categories (root + subcategories)
//   3. Category attributes for key categories
//
// Run with: pnpm --filter api prisma:seed
// Safe to run multiple times — uses upsert throughout.
// =============================================================

import { PrismaClient, LocationLevel, AttributeType } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { seedListings } from './seed-listings'

const prisma = new PrismaClient()

// ─────────────────────────────────────────────────────────────
// LOCATIONS
// Ethiopian administrative regions and their major cities
// ─────────────────────────────────────────────────────────────

const regions = [
  { name: 'Addis Ababa', nameAm: 'አዲስ አበባ', slug: 'addis-ababa' },
  { name: 'Oromia', nameAm: 'ኦሮሚያ', slug: 'oromia' },
  { name: 'Amhara', nameAm: 'አማራ', slug: 'amhara' },
  { name: 'Tigray', nameAm: 'ትግራይ', slug: 'tigray' },
  { name: 'SNNPR', nameAm: 'ደቡብ ብሔሮች', slug: 'snnpr' },
  { name: 'Somali', nameAm: 'ሶማሌ', slug: 'somali' },
  { name: 'Afar', nameAm: 'አፋር', slug: 'afar' },
  { name: 'Dire Dawa', nameAm: 'ድሬዳዋ', slug: 'dire-dawa' },
  { name: 'Harari', nameAm: 'ሐረሪ', slug: 'harari' },
  { name: 'Gambela', nameAm: 'ጋምቤላ', slug: 'gambela' },
  { name: 'Benishangul-Gumuz', nameAm: 'ቤኒሻንጉል ጉሙዝ', slug: 'benishangul-gumuz' },
  { name: 'Sidama', nameAm: 'ሲዳማ', slug: 'sidama' },
  { name: 'Central Ethiopia', nameAm: 'መካከለኛ ኢትዮጵያ', slug: 'central-ethiopia' },
  { name: 'Southwest Ethiopia', nameAm: 'ደቡብ ምዕራብ ኢትዮጵያ', slug: 'southwest-ethiopia' },
]

// Cities per region: [regionSlug, cityName, cityNameAm, citySlug]
const cities: Array<[string, string, string, string]> = [
  // Addis Ababa sub-cities
  ['addis-ababa', 'Bole', 'ቦሌ', 'bole'],
  ['addis-ababa', 'Kirkos', 'ቂርቆስ', 'kirkos'],
  ['addis-ababa', 'Yeka', 'የካ', 'yeka'],
  ['addis-ababa', 'Nifas Silk-Lafto', 'ንፋስ ስልክ ላፍቶ', 'nifas-silk-lafto'],
  ['addis-ababa', 'Akaky Kaliti', 'አቃቂ ቃሊቲ', 'akaky-kaliti'],
  ['addis-ababa', 'Kolfe Keranio', 'ቆልፌ ቀራኒዮ', 'kolfe-keranio'],
  ['addis-ababa', 'Gulele', 'ጉለሌ', 'gulele'],
  ['addis-ababa', 'Lideta', 'ልደታ', 'lideta'],
  ['addis-ababa', 'Addis Ketema', 'አዲስ ከተማ', 'addis-ketema'],
  ['addis-ababa', 'Arada', 'አራዳ', 'arada'],
  // Oromia cities
  ['oromia', 'Adama (Nazret)', 'አዳማ', 'adama'],
  ['oromia', 'Jimma', 'ጅማ', 'jimma'],
  ['oromia', 'Bishoftu (Debre Zeit)', 'ቢሾፍቱ', 'bishoftu'],
  ['oromia', 'Shashamane', 'ሻሸመኔ', 'shashamane'],
  ['oromia', 'Nekemte', 'ነቀምት', 'nekemte'],
  ['oromia', 'Ambo', 'አምቦ', 'ambo'],
  ['oromia', 'Assela', 'አሰላ', 'assela'],
  // Amhara cities
  ['amhara', 'Bahir Dar', 'ባህር ዳር', 'bahir-dar'],
  ['amhara', 'Gondar', 'ጎንደር', 'gondar'],
  ['amhara', 'Dessie', 'ደሴ', 'dessie'],
  ['amhara', 'Debre Markos', 'ደብረ ማርቆስ', 'debre-markos'],
  ['amhara', 'Debre Birhan', 'ደብረ ብርሃን', 'debre-birhan'],
  ['amhara', 'Lalibela', 'ላሊበላ', 'lalibela'],
  // Tigray cities
  ['tigray', 'Mekelle', 'መቀሌ', 'mekelle'],
  ['tigray', 'Axum', 'አክሱም', 'axum'],
  ['tigray', 'Adigrat', 'አዲግራት', 'adigrat'],
  // SNNPR cities
  ['snnpr', 'Hawassa', 'ሀዋሳ', 'hawassa'],
  ['snnpr', 'Arba Minch', 'አርባ ምንጭ', 'arba-minch'],
  ['snnpr', 'Wolaita Sodo', 'ወላይታ ሶዶ', 'wolaita-sodo'],
  // Other regions
  ['somali', 'Jigjiga', 'ጅጅጋ', 'jigjiga'],
  ['afar', 'Semera', 'ሰመራ', 'semera'],
  ['dire-dawa', 'Dire Dawa City', 'ድሬ ዳዋ ከተማ', 'dire-dawa-city'],
  ['harari', 'Harar', 'ሐረር', 'harar'],
  ['gambela', 'Gambela Town', 'ጋምቤላ ከተማ', 'gambela-town'],
  ['benishangul-gumuz', 'Assosa', 'አሶሳ', 'assosa'],
  ['sidama', 'Hawassa (Sidama)', 'ሀዋሳ (ሲዳማ)', 'hawassa-sidama'],
]

// ─────────────────────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────────────────────

type CategorySeed = {
  name: string
  nameAm: string
  slug: string
  description?: string
  iconUrl?: string
  sortOrder: number
  children?: CategorySeed[]
}

const categories: CategorySeed[] = [
  {
    name: 'Electronics',
    nameAm: 'ኤሌክትሮኒክስ',
    slug: 'electronics',
    sortOrder: 1,
    children: [
      { name: 'Phones & Tablets', nameAm: 'ስልኮች እና ታብሌቶች', slug: 'phones-tablets', sortOrder: 1 },
      { name: 'Computers & Laptops', nameAm: 'ኮምፒውተሮች', slug: 'computers-laptops', sortOrder: 2 },
      { name: 'TVs & Audio', nameAm: 'ቴሌቪዥን እና ኦዲዮ', slug: 'tvs-audio', sortOrder: 3 },
      { name: 'Cameras', nameAm: 'ካሜራዎች', slug: 'cameras', sortOrder: 4 },
      { name: 'Gaming', nameAm: 'ጌሚንግ', slug: 'gaming', sortOrder: 5 },
      { name: 'Other Electronics', nameAm: 'ሌሎች ኤሌክትሮኒክስ', slug: 'other-electronics', sortOrder: 6 },
    ],
  },
  {
    name: 'Vehicles',
    nameAm: 'ተሽከርካሪዎች',
    slug: 'vehicles',
    sortOrder: 2,
    children: [
      { name: 'Cars', nameAm: 'መኪናዎች', slug: 'cars', sortOrder: 1 },
      { name: 'Motorcycles', nameAm: 'ሞተርሳይክሎች', slug: 'motorcycles', sortOrder: 2 },
      { name: 'Commercial Vehicles', nameAm: 'የንግድ ተሽከርካሪዎች', slug: 'commercial-vehicles', sortOrder: 3 },
      { name: 'Spare Parts', nameAm: 'መለዋወጫ ዕቃዎች', slug: 'spare-parts', sortOrder: 4 },
    ],
  },
  {
    name: 'Property',
    nameAm: 'ቤት እና ንብረት',
    slug: 'property',
    sortOrder: 3,
    children: [
      { name: 'Houses for Sale', nameAm: 'ቤቶች ለሽያጭ', slug: 'houses-for-sale', sortOrder: 1 },
      { name: 'Houses for Rent', nameAm: 'ቤቶች ለኪራይ', slug: 'houses-for-rent', sortOrder: 2 },
      { name: 'Apartments for Rent', nameAm: 'አፓርታማ ለኪራይ', slug: 'apartments-for-rent', sortOrder: 3 },
      { name: 'Land', nameAm: 'መሬት', slug: 'land', sortOrder: 4 },
      { name: 'Commercial Property', nameAm: 'የንግድ ቦታ', slug: 'commercial-property', sortOrder: 5 },
    ],
  },
  {
    name: 'Fashion',
    nameAm: 'ፋሽን',
    slug: 'fashion',
    sortOrder: 4,
    children: [
      { name: "Men's Clothing", nameAm: 'የወንዶች ልብስ', slug: 'mens-clothing', sortOrder: 1 },
      { name: "Women's Clothing", nameAm: 'የሴቶች ልብስ', slug: 'womens-clothing', sortOrder: 2 },
      { name: "Children's Clothing", nameAm: 'የልጆች ልብስ', slug: 'childrens-clothing', sortOrder: 3 },
      { name: 'Shoes', nameAm: 'ጫማዎች', slug: 'shoes', sortOrder: 4 },
      { name: 'Bags & Accessories', nameAm: 'ቦርሳዎች', slug: 'bags-accessories', sortOrder: 5 },
      { name: 'Traditional Clothing', nameAm: 'ባህላዊ ልብስ', slug: 'traditional-clothing', sortOrder: 6 },
    ],
  },
  {
    name: 'Home & Furniture',
    nameAm: 'ቤት እቃዎች',
    slug: 'home-furniture',
    sortOrder: 5,
    children: [
      { name: 'Furniture', nameAm: 'ፈርኒቸር', slug: 'furniture', sortOrder: 1 },
      { name: 'Home Appliances', nameAm: 'የቤት ኤሌክትሪክ ዕቃዎች', slug: 'home-appliances', sortOrder: 2 },
      { name: 'Kitchen & Dining', nameAm: 'ኩሽና', slug: 'kitchen-dining', sortOrder: 3 },
      { name: 'Bedding', nameAm: 'የመኝታ ቤት', slug: 'bedding', sortOrder: 4 },
      { name: 'Garden & Outdoor', nameAm: 'ሜዳ', slug: 'garden-outdoor', sortOrder: 5 },
    ],
  },
  {
    name: 'Jobs',
    nameAm: 'ስራ',
    slug: 'jobs',
    sortOrder: 6,
    children: [
      { name: 'Full-Time Jobs', nameAm: 'ሙሉ ጊዜ ስራ', slug: 'full-time-jobs', sortOrder: 1 },
      { name: 'Part-Time Jobs', nameAm: 'ትርፍ ጊዜ ስራ', slug: 'part-time-jobs', sortOrder: 2 },
      { name: 'Freelance', nameAm: 'ፍሪላንስ', slug: 'freelance', sortOrder: 3 },
      { name: 'Internships', nameAm: 'ልምምድ', slug: 'internships', sortOrder: 4 },
    ],
  },
  {
    name: 'Services',
    nameAm: 'አገልግሎቶች',
    slug: 'services',
    sortOrder: 7,
    children: [
      { name: 'Construction & Repair', nameAm: 'ግንባታ እና ጥገና', slug: 'construction-repair', sortOrder: 1 },
      { name: 'IT & Tech Services', nameAm: 'IT አገልግሎት', slug: 'it-tech-services', sortOrder: 2 },
      { name: 'Education & Tutoring', nameAm: 'ትምህርት', slug: 'education-tutoring', sortOrder: 3 },
      { name: 'Health & Beauty', nameAm: 'ጤና እና ውበት', slug: 'health-beauty-services', sortOrder: 4 },
      { name: 'Moving & Logistics', nameAm: 'ማጓጓዣ', slug: 'moving-logistics', sortOrder: 5 },
      { name: 'Photography & Video', nameAm: 'ፎቶ እና ቪዲዮ', slug: 'photography-video', sortOrder: 6 },
      { name: 'Events & Catering', nameAm: 'ዝግጅት', slug: 'events-catering', sortOrder: 7 },
    ],
  },
  {
    name: 'Agriculture',
    nameAm: 'ግብርና',
    slug: 'agriculture',
    sortOrder: 8,
    children: [
      { name: 'Livestock', nameAm: 'እንስሳት', slug: 'livestock', sortOrder: 1 },
      { name: 'Crops & Seeds', nameAm: 'ሰብሎች', slug: 'crops-seeds', sortOrder: 2 },
      { name: 'Farm Equipment', nameAm: 'የእርሻ መሳሪያ', slug: 'farm-equipment', sortOrder: 3 },
      { name: 'Poultry', nameAm: 'ዶሮ ማርባት', slug: 'poultry', sortOrder: 4 },
    ],
  },
  {
    name: 'Baby & Kids',
    nameAm: 'ህጻናት',
    slug: 'baby-kids',
    sortOrder: 9,
    children: [
      { name: "Baby Clothes", nameAm: 'የህጻን ልብስ', slug: 'baby-clothes', sortOrder: 1 },
      { name: 'Toys', nameAm: 'መጫወቻዎች', slug: 'toys', sortOrder: 2 },
      { name: 'Strollers & Gear', nameAm: 'የህጻን ሰረገላ', slug: 'strollers-gear', sortOrder: 3 },
    ],
  },
  {
    name: 'Sports & Fitness',
    nameAm: 'ስፖርት',
    slug: 'sports-fitness',
    sortOrder: 10,
    children: [
      { name: 'Sports Equipment', nameAm: 'የስፖርት ዕቃዎች', slug: 'sports-equipment', sortOrder: 1 },
      { name: 'Bicycles', nameAm: 'ብስክሌቶች', slug: 'bicycles', sortOrder: 2 },
      { name: 'Gym & Fitness', nameAm: 'ጂም', slug: 'gym-fitness', sortOrder: 3 },
    ],
  },
  {
    name: 'Books & Education',
    nameAm: 'መጻሕፍት',
    slug: 'books-education',
    sortOrder: 11,
    children: [
      { name: 'Books', nameAm: 'መጻሕፍት', slug: 'books', sortOrder: 1 },
      { name: 'School Supplies', nameAm: 'የትምህርት ዕቃዎች', slug: 'school-supplies', sortOrder: 2 },
    ],
  },
  {
    name: 'Beauty & Personal Care',
    nameAm: 'ውበት',
    slug: 'beauty-personal-care',
    sortOrder: 12,
    children: [
      { name: 'Skincare', nameAm: 'ቆዳ ይዝ', slug: 'skincare', sortOrder: 1 },
      { name: 'Hair Care', nameAm: 'የፀጉር ይዝ', slug: 'hair-care', sortOrder: 2 },
      { name: 'Makeup', nameAm: 'ሜካፕ', slug: 'makeup', sortOrder: 3 },
      { name: 'Perfumes', nameAm: 'ሽቶ', slug: 'perfumes', sortOrder: 4 },
    ],
  },
  {
    name: 'Industrial & Business',
    nameAm: 'ኢንዱስትሪ',
    slug: 'industrial-business',
    sortOrder: 13,
    children: [
      { name: 'Office Equipment', nameAm: 'የቢሮ ዕቃዎች', slug: 'office-equipment', sortOrder: 1 },
      { name: 'Industrial Machinery', nameAm: 'የኢንዱስትሪ ማሽን', slug: 'industrial-machinery', sortOrder: 2 },
      { name: 'Raw Materials', nameAm: 'ጥሬ ዕቃ', slug: 'raw-materials', sortOrder: 3 },
    ],
  },
  {
    name: 'Food & Beverages',
    nameAm: 'ምግብ እና መጠጥ',
    slug: 'food-beverages',
    sortOrder: 14,
    children: [
      { name: 'Fresh Produce', nameAm: 'ትኩስ ምርቶች', slug: 'fresh-produce', sortOrder: 1 },
      { name: 'Packaged Food', nameAm: 'ታሸገ ምግብ', slug: 'packaged-food', sortOrder: 2 },
      { name: 'Beverages', nameAm: 'መጠጦች', slug: 'beverages', sortOrder: 3 },
    ],
  },
  {
    name: 'Other',
    nameAm: 'ሌሎች',
    slug: 'other',
    sortOrder: 99,
  },
]

// ─────────────────────────────────────────────────────────────
// CATEGORY ATTRIBUTES
// Key attributes per category slug
// ─────────────────────────────────────────────────────────────

type AttributeSeed = {
  name: string
  nameAm?: string
  key: string
  type: AttributeType
  options?: string[]
  unit?: string
  isRequired?: boolean
  isFilterable?: boolean
  sortOrder: number
}

const categoryAttributes: Record<string, AttributeSeed[]> = {
  'phones-tablets': [
    { name: 'Brand', nameAm: 'ብራንድ', key: 'brand', type: AttributeType.SELECT, options: ['Apple', 'Samsung', 'Huawei', 'Tecno', 'Infinix', 'Xiaomi', 'Oppo', 'Nokia', 'Other'], isRequired: true, isFilterable: true, sortOrder: 1 },
    { name: 'Model', nameAm: 'ሞዴል', key: 'model', type: AttributeType.TEXT, isRequired: true, isFilterable: false, sortOrder: 2 },
    { name: 'Storage (GB)', nameAm: 'ማህደረ ትውስታ', key: 'storage_gb', type: AttributeType.SELECT, options: ['16', '32', '64', '128', '256', '512', '1024'], unit: 'GB', isFilterable: true, sortOrder: 3 },
    { name: 'RAM (GB)', nameAm: 'ራም', key: 'ram_gb', type: AttributeType.SELECT, options: ['2', '3', '4', '6', '8', '12', '16'], unit: 'GB', isFilterable: true, sortOrder: 4 },
    { name: 'Color', nameAm: 'ቀለም', key: 'color', type: AttributeType.TEXT, sortOrder: 5 },
    { name: 'Battery Health (%)', nameAm: 'የባትሪ ጤና', key: 'battery_health_pct', type: AttributeType.NUMBER, unit: '%', sortOrder: 6 },
    { name: 'Screen Size (inches)', nameAm: 'የስክሪን መጠን', key: 'screen_size_in', type: AttributeType.NUMBER, unit: 'inches', sortOrder: 7 },
    { name: 'Accessories Included', nameAm: 'መለዋወጫ', key: 'accessories_included', type: AttributeType.TEXT, sortOrder: 8 },
  ],

  'computers-laptops': [
    { name: 'Brand', nameAm: 'ብራንድ', key: 'brand', type: AttributeType.SELECT, options: ['Apple', 'Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'Microsoft', 'Other'], isRequired: true, isFilterable: true, sortOrder: 1 },
    { name: 'Model', nameAm: 'ሞዴል', key: 'model', type: AttributeType.TEXT, isRequired: true, sortOrder: 2 },
    { name: 'Processor', nameAm: 'ፕሮሰሰር', key: 'processor', type: AttributeType.TEXT, sortOrder: 3 },
    { name: 'RAM (GB)', nameAm: 'ራም', key: 'ram_gb', type: AttributeType.SELECT, options: ['4', '8', '16', '32', '64'], unit: 'GB', isFilterable: true, sortOrder: 4 },
    { name: 'Storage (GB)', nameAm: 'ማህደረ ትውስታ', key: 'storage_gb', type: AttributeType.SELECT, options: ['128', '256', '512', '1024', '2048'], unit: 'GB', isFilterable: true, sortOrder: 5 },
    { name: 'Storage Type', nameAm: 'የማህደረ ትውስታ አይነት', key: 'storage_type', type: AttributeType.SELECT, options: ['SSD', 'HDD', 'eMMC', 'SSD + HDD'], sortOrder: 6 },
    { name: 'Screen Size (inches)', nameAm: 'የስክሪን መጠን', key: 'screen_size_in', type: AttributeType.NUMBER, unit: 'inches', isFilterable: true, sortOrder: 7 },
    { name: 'Operating System', nameAm: 'ኦፐሬቲንግ ሲስተም', key: 'os', type: AttributeType.SELECT, options: ['Windows 11', 'Windows 10', 'macOS', 'Ubuntu', 'No OS', 'Other'], sortOrder: 8 },
    { name: 'GPU', nameAm: 'ጂፒዩ', key: 'gpu', type: AttributeType.TEXT, sortOrder: 9 },
  ],

  'cars': [
    { name: 'Make', nameAm: 'ሜካ', key: 'make', type: AttributeType.SELECT, options: ['Toyota', 'Hyundai', 'Kia', 'Nissan', 'Ford', 'BMW', 'Mercedes', 'Honda', 'Suzuki', 'Mitsubishi', 'Land Rover', 'Other'], isRequired: true, isFilterable: true, sortOrder: 1 },
    { name: 'Model', nameAm: 'ሞዴል', key: 'model', type: AttributeType.TEXT, isRequired: true, sortOrder: 2 },
    { name: 'Year', nameAm: 'ዓ.ም', key: 'year', type: AttributeType.NUMBER, isRequired: true, isFilterable: true, sortOrder: 3 },
    { name: 'Mileage (km)', nameAm: 'ኪሎ ሜትር', key: 'mileage_km', type: AttributeType.NUMBER, unit: 'km', isFilterable: true, sortOrder: 4 },
    { name: 'Fuel Type', nameAm: 'የነዳጅ አይነት', key: 'fuel_type', type: AttributeType.SELECT, options: ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'LPG'], isFilterable: true, sortOrder: 5 },
    { name: 'Transmission', nameAm: 'ትራንስሚሽን', key: 'transmission', type: AttributeType.SELECT, options: ['Automatic', 'Manual', 'CVT', 'Semi-Automatic'], isFilterable: true, sortOrder: 6 },
    { name: 'Engine (cc)', nameAm: 'ሞተር', key: 'engine_cc', type: AttributeType.NUMBER, unit: 'cc', sortOrder: 7 },
    { name: 'Body Type', nameAm: 'የመኪና አይነት', key: 'body_type', type: AttributeType.SELECT, options: ['Sedan', 'SUV', 'Pickup', 'Hatchback', 'Van', 'Coupe', 'Minibus', 'Truck'], isFilterable: true, sortOrder: 8 },
    { name: 'Color', nameAm: 'ቀለም', key: 'color', type: AttributeType.TEXT, sortOrder: 9 },
    { name: 'Drive', nameAm: 'ድራይቭ', key: 'drive', type: AttributeType.SELECT, options: ['2WD', '4WD', 'AWD'], sortOrder: 10 },
  ],

  'houses-for-sale': [
    { name: 'Property Type', nameAm: 'የቤት አይነት', key: 'property_type', type: AttributeType.SELECT, options: ['Villa', 'G+1', 'G+2', 'Condominium', 'Studio', 'Other'], isRequired: true, isFilterable: true, sortOrder: 1 },
    { name: 'Bedrooms', nameAm: 'መኝታ ቤቶች', key: 'bedrooms', type: AttributeType.NUMBER, isFilterable: true, sortOrder: 2 },
    { name: 'Bathrooms', nameAm: 'መታጠቢያ ቤቶች', key: 'bathrooms', type: AttributeType.NUMBER, isFilterable: true, sortOrder: 3 },
    { name: 'Area (m²)', nameAm: 'ስፋት', key: 'area_sqm', type: AttributeType.NUMBER, unit: 'm²', isFilterable: true, sortOrder: 4 },
    { name: 'Land Area (m²)', nameAm: 'የመሬት ስፋት', key: 'land_area_sqm', type: AttributeType.NUMBER, unit: 'm²', sortOrder: 5 },
    { name: 'Floor', nameAm: 'ወለል', key: 'floor', type: AttributeType.NUMBER, sortOrder: 6 },
    { name: 'Furnished', nameAm: 'ፈርኒቸር', key: 'furnished', type: AttributeType.SELECT, options: ['Furnished', 'Semi-Furnished', 'Unfurnished'], isFilterable: true, sortOrder: 7 },
    { name: 'Parking', nameAm: 'ፓርኪንግ', key: 'parking', type: AttributeType.BOOLEAN, isFilterable: true, sortOrder: 8 },
    { name: 'Title Deed', nameAm: 'ካርታ', key: 'title_deed', type: AttributeType.BOOLEAN, sortOrder: 9 },
  ],

  'houses-for-rent': [
    { name: 'Property Type', nameAm: 'የቤት አይነት', key: 'property_type', type: AttributeType.SELECT, options: ['Villa', 'G+1', 'G+2', 'Condominium', 'Studio', 'Room', 'Other'], isRequired: true, isFilterable: true, sortOrder: 1 },
    { name: 'Bedrooms', nameAm: 'መኝታ ቤቶች', key: 'bedrooms', type: AttributeType.NUMBER, isFilterable: true, sortOrder: 2 },
    { name: 'Bathrooms', nameAm: 'መታጠቢያ ቤቶች', key: 'bathrooms', type: AttributeType.NUMBER, sortOrder: 3 },
    { name: 'Area (m²)', nameAm: 'ስፋት', key: 'area_sqm', type: AttributeType.NUMBER, unit: 'm²', sortOrder: 4 },
    { name: 'Furnished', nameAm: 'ፈርኒቸር', key: 'furnished', type: AttributeType.SELECT, options: ['Furnished', 'Semi-Furnished', 'Unfurnished'], isFilterable: true, sortOrder: 5 },
    { name: 'Parking', nameAm: 'ፓርኪንግ', key: 'parking', type: AttributeType.BOOLEAN, sortOrder: 6 },
    { name: 'Utilities Included', nameAm: 'ዩቲሊቲ', key: 'utilities_included', type: AttributeType.BOOLEAN, sortOrder: 7 },
  ],
}

// ─────────────────────────────────────────────────────────────
// SEED FUNCTIONS
// ─────────────────────────────────────────────────────────────

async function seedLocations() {
  console.log('Seeding locations...')

  const regionMap = new Map<string, string>() // slug → id

  for (const region of regions) {
    const loc = await prisma.location.upsert({
      where: { slug: region.slug },
      update: { name: region.name, nameAm: region.nameAm },
      create: {
        name: region.name,
        nameAm: region.nameAm,
        level: LocationLevel.REGION,
        slug: region.slug,
        isActive: true,
        sortOrder: 0,
      },
    })
    regionMap.set(region.slug, loc.id)
  }

  for (const [regionSlug, cityName, cityNameAm, citySlug] of cities) {
    const parentId = regionMap.get(regionSlug)
    if (!parentId) continue

    await prisma.location.upsert({
      where: { slug: citySlug },
      update: { name: cityName, nameAm: cityNameAm },
      create: {
        name: cityName,
        nameAm: cityNameAm,
        level: LocationLevel.CITY,
        slug: citySlug,
        parentId,
        isActive: true,
        sortOrder: 0,
      },
    })
  }

  console.log(`✅ Locations seeded: ${regions.length} regions, ${cities.length} cities`)
}

async function seedCategories(
  items: CategorySeed[],
  parentId: string | null = null,
): Promise<Map<string, string>> {
  const slugToId = new Map<string, string>()

  for (const item of items) {
    const cat = await prisma.category.upsert({
      where: { slug: item.slug },
      update: { name: item.name, nameAm: item.nameAm, sortOrder: item.sortOrder },
      create: {
        name: item.name,
        nameAm: item.nameAm,
        slug: item.slug,
        description: item.description,
        parentId,
        sortOrder: item.sortOrder,
        isActive: true,
      },
    })
    slugToId.set(item.slug, cat.id)

    if (item.children) {
      const childMap = await seedCategories(item.children, cat.id)
      for (const [slug, id] of childMap) {
        slugToId.set(slug, id)
      }
    }
  }

  return slugToId
}

async function seedCategoryAttributes(slugToId: Map<string, string>) {
  for (const [categorySlug, attrs] of Object.entries(categoryAttributes)) {
    const categoryId = slugToId.get(categorySlug)
    if (!categoryId) {
      console.warn(`  ⚠ Category slug not found: ${categorySlug}`)
      continue
    }

    for (const attr of attrs) {
      await prisma.categoryAttribute.upsert({
        where: { categoryId_key: { categoryId, key: attr.key } },
        update: {
          name: attr.name,
          nameAm: attr.nameAm,
          type: attr.type,
          options: attr.options ? JSON.stringify(attr.options) : undefined,
          unit: attr.unit,
          isRequired: attr.isRequired ?? false,
          isFilterable: attr.isFilterable ?? true,
          sortOrder: attr.sortOrder,
        },
        create: {
          categoryId,
          name: attr.name,
          nameAm: attr.nameAm,
          key: attr.key,
          type: attr.type,
          options: attr.options ? JSON.stringify(attr.options) : undefined,
          unit: attr.unit,
          isRequired: attr.isRequired ?? false,
          isFilterable: attr.isFilterable ?? true,
          sortOrder: attr.sortOrder,
          isActive: true,
        },
      })
    }
  }

  const totalAttrs = Object.values(categoryAttributes).reduce(
    (sum, attrs) => sum + attrs.length,
    0,
  )
  console.log(`✅ Category attributes seeded: ${totalAttrs} attributes across ${Object.keys(categoryAttributes).length} categories`)
}

// ─────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────

async function seedDefaultAdmin() {
  const existingAdmin = await prisma.userRole_Assignment.findFirst({
    where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
    select: { userId: true },
  })
  if (existingAdmin) return

  const email = (process.env.ADMIN_EMAIL ?? 'admin@ethiomarket.com').toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? 'Password123!'
  const passwordHash = await bcrypt.hash(password, 12)

  const adminUser = await prisma.user.upsert({
    where: { email },
    update: { status: 'ACTIVE', emailVerified: true },
    create: {
      email,
      passwordHash,
      firstName: 'Platform',
      lastName: 'Admin',
      status: 'ACTIVE',
      emailVerified: true,
    },
  })

  for (const role of ['BUYER', 'ADMIN', 'SUPER_ADMIN'] as const) {
    await prisma.userRole_Assignment.upsert({
      where: { userId_role: { userId: adminUser.id, role } },
      update: {},
      create: { userId: adminUser.id, role },
    })
  }
  console.log(`✅ Default admin seeded: ${email}`)
}

async function main() {
  console.log('\n🌱 Starting database seed...\n')

  await seedLocations()

  console.log('Seeding categories...')
  const slugToId = await seedCategories(categories)
  const totalCats = slugToId.size
  console.log(`✅ Categories seeded: ${totalCats} total (root + subcategories)`)

  await seedCategoryAttributes(slugToId)

  await seedListings(prisma, { reset: false })

  await seedDefaultAdmin()

  console.log('\n✅ Seed complete.\n')
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
