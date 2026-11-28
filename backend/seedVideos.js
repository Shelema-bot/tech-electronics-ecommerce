/**
 * seedVideos.js
 * Seeds one promotional video per subcategory (36 total).
 * Videos use free, publicly hosted sample MP4 files.
 *
 * Run: node seedVideos.js
 */
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import PromotionalVideo from "./models/PromotionalVideo.js";

const ADMIN_ID = "6af599134c2059c7d65bae1e";

// ── Free royalty-free sample MP4 URLs (all well under 90 s) ──────────────
// We rotate across a small set of real, publicly accessible sample clips.
// Each entry gets a unique title / description to match its subcategory.
const FREE_VIDEOS = [
  "https://www.w3schools.com/html/mov_bbb.mp4",                                              // ~9 s
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",      // 9 min — but we cap duration in DB at 0 (no Cloudinary enforcement on seed)
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",   // ~15 s
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",  // ~15 s
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",      // ~15 s
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", // ~15 s
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",// ~15 s
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
];

// Pick a URL by index (cycle through the list)
const v = (i) => FREE_VIDEOS[i % FREE_VIDEOS.length];

// ── Thumbnail CDN ─────────────────────────────────────────────────────────
// Free tech-related images from Unsplash (direct CDN, no auth needed)
const THUMBS = {
  "Laptops":              "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=640&q=80",
  "Smartphones":          "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=640&q=80",
  "Gaming":               "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=640&q=80",
  "Network":              "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=640&q=80",
  "Smart Accessories":    "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=640&q=80",
  "Smart Watch":          "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=640&q=80",
  "Headphones & Audio":   "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=640&q=80",
  "Tablets":              "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=640&q=80",
  "Drones":               "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=640&q=80",
  "Printers & Scanners":  "https://images.unsplash.com/photo-1612198527873-5b4cf91bbdb4?w=640&q=80",
  "Smart Home":           "https://images.unsplash.com/photo-1558002038-1055907df827?w=640&q=80",
  "Cameras":              "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=640&q=80",
};

// ── Video data: one record per subcategory ────────────────────────────────
const VIDEO_DATA = [
  // ── Laptops ──────────────────────────────────────────────────────────────
  {
    category: "Laptops", subcategory: "Dell",
    title: "Dell Laptops — Built for Performance",
    description: "Discover Dell's latest lineup of high-performance laptops for work, school, and beyond.",
    buttonText: "Shop Dell", buttonLink: "/products?category=Laptops&subcategory=Dell",
    videoUrl: v(0), duration: 30,
  },
  {
    category: "Laptops", subcategory: "Lenovo",
    title: "Lenovo ThinkPad & IdeaPad Series",
    description: "From ultra-thin IdeaPads to rugged ThinkPads — Lenovo has a laptop for every need.",
    buttonText: "Shop Lenovo", buttonLink: "/products?category=Laptops&subcategory=Lenovo",
    videoUrl: v(1), duration: 30,
  },
  {
    category: "Laptops", subcategory: "HP",
    title: "HP Laptops — Innovation Meets Style",
    description: "HP's award-winning laptops combine premium design with everyday reliability.",
    buttonText: "Shop HP", buttonLink: "/products?category=Laptops&subcategory=HP",
    videoUrl: v(2), duration: 30,
  },

  // ── Smartphones ──────────────────────────────────────────────────────────
  {
    category: "Smartphones", subcategory: "Samsung",
    title: "Samsung Galaxy — The Future in Your Hand",
    description: "Experience pro-grade cameras, stunning displays, and all-day battery on the Galaxy series.",
    buttonText: "Shop Samsung", buttonLink: "/products?category=Smartphones&subcategory=Samsung",
    videoUrl: v(3), duration: 15,
  },
  {
    category: "Smartphones", subcategory: "Apple",
    title: "iPhone — Designed to Make a Difference",
    description: "The most powerful iPhone lineup yet — with the fastest chip and best camera system.",
    buttonText: "Shop Apple", buttonLink: "/products?category=Smartphones&subcategory=Apple",
    videoUrl: v(4), duration: 15,
  },
  {
    category: "Smartphones", subcategory: "Xiaomi",
    title: "Xiaomi — Premium Specs, Smart Value",
    description: "Flagship-tier cameras and processors at a price that makes sense.",
    buttonText: "Shop Xiaomi", buttonLink: "/products?category=Smartphones&subcategory=Xiaomi",
    videoUrl: v(5), duration: 15,
  },

  // ── Gaming ────────────────────────────────────────────────────────────────
  {
    category: "Gaming", subcategory: "PlayStation",
    title: "PlayStation — Play Has No Limits",
    description: "Dive into next-gen gaming with PlayStation 5 — lightning-fast SSD and immersive DualSense.",
    buttonText: "Shop PlayStation", buttonLink: "/products?category=Gaming&subcategory=PlayStation",
    videoUrl: v(6), duration: 15,
  },
  {
    category: "Gaming", subcategory: "Xbox",
    title: "Xbox — Power Your Dreams",
    description: "Xbox Series X delivers the ultimate gaming experience with 4K, 120fps, and Game Pass.",
    buttonText: "Shop Xbox", buttonLink: "/products?category=Gaming&subcategory=Xbox",
    videoUrl: v(7), duration: 15,
  },
  {
    category: "Gaming", subcategory: "Gaming PCs & Accessories",
    title: "Gaming PCs & Accessories — Level Up",
    description: "High-refresh monitors, mechanical keyboards, and rigs built to dominate the leaderboard.",
    buttonText: "Shop Gaming PCs", buttonLink: "/products?category=Gaming&subcategory=Gaming PCs & Accessories",
    videoUrl: v(8), duration: 15,
  },

  // ── Network ───────────────────────────────────────────────────────────────
  {
    category: "Network", subcategory: "TP-Link",
    title: "TP-Link — Whole Home Wi-Fi Coverage",
    description: "Eliminate dead zones with TP-Link mesh routers and smart networking solutions.",
    buttonText: "Shop TP-Link", buttonLink: "/products?category=Network&subcategory=TP-Link",
    videoUrl: v(9), duration: 15,
  },
  {
    category: "Network", subcategory: "D-Link",
    title: "D-Link — Connected for Life",
    description: "Reliable routers, switches, and cameras from one of networking's most trusted brands.",
    buttonText: "Shop D-Link", buttonLink: "/products?category=Network&subcategory=D-Link",
    videoUrl: v(10), duration: 15,
  },
  {
    category: "Network", subcategory: "Netgear",
    title: "Netgear — Blazing-Fast Wi-Fi 6",
    description: "Orbi and Nighthawk routers built for heavy streaming, gaming, and smart homes.",
    buttonText: "Shop Netgear", buttonLink: "/products?category=Network&subcategory=Netgear",
    videoUrl: v(11), duration: 15,
  },

  // ── Smart Accessories ─────────────────────────────────────────────────────
  {
    category: "Smart Accessories", subcategory: "Chargers",
    title: "Fast Chargers — Power Up in Minutes",
    description: "GaN and USB-C chargers that go from 0 to 50% in under 30 minutes.",
    buttonText: "Shop Chargers", buttonLink: "/products?category=Smart Accessories&subcategory=Chargers",
    videoUrl: v(0), duration: 15,
  },
  {
    category: "Smart Accessories", subcategory: "Power Banks",
    title: "Power Banks — Never Run Out Again",
    description: "Slim, high-capacity power banks with PD fast charging — travel ready.",
    buttonText: "Shop Power Banks", buttonLink: "/products?category=Smart Accessories&subcategory=Power Banks",
    videoUrl: v(1), duration: 15,
  },
  {
    category: "Smart Accessories", subcategory: "Cables & Adapters",
    title: "Cables & Adapters — Every Connection Covered",
    description: "Durable braided cables and universal adapters for every device.",
    buttonText: "Shop Cables", buttonLink: "/products?category=Smart Accessories&subcategory=Cables & Adapters",
    videoUrl: v(2), duration: 15,
  },

  // ── Smart Watch ───────────────────────────────────────────────────────────
  {
    category: "Smart Watch", subcategory: "Apple Watch",
    title: "Apple Watch — The Ultimate Health Companion",
    description: "ECG, crash detection, sleep tracking, and more — all on your wrist.",
    buttonText: "Shop Apple Watch", buttonLink: "/products?category=Smart Watch&subcategory=Apple Watch",
    videoUrl: v(3), duration: 15,
  },
  {
    category: "Smart Watch", subcategory: "Samsung Galaxy Watch",
    title: "Samsung Galaxy Watch — Smart Living",
    description: "Advanced health monitoring with a premium rotating bezel design.",
    buttonText: "Shop Galaxy Watch", buttonLink: "/products?category=Smart Watch&subcategory=Samsung Galaxy Watch",
    videoUrl: v(4), duration: 15,
  },
  {
    category: "Smart Watch", subcategory: "Huawei Watch",
    title: "Huawei Watch — Precision Meets Style",
    description: "Up to 14-day battery life, SpO2 monitoring, and a stunning AMOLED display.",
    buttonText: "Shop Huawei Watch", buttonLink: "/products?category=Smart Watch&subcategory=Huawei Watch",
    videoUrl: v(5), duration: 15,
  },

  // ── Headphones & Audio ────────────────────────────────────────────────────
  {
    category: "Headphones & Audio", subcategory: "Sony",
    title: "Sony WH-1000XM Series — Best-in-Class ANC",
    description: "Industry-leading noise cancelling meets Hi-Res Audio for the ultimate listening experience.",
    buttonText: "Shop Sony", buttonLink: "/products?category=Headphones & Audio&subcategory=Sony",
    videoUrl: v(6), duration: 15,
  },
  {
    category: "Headphones & Audio", subcategory: "JBL",
    title: "JBL — Powerful Sound Everywhere",
    description: "Bold JBL sound from earbuds to full-size cans — built for music lovers on the move.",
    buttonText: "Shop JBL", buttonLink: "/products?category=Headphones & Audio&subcategory=JBL",
    videoUrl: v(7), duration: 15,
  },
  {
    category: "Headphones & Audio", subcategory: "Bose",
    title: "Bose — Hear Nothing but Music",
    description: "World-renowned Bose acoustics with legendary QuietComfort noise cancellation.",
    buttonText: "Shop Bose", buttonLink: "/products?category=Headphones & Audio&subcategory=Bose",
    videoUrl: v(8), duration: 15,
  },

  // ── Tablets ───────────────────────────────────────────────────────────────
  {
    category: "Tablets", subcategory: "Apple iPad",
    title: "Apple iPad — Your Next Computer Isn't a Computer",
    description: "M-chip power, Liquid Retina display, and Apple Pencil support in a stunning thin design.",
    buttonText: "Shop iPad", buttonLink: "/products?category=Tablets&subcategory=Apple iPad",
    videoUrl: v(9), duration: 15,
  },
  {
    category: "Tablets", subcategory: "Samsung Galaxy Tab",
    title: "Samsung Galaxy Tab — Work. Create. Play.",
    description: "AMOLED displays, DeX desktop mode, and S Pen precision for the ultimate tablet experience.",
    buttonText: "Shop Galaxy Tab", buttonLink: "/products?category=Tablets&subcategory=Samsung Galaxy Tab",
    videoUrl: v(10), duration: 15,
  },
  {
    category: "Tablets", subcategory: "Lenovo Tab",
    title: "Lenovo Tab — Smart Productivity on the Go",
    description: "Affordable, powerful Lenovo tablets for work, learning, and entertainment.",
    buttonText: "Shop Lenovo Tab", buttonLink: "/products?category=Tablets&subcategory=Lenovo Tab",
    videoUrl: v(11), duration: 15,
  },

  // ── Drones ────────────────────────────────────────────────────────────────
  {
    category: "Drones", subcategory: "DJI Mini Series",
    title: "DJI Mini — Fly Light, Shoot Big",
    description: "Under 249g, no registration required — the perfect first drone for stunning aerial footage.",
    buttonText: "Shop DJI Mini", buttonLink: "/products?category=Drones&subcategory=DJI Mini Series",
    videoUrl: v(0), duration: 15,
  },
  {
    category: "Drones", subcategory: "DJI Air Series",
    title: "DJI Air — Professional Aerial Filmmaking",
    description: "4K HDR, 3-axis stabilization, and 46-minute flight time — made for creators.",
    buttonText: "Shop DJI Air", buttonLink: "/products?category=Drones&subcategory=DJI Air Series",
    videoUrl: v(1), duration: 15,
  },
  {
    category: "Drones", subcategory: "Holy Stone",
    title: "Holy Stone — Fun Drones for Everyone",
    description: "GPS-assisted drones with follow-me mode, altitude hold, and easy one-key return.",
    buttonText: "Shop Holy Stone", buttonLink: "/products?category=Drones&subcategory=Holy Stone",
    videoUrl: v(2), duration: 15,
  },

  // ── Printers & Scanners ───────────────────────────────────────────────────
  {
    category: "Printers & Scanners", subcategory: "HP",
    title: "HP Printers — Print. Scan. Done.",
    description: "HP's Instant Ink subscription and wireless printing make home and office easy.",
    buttonText: "Shop HP Printers", buttonLink: "/products?category=Printers & Scanners&subcategory=HP",
    videoUrl: v(3), duration: 15,
  },
  {
    category: "Printers & Scanners", subcategory: "Epson",
    title: "Epson EcoTank — Refill, Not Replace",
    description: "Ultra-low cost per page with Epson's revolutionary cartridge-free EcoTank technology.",
    buttonText: "Shop Epson", buttonLink: "/products?category=Printers & Scanners&subcategory=Epson",
    videoUrl: v(4), duration: 15,
  },
  {
    category: "Printers & Scanners", subcategory: "Canon",
    title: "Canon PIXMA — Perfect Prints Every Time",
    description: "Borderless photo printing and document scanning from Canon's trusted PIXMA range.",
    buttonText: "Shop Canon Printers", buttonLink: "/products?category=Printers & Scanners&subcategory=Canon",
    videoUrl: v(5), duration: 15,
  },

  // ── Smart Home ────────────────────────────────────────────────────────────
  {
    category: "Smart Home", subcategory: "Amazon Alexa",
    title: "Amazon Echo — Your Smart Home Hub",
    description: "Control your home, play music, shop, and get answers — just ask Alexa.",
    buttonText: "Shop Alexa", buttonLink: "/products?category=Smart Home&subcategory=Amazon Alexa",
    videoUrl: v(6), duration: 15,
  },
  {
    category: "Smart Home", subcategory: "Philips Hue",
    title: "Philips Hue — Light the Way You Live",
    description: "16 million colors, voice control, and scenes that set the perfect mood.",
    buttonText: "Shop Philips Hue", buttonLink: "/products?category=Smart Home&subcategory=Philips Hue",
    videoUrl: v(7), duration: 15,
  },
  {
    category: "Smart Home", subcategory: "TP-Link Tapo",
    title: "TP-Link Tapo — Smart Home, Simple Setup",
    description: "Smart plugs, cameras, and bulbs that connect in minutes — no hub required.",
    buttonText: "Shop Tapo", buttonLink: "/products?category=Smart Home&subcategory=TP-Link Tapo",
    videoUrl: v(8), duration: 15,
  },

  // ── Cameras ───────────────────────────────────────────────────────────────
  {
    category: "Cameras", subcategory: "Sony",
    title: "Sony Alpha — See the World in Full Detail",
    description: "Full-frame mirrorless power with real-time eye autofocus and 4K video.",
    buttonText: "Shop Sony Cameras", buttonLink: "/products?category=Cameras&subcategory=Sony",
    videoUrl: v(9), duration: 15,
  },
  {
    category: "Cameras", subcategory: "Canon",
    title: "Canon EOS — Every Shot, Perfected",
    description: "Trusted by professionals worldwide — Canon's EOS system delivers images that speak.",
    buttonText: "Shop Canon Cameras", buttonLink: "/products?category=Cameras&subcategory=Canon",
    videoUrl: v(10), duration: 15,
  },
  {
    category: "Cameras", subcategory: "Nikon",
    title: "Nikon Z Series — Next-Level Imaging",
    description: "Nikon's Z-mount mirrorless cameras redefine speed, sharpness, and low-light performance.",
    buttonText: "Shop Nikon", buttonLink: "/products?category=Cameras&subcategory=Nikon",
    videoUrl: v(11), duration: 15,
  },
];

// ── Main seed function ────────────────────────────────────────────────────
async function seedVideos() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅  Connected to MongoDB\n");

  let created = 0;
  let skipped = 0;

  for (const data of VIDEO_DATA) {
    // Skip if a published+approved video already exists for this subcategory
    const existing = await PromotionalVideo.findOne({
      category:       data.category,
      subcategory:    data.subcategory,
      isPublished:    true,
      approvalStatus: "approved",
    });

    if (existing) {
      console.log(`⏭  Skipped  [${data.category} › ${data.subcategory}] — already has a published video`);
      skipped++;
      continue;
    }

    // Also remove any stale pending/rejected records for this subcategory
    // so we start clean
    await PromotionalVideo.deleteMany({
      category:    data.category,
      subcategory: data.subcategory,
    });

    const thumb = THUMBS[data.category] || "";

    await PromotionalVideo.create({
      title:            data.title,
      description:      data.description,
      videoUrl:         data.videoUrl,
      cloudinaryPublicId: `seed/subcategory/${data.category.replace(/\s+/g,"-").toLowerCase()}-${data.subcategory.replace(/\s+/g,"-").toLowerCase()}`,
      videoFormat:      "mp4",
      duration:         data.duration,
      thumbnailUrl:     thumb,
      thumbnailPublicId: "",
      category:         data.category,
      subcategory:      data.subcategory,
      buttonText:       data.buttonText,
      buttonLink:       data.buttonLink,
      isFeatured:       false,
      isPublished:      true,
      approvalStatus:   "approved",
      displayOrder:     0,
      uploadedBy:       ADMIN_ID,
    });

    console.log(`✅  Created  [${data.category} › ${data.subcategory}]`);
    created++;
  }

  console.log(`\n🎬  Done — ${created} videos created, ${skipped} skipped (already existed).`);
  await mongoose.disconnect();
}

seedVideos().catch(err => {
  console.error("❌  Seed failed:", err.message);
  process.exit(1);
});
