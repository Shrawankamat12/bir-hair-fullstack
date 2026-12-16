const mongoose = require('mongoose');
const { HERO_SLIDE_TYPES, MEDIA_TYPES } = require('../constants/heroSlider');

const linkSchema = new mongoose.Schema({ label: String, url: String }, { _id: false });


const heroMediaSchema = new mongoose.Schema({
  mediaType: { type: String, enum: MEDIA_TYPES, required: true },
  url: { type: String, default: '', trim: true },
  thumbnail: { type: String, default: '', trim: true },
  alt: { type: String, default: '', trim: true },
  title: { type: String, default: '', trim: true },
  order: { type: Number, default: 0 },
  enabled: { type: Boolean, default: true },
}, { _id: false });

const heroSlideSchema = new mongoose.Schema({
  slideType: { type: String, enum: HERO_SLIDE_TYPES, required: true },
  title: { type: String, default: '', trim: true },
  description: { type: String, default: '', trim: true },
  ctaLabel: { type: String, default: '', trim: true },
  ctaUrl: { type: String, default: '', trim: true },
  media: { type: [heroMediaSchema], default: [] },
  order: { type: Number, default: 0 },
  enabled: { type: Boolean, default: true },
}, { _id: false });

const businessTextSchema = new mongoose.Schema({
  title: { type: String, default: '', trim: true },
  description: { type: String, default: '', trim: true },
}, { _id: false });

const siteContentSchema = new mongoose.Schema({
  // ---------------- HOME PAGE ----------------
  hero: {
    eyebrow: { type: String, default: 'Manufacturer · Exporter · Supplier — Est. 2014' },
    title: { type: String, default: 'Pure Indian Remy Hair.' },
    highlightText: { type: String, default: 'Crafted for Royalty.' },
    subtitle: { type: String, default: 'Factory-direct 100% human hair, ethically sourced from India — trusted by exporters in 50+ countries since 2014.' },
    image: { type: String },
    primaryCtaText: { type: String, default: 'Shop Now' },
    primaryCtaLink: { type: String, default: '/shop' },
    secondaryCtaText: { type: String, default: 'Explore Collection' },
    secondaryCtaLink: { type: String, default: '/about' },
    badges: { type: [String], default: ['100% Human Hair', 'Factory Direct', 'Worldwide Shipping', 'Manufacturer & Exporter'] },
    stats: {
      type: [{ value: String, label: String, _id: false }],
      default: [{ value: '2014', label: 'Established' }, { value: '200+', label: 'Artisans' }, { value: '50+', label: 'Export Countries' }],
    },
    ratingValue: { type: Number, default: 4.9 },
    ratingLabel: { type: String, default: '4.9 from 3,200+ buyers' },
  },

  // Homepage hero carousel config. Written ONLY through /admin/hero-slider
  // (see services/heroSlider.service.js) — never through the generic site-content update.
  heroSlider: {
    enabled: { type: Boolean, default: true },
    autoplay: { type: Boolean, default: true },
    autoplayInterval: { type: Number, default: 6000 },
    slides: { type: [heroSlideSchema], default: [] },
    version: { type: Number, default: 0 },
  },

  whyChooseUs: {
    eyebrow: { type: String, default: 'Why B.I.R Hair India Factory' },
    title: { type: String, default: 'Factory-direct, without the compromises' },
    items: {
      type: [{ title: String, description: String, _id: false }],
      default: [
        { title: 'No Middlemen', description: 'Every bundle ships straight from our Delhi factory floor to your door, at factory pricing.' },
        { title: '200+ Skilled Artisans', description: 'Hand-sorting and wefting done by a dedicated in-house team, not outsourced labour.' },
        { title: 'Cuticle-Aligned Hair', description: 'Root-to-tip alignment on every bundle, preserving natural shine and reducing tangling.' },
        { title: 'Export Since 2014', description: 'A decade of documented, compliant exports to distributors across 50+ countries.' },
      ],
    },
  },

  processSteps: {
    type: [{ step: String, desc: String, _id: false }],
    default: [
      { step: 'Sourcing', desc: 'Hair is collected from temple donations and trusted regional collectors across India, cuticle intact and root-aligned.' },
      { step: 'Sorting', desc: 'Every bundle is hand-sorted by our artisans for texture, length and root direction before it enters production.' },
      { step: 'Double Drawn', desc: 'Shorter strands are removed by hand so each bundle keeps a uniform thickness from root to tip.' },
      { step: 'Wefting', desc: 'Bundles are machine or hand-wefted at our Kirti Nagar facility with reinforced double stitching.' },
      { step: 'Quality Control', desc: 'A dedicated QC team checks shedding, tangle resistance and colour match against factory samples.' },
      { step: 'Packing', desc: 'Each order is packed with batch documentation and shipped from Delhi within 24 hours.' },
    ],
  },

  factoryGallery: {
    eyebrow: { type: String, default: 'Kirti Nagar, Delhi' },
    title: { type: String, default: 'Inside Our Factory' },
    images: { type: [{ label: String, image: String, _id: false }], default: [] },
  },

  certifications: {
    type: [String],
    default: ['ISO 9001:2015 Certified Facility', '100% Cuticle-Aligned Human Hair', 'Ethically Sourced & Traceable', 'Export Compliance Verified'],
  },

  exportCountries: {
    type: [String],
    default: ['USA', 'UK', 'Nigeria', 'UAE', 'South Africa', 'Brazil', 'France', 'Kenya', 'Canada', 'Ghana', 'Jamaica', 'Germany'],
  },

  beforeAfter: {
    type: [{
      title: String,
      tag: String,
      beforeImage: String,
      afterImage: String,
      beforeVideo: String,
      afterVideo: String,
      _id: false,
    }],
    default: [],
  },

  instagram: {
    handle: { type: String, default: '@birhairindiafactory' },
    images: { type: [String], default: [] },
  },

  videoReviews: { type: [String], default: [] },
  videoReviewLinks: {
    instagram: { type: String, default: '' },
    facebook: { type: String, default: '' },
    tiktok: { type: String, default: '' },
    pinterest: { type: String, default: '' },
  },
  reels: {
    type: [{
      title: { type: String, default: '', trim: true },
      caption: { type: String, default: '', trim: true },
      videoUrl: { type: String, default: '', trim: true },
      thumbnailUrl: { type: String, default: '', trim: true },
      shareUrl: { type: String, default: '', trim: true },
      enabled: { type: Boolean, default: true },
      _id: false,
    }],
    default: [],
  },

  aboutPage: {
    title: { type: String, default: '' },
    introduction: { type: String, default: '' },
    paragraphs: { type: [String], default: [] },
    images: { type: [String], default: [] },
  },

  wholesalePage: {
    heading: { type: String, default: 'Start Your Own Business' },
    description: { type: String, default: 'Begin with just 20 to 30 bundles. We support women entrepreneurs in building their own brands.' },
    shippingHeading: { type: String, default: 'Worldwide Shipping & Support' },
    shippingDescription: { type: String, default: 'Dedicated assistance with product selection, orders and international shipping.' },
    moqItems: {
      type: [{
        product: { type: String, trim: true },
        moq: { type: String, trim: true },
        leadTime: { type: String, trim: true },
        _id: false,
      }],
      default: [
        { product: 'Raw Bundles', moq: '20 Bundles', leadTime: '2 Days' },
        { product: 'Frontal & Closure', moq: '5–6 Pieces', leadTime: '7 Days' },
        { product: 'Wigs', moq: '5 Pieces', leadTime: '7–10 Days' },
      ],
    },
  },

  dropshippingPage: {
    heading: { type: String, default: 'Global Dropshipping' },
    introduction: {
      type: String,
      default: 'B.I.R Hair Factory India offers a dropshipping solution for hair businesses that want to sell under their own brand while the factory handles hair supply, preparation and order fulfilment.',
    },
    fulfilmentProcess: {
      type: [businessTextSchema],
      default: [
        { title: 'You receive an order.', description: "You collect your customer's order and shipping details." },
        { title: 'You send us the details.', description: 'You share the product and branding instructions with us.' },
        { title: 'We prepare the order.', description: 'We use B.I.R Hair and your agreed branding materials.' },
        { title: 'We ship the order.', description: 'We dispatch the finished order directly to your customer.' },
      ],
    },
    worldwideShipping: {
      type: String,
      default: 'Courier charges are separate and depend on the destination, parcel weight and shipping service selected.',
    },
    productPreparation: {
      type: String,
      default: 'B.I.R Hair Factory India supplies the hair and prepares each order using the agreed branding materials. Clients do not need to send hair stock.',
    },
    businessBenefits: { type: [businessTextSchema], default: [] },
    serviceFeeUsd: { type: Number, min: 0, default: 5 },
    feeExplanation: { type: String, default: 'The dropshipping service fee is not the shipping charge. Shipping and customs charges are separate. Shipping charges depend on destination, parcel and selected service.' },
    shippingAfterOrders: { type: Number, min: 0, default: 10 },
    shippingRateUsd: { type: Number, min: 0, default: 40 },
    shippingWeightKg: { type: Number, min: 0.01, default: 0.5 },
    importantNotes: {
      type: [String],
      default: [
        'The client must provide accurate customer and shipping information.',
        'Branding and customization follow the specifications agreed with the client.',
        'Shipping and customs must comply with carrier and destination-country requirements.',
      ],
    },
    brandingOptions: {
      type: [businessTextSchema],
      default: [
        {
          title: 'Option 1 – You provide your branding materials',
          description: 'You provide your branding materials and accurate order and shipping details. B.I.R Hair Factory India prepares the order using the supplied materials.',
        },
        {
          title: 'Option 2 – We arrange your branding materials',
          description: 'B.I.R Hair Factory India arranges branding materials based on your specifications. Applicable branding and material costs will be communicated clearly.',
        },
      ],
    },
  },

  additionalBusinessPage: {
    title: { type: String, default: '' },
    routeSlug: { type: String, default: '' },
    introduction: { type: String, default: '' },
    sections: { type: [businessTextSchema], default: [] },
    enabled: { type: Boolean, default: false },
  },

  whatsappNumbers: {
    default: { type: String, default: '' },
    home: { type: String, default: '' },
    product: { type: String, default: '' },
    checkout: { type: String, default: '' },
    order: { type: String, default: '' },
    wholesale: { type: String, default: '' },
    dropshipping: { type: String, default: '' },
    additionalBusiness: { type: String, default: '' },
    about: { type: String, default: '' },
    contact: { type: String, default: '' },
    factory: { type: String, default: '' },
    journal: { type: String, default: '' },
    faq: { type: String, default: '' },
  },

  couponBanner: {
    enabled: { type: Boolean, default: true },
    eyebrow: { type: String, default: 'Luxury Coupon' },
    code: { type: String, default: 'BIRGOLD10' },
    title: { type: String, default: 'off your first bulk order' },
    discountText: { type: String, default: '10%' },
    ctaText: { type: String, default: 'Shop & Save' },
    ctaLink: { type: String, default: '/shop' },
  },

  faqTeaser: {
    eyebrow: { type: String, default: 'Have Questions?' },
    title: { type: String, default: "We've Got Answers" },
    description: { type: String, default: 'Shipping timelines, hair care, returns and bulk export terms — all in one place.' },
    ctaText: { type: String, default: 'Visit FAQ' },
  },

  newsletterSection: {
    eyebrow: { type: String, default: 'Stay In The Loop' },
    title: { type: String, default: 'Join the B.I.R Hair Circle' },
    description: { type: String, default: 'New drops, factory stories and export-only offers — straight to your inbox.' },
  },

  // Which flag-driven shelves show on Home, and in what order (admin toggle + reorder)
  homeSections: {
    type: [{ key: String, enabled: { type: Boolean, default: true }, order: { type: Number, default: 0 }, _id: false }],
    default: [
      { key: 'categories', enabled: true, order: 0 },
      { key: 'featuredCategories', enabled: true, order: 1 },
      { key: 'bestSellers', enabled: true, order: 2 },
      { key: 'flashSale', enabled: true, order: 3 },
      { key: 'newArrivals', enabled: true, order: 4 },
      { key: 'trending', enabled: true, order: 5 },
      { key: 'premium', enabled: true, order: 6 },
      { key: 'featuredProducts', enabled: true, order: 7 },
      { key: 'collections', enabled: true, order: 8 },
      { key: 'testimonials', enabled: true, order: 9 },
    ],
  },

  // ---------------- FOOTER ----------------
  footer: {
    brandDescription: { type: String, default: 'Blessing Indian Remy Hair Exports Pvt. Ltd. — 100% human hair extensions, wigs, closures and raw bundles, manufactured and exported from Kirti Nagar, Delhi since 2014.' },
    address: { type: String, default: '71/7 A-18, Rama Road, Kirti Nagar Industrial Area, Opposite Kirti Nagar Metro Station, New Delhi - 110015, Delhi, India' },
    // NOTE: was a single `phone` string that Footer.jsx never actually read (it
    // reads `footer.phones`, an array) — so footer/navbar/contact numbers were
    // silently stuck on hardcoded fallbacks no matter what admins typed here.
    phones: { type: [String], default: ['+91 9217411126', '+91 9999274990', '+91 9958871126'] },
    email: { type: String, default: 'birhairfactory@gmail.com' },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      youtube: { type: String, default: '' },
      twitter: { type: String, default: '' },
    },
    columns: {
      type: [{ title: String, links: [linkSchema], _id: false }],
      default: [
        { title: 'Shop', links: [{ label: 'Hair Extensions', url: '/shop' }, { label: 'Raw Hair Bundles', url: '/shop' }, { label: 'Closures & Frontals', url: '/shop' }, { label: 'Wigs & Toppers', url: '/shop' }, { label: 'Bulk Hair', url: '/shop' }] },
        { title: 'Company', links: [{ label: 'About Us', url: '/about' }, { label: 'Factory & Manufacturing', url: '/factory' }, { label: 'Export / Wholesale', url: '/wholesale' }, { label: 'Journal', url: '/journal' }, { label: 'Contact', url: '/contact' }] },
        { title: 'Support', links: [{ label: 'FAQ', url: '/faq' }, { label: 'Shipping & Returns', url: '/policy/shipping' }, { label: 'Privacy Policy', url: '/policy/privacy' }, { label: 'Terms of Service', url: '/policy/terms' }, { label: 'My Account', url: '/account' }] },
      ],
    },
    trustBadges: { type: [String], default: ['100% Human Hair', 'Factory Direct', 'Worldwide Shipping', 'Secure Payments'] },
    bottomText: { type: String, default: 'Made in Delhi, shipped worldwide.' },
  },

  // ---------------- HEADER ----------------
  header: {
    announcementEnabled: { type: Boolean, default: false },
    announcementText: { type: String, default: '' },
    announcementLink: { type: String, default: '' },
  },
}, { timestamps: true });

module.exports = mongoose.model('SiteContent', siteContentSchema);