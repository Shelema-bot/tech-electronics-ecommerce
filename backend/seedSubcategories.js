/**
 * seedSubcategories.js
 * Adds subcategory field to existing products and seeds 72+ new products
 * across 12 main categories × 3 subcategories × 2 products each.
 *
 * Run: node seedSubcategories.js
 *
 * Safe: uses upsert — will NOT delete existing data.
 */
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import Product  from "./models/Product.js";
import Category from "./models/Category.js";

const PRODUCTS = [
  /* ══════════════ LAPTOPS ══════════════ */
  // Dell
  { name:"Dell Inspiron 15 3000", category:"Laptops", subcategory:"Dell", brand:"Dell",
    description:"Intel Core i5-1135G7, 8GB RAM, 256GB SSD, 15.6\" FHD display. Perfect for everyday work and study.",
    price:52000, stock:12,
    images:["https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80"] },
  { name:"Dell XPS 13 Plus", category:"Laptops", subcategory:"Dell", brand:"Dell",
    description:"Intel Core i7-1260P, 16GB LPDDR5, 512GB SSD, 13.4\" OLED touch display. Ultra-thin premium laptop.",
    price:145000, stock:5,
    images:["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80"] },
  // Lenovo
  { name:"Lenovo IdeaPad 3", category:"Laptops", subcategory:"Lenovo", brand:"Lenovo",
    description:"AMD Ryzen 5 5500U, 8GB RAM, 512GB SSD, 15.6\" FHD anti-glare. Reliable everyday laptop.",
    price:48000, stock:18,
    images:["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&q=80"] },
  { name:"Lenovo ThinkPad X1 Carbon", category:"Laptops", subcategory:"Lenovo", brand:"Lenovo",
    description:"Intel Core i7-1265U, 16GB RAM, 1TB SSD, 14\" IPS. Business-grade ultra-portable powerhouse.",
    price:168000, stock:7,
    images:["https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=600&q=80"] },
  // HP
  { name:"HP Pavilion 15", category:"Laptops", subcategory:"HP", brand:"HP",
    description:"AMD Ryzen 5 5625U, 8GB RAM, 512GB SSD, 15.6\" FHD IPS. Modern design for home and work.",
    price:46000, stock:14,
    images:["https://images.unsplash.com/photo-1587614382346-4ec70e388b28?w=600&q=80"] },
  { name:"HP Spectre x360 14", category:"Laptops", subcategory:"HP", brand:"HP",
    description:"Intel Core i7-1255U, 16GB RAM, 1TB SSD, 13.5\" 2K OLED touch 2-in-1. Premium convertible laptop.",
    price:185000, stock:4,
    images:["https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80"] },

  /* ══════════════ SMARTPHONES ══════════════ */
  // Samsung
  { name:"Samsung Galaxy S24", category:"Smartphones", subcategory:"Samsung", brand:"Samsung",
    description:"Snapdragon 8 Gen 3, 8GB RAM, 128GB, 6.2\" Dynamic AMOLED. AI-powered flagship phone.",
    price:85000, stock:20,
    images:["https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&q=80"] },
  { name:"Samsung Galaxy A55 5G", category:"Smartphones", subcategory:"Samsung", brand:"Samsung",
    description:"Exynos 1480, 8GB RAM, 256GB, 6.6\" Super AMOLED, 50MP camera. Best mid-range value.",
    price:42000, stock:30,
    images:["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80"] },
  // Apple
  { name:"Apple iPhone 15 Pro", category:"Smartphones", subcategory:"Apple", brand:"Apple",
    description:"A17 Pro chip, 256GB, 6.1\" Super Retina XDR, 48MP main + LiDAR scanner. Titanium design.",
    price:195000, stock:8,
    images:["https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=600&q=80"] },
  { name:"Apple iPhone 14", category:"Smartphones", subcategory:"Apple", brand:"Apple",
    description:"A15 Bionic chip, 128GB, 6.1\" OLED, Crash Detection, Emergency SOS. Reliable everyday iPhone.",
    price:125000, stock:12,
    images:["https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=600&q=80"] },
  // Xiaomi
  { name:"Xiaomi Redmi Note 13 Pro", category:"Smartphones", subcategory:"Xiaomi", brand:"Xiaomi",
    description:"Snapdragon 7s Gen 2, 8GB RAM, 256GB, 6.67\" AMOLED 120Hz, 200MP camera. Best value flagship killer.",
    price:28000, stock:35,
    images:["https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=600&q=80"] },
  { name:"Xiaomi 14 Ultra", category:"Smartphones", subcategory:"Xiaomi", brand:"Xiaomi",
    description:"Snapdragon 8 Gen 3, 12GB RAM, 512GB, 6.73\" LTPO AMOLED, Leica 50MP quad camera. Pro photography phone.",
    price:148000, stock:6,
    images:["https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&q=80"] },

  /* ══════════════ GAMING ══════════════ */
  // PlayStation
  { name:"Sony PlayStation 5", category:"Gaming", subcategory:"PlayStation", brand:"Sony",
    description:"Custom AMD CPU+GPU, 825GB SSD, 4K120fps, Ray Tracing, Tempest 3D audio. Next-gen gaming redefined.",
    price:120000, stock:6,
    images:["https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=600&q=80"] },
  { name:"PS5 DualSense Controller", category:"Gaming", subcategory:"PlayStation", brand:"Sony",
    description:"Haptic feedback, adaptive triggers, built-in microphone. Immersive next-gen gaming controller.",
    price:14000, stock:25,
    images:["https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=600&q=80"] },
  // Xbox
  { name:"Xbox Series X", category:"Gaming", subcategory:"Xbox", brand:"Microsoft",
    description:"Custom Zen 2 CPU + RDNA 2 GPU, 1TB SSD, 4K120fps, Quick Resume, Xbox Game Pass ready.",
    price:115000, stock:7,
    images:["https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=600&q=80"] },
  { name:"Xbox Wireless Controller", category:"Gaming", subcategory:"Xbox", brand:"Microsoft",
    description:"Textured grip, Share button, USB-C, Bluetooth. Works with Xbox Series X/S, PC, and mobile.",
    price:8500, stock:30,
    images:["https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=600&q=80"] },
  // Gaming PCs & Accessories
  { name:"Razer DeathAdder V3 Gaming Mouse", category:"Gaming", subcategory:"Gaming PCs & Accessories", brand:"Razer",
    description:"Focus Pro 30K optical sensor, 90-hour battery, ultra-lightweight 63g. Precision for competitive gaming.",
    price:9800, stock:20,
    images:["https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&q=80"] },
  { name:"Corsair K70 RGB Mechanical Keyboard", category:"Gaming", subcategory:"Gaming PCs & Accessories", brand:"Corsair",
    description:"Cherry MX Red switches, per-key RGB, aircraft-grade aluminium frame. Tournament-ready gaming keyboard.",
    price:18500, stock:15,
    images:["https://images.unsplash.com/photo-1593640495253-23196b27a87f?w=600&q=80"] },

  /* ══════════════ NETWORK ══════════════ */
  // TP-Link
  { name:"TP-Link Archer AX55 WiFi 6", category:"Network", subcategory:"TP-Link", brand:"TP-Link",
    description:"AX3000 WiFi 6, OFDMA, 4 antennas, MU-MIMO. Blazing-fast connections for all your devices.",
    price:5800, stock:22,
    images:["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80"] },
  { name:"TP-Link TL-SG108 8-Port Switch", category:"Network", subcategory:"TP-Link", brand:"TP-Link",
    description:"8-port Gigabit unmanaged switch, 16Gbps switching capacity. Plug-and-play wired network expansion.",
    price:2200, stock:35,
    images:["https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&q=80"] },
  // D-Link
  { name:"D-Link DIR-825 AC1200 Router", category:"Network", subcategory:"D-Link", brand:"D-Link",
    description:"Dual-band AC1200, 4 LAN ports, USB 2.0, parental controls. Reliable home and office networking.",
    price:3500, stock:18,
    images:["https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=600&q=80"] },
  { name:"D-Link DCS-8010LH Camera", category:"Network", subcategory:"D-Link", brand:"D-Link",
    description:"Full HD Wi-Fi camera, 120° wide-angle, motion detection, night vision. Smart home security.",
    price:2800, stock:14,
    images:["https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&q=80"] },
  // Netgear
  { name:"Netgear Nighthawk AX12", category:"Network", subcategory:"Netgear", brand:"Netgear",
    description:"12-stream WiFi 6, AX6000, 2.5Gbps WAN, beamforming. For the most demanding gaming and streaming.",
    price:14500, stock:8,
    images:["https://images.unsplash.com/photo-1546800953-5b95dc52b32c?w=600&q=80"] },
  { name:"Netgear Orbi RBK750 Mesh WiFi", category:"Network", subcategory:"Netgear", brand:"Netgear",
    description:"WiFi 6 AX4200 mesh system, covers 500m², 3-node kit. Blanket your home in fast, reliable WiFi.",
    price:22000, stock:6,
    images:["https://images.unsplash.com/photo-1591405351990-4726e331f141?w=600&q=80"] },

  /* ══════════════ SMART ACCESSORIES ══════════════ */
  // Chargers
  { name:"Anker 65W USB-C GaN Charger", category:"Smart Accessories", subcategory:"Chargers", brand:"Anker",
    description:"65W GaN fast charging, 2 USB-C + 1 USB-A, charges laptop, phone, and tablet simultaneously.",
    price:1800, stock:50,
    images:["https://images.unsplash.com/photo-1591338559212-a54ea2e4a477?w=600&q=80"] },
  { name:"Baseus 100W USB-C Charger", category:"Smart Accessories", subcategory:"Chargers", brand:"Baseus",
    description:"100W GaN Pro, 4 ports (2×USB-C, 2×USB-A), supports PD 3.0 + QC 4.0. Ultimate charging hub.",
    price:2600, stock:35,
    images:["https://images.unsplash.com/photo-1626201850157-7a61ad7261e1?w=600&q=80"] },
  // Power Banks
  { name:"Anker PowerCore 20000mAh", category:"Smart Accessories", subcategory:"Power Banks", brand:"Anker",
    description:"20000mAh, 15W output, 2 USB-A + 1 USB-C, charges phone up to 4 times. Travel essential.",
    price:3200, stock:40,
    images:["https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=600&q=80"] },
  { name:"Xiaomi Power Bank 3 Pro 20000mAh", category:"Smart Accessories", subcategory:"Power Banks", brand:"Xiaomi",
    description:"20000mAh, 50W fast charge, 3 outputs + 2 inputs, slim aluminium shell. High-capacity travel companion.",
    price:2800, stock:28,
    images:["https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&q=80"] },
  // Cables & Adapters
  { name:"Anker USB-C to USB-C Cable 100W 2m", category:"Smart Accessories", subcategory:"Cables & Adapters", brand:"Anker",
    description:"100W Power Delivery, 480Mbps data transfer, braided nylon, 2m length. Durable and fast.",
    price:650, stock:80,
    images:["https://images.unsplash.com/photo-1619761351200-e8e74ec9c9ba?w=600&q=80"] },
  { name:"Baseus USB-C to HDMI 4K Adapter", category:"Smart Accessories", subcategory:"Cables & Adapters", brand:"Baseus",
    description:"4K@60Hz, plug-and-play, aluminium alloy, supports MacBook / iPad / Android. Connect to any display.",
    price:950, stock:45,
    images:["https://images.unsplash.com/photo-1620158577012-9900ee31f521?w=600&q=80"] },

  /* ══════════════ SMART WATCH ══════════════ */
  // Apple Watch
  { name:"Apple Watch Series 9 45mm", category:"Smart Watch", subcategory:"Apple Watch", brand:"Apple",
    description:"S9 chip, Always-On Retina display, Double Tap gesture, ECG, blood oxygen, GPS. Health powerhouse.",
    price:78000, stock:10,
    images:["https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&q=80"] },
  { name:"Apple Watch SE 2nd Gen 40mm", category:"Smart Watch", subcategory:"Apple Watch", brand:"Apple",
    description:"S8 chip, crash/fall detection, heart rate, 32GB. The affordable Apple Watch experience.",
    price:42000, stock:14,
    images:["https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&q=80"] },
  // Samsung Galaxy Watch
  { name:"Samsung Galaxy Watch 6 44mm", category:"Smart Watch", subcategory:"Samsung Galaxy Watch", brand:"Samsung",
    description:"Exynos W930, 1.5\" Super AMOLED, BioActive sensor, body composition analysis, 40hr battery.",
    price:38000, stock:12,
    images:["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80"] },
  { name:"Samsung Galaxy Watch 5 Pro", category:"Smart Watch", subcategory:"Samsung Galaxy Watch", brand:"Samsung",
    description:"Titanium case, 80hr battery, sapphire crystal glass, GPS track back. For the adventure athlete.",
    price:52000, stock:8,
    images:["https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&q=80"] },
  // Huawei Watch
  { name:"Huawei Watch GT 4 46mm", category:"Smart Watch", subcategory:"Huawei Watch", brand:"Huawei",
    description:"2-week battery, SpO2, ECG, 100+ workout modes, Bluetooth calls. Best-in-class endurance watch.",
    price:28000, stock:16,
    images:["https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&q=80"] },
  { name:"Huawei Band 9", category:"Smart Watch", subcategory:"Huawei Watch", brand:"Huawei",
    description:"AMOLED touch, 14-day battery, sleep tracking, 100 workout modes. Slim and affordable fitness band.",
    price:8500, stock:30,
    images:["https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=600&q=80"] },

  /* ══════════════ HEADPHONES & AUDIO ══════════════ */
  // Sony
  { name:"Sony WH-1000XM5 Wireless ANC", category:"Headphones & Audio", subcategory:"Sony", brand:"Sony",
    description:"Industry-leading noise cancellation, 8 mics, 30hr battery, Hi-Res Audio, multipoint connection.",
    price:55000, stock:14,
    images:["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80"] },
  { name:"Sony WF-1000XM5 True Wireless", category:"Headphones & Audio", subcategory:"Sony", brand:"Sony",
    description:"8.4mm drivers, V1 + QN2e processors, 36hr total, LDAC, IPX4. Best true wireless ANC earbuds.",
    price:35000, stock:18,
    images:["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&q=80"] },
  // JBL
  { name:"JBL Charge 5 Bluetooth Speaker", category:"Headphones & Audio", subcategory:"JBL", brand:"JBL",
    description:"IP67 waterproof, 20hr playtime, power bank function, PartyBoost. Bold JBL Pro Sound anywhere.",
    price:14500, stock:22,
    images:["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&q=80"] },
  { name:"JBL Tune 760NC Wireless Headphones", category:"Headphones & Audio", subcategory:"JBL", brand:"JBL",
    description:"Active noise cancelling, 35hr battery, multipoint Bluetooth, foldable. Everyday commuter headphones.",
    price:12000, stock:26,
    images:["https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&q=80"] },
  // Bose
  { name:"Bose QuietComfort 45", category:"Headphones & Audio", subcategory:"Bose", brand:"Bose",
    description:"World-class noise cancellation, Aware mode, 24hr battery, balanced audio. Premium comfort headphones.",
    price:48000, stock:10,
    images:["https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=600&q=80"] },
  { name:"Bose SoundLink Flex Speaker", category:"Headphones & Audio", subcategory:"Bose", brand:"Bose",
    description:"IP67, PositionIQ technology, 12hr battery, positionable for best sound. Rugged outdoor speaker.",
    price:16500, stock:14,
    images:["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&q=80"] },

  /* ══════════════ TABLETS ══════════════ */
  // Apple iPad
  { name:"Apple iPad Pro 11\" M4", category:"Tablets", subcategory:"Apple iPad", brand:"Apple",
    description:"M4 chip, Ultra Retina XDR OLED, 256GB, Apple Pencil Pro support, Wi-Fi 6E. Ultimate pro tablet.",
    price:155000, stock:7,
    images:["https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80"] },
  { name:"Apple iPad 10th Gen 10.9\"", category:"Tablets", subcategory:"Apple iPad", brand:"Apple",
    description:"A14 Bionic, 64GB, 10.9\" Liquid Retina, 12MP front camera, USB-C. The all-new iPad experience.",
    price:68000, stock:16,
    images:["https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=600&q=80"] },
  // Samsung Galaxy Tab
  { name:"Samsung Galaxy Tab S9+", category:"Tablets", subcategory:"Samsung Galaxy Tab", brand:"Samsung",
    description:"Snapdragon 8 Gen 2, 12.4\" Dynamic AMOLED 2X, 256GB, S Pen, IP68. The Android tablet standard.",
    price:122000, stock:9,
    images:["https://images.unsplash.com/photo-1561154464-82e9adf32764?w=600&q=80"] },
  { name:"Samsung Galaxy Tab A9+", category:"Tablets", subcategory:"Samsung Galaxy Tab", brand:"Samsung",
    description:"Snapdragon 695, 11\" LCD 90Hz, 64GB, 7040mAh. Affordable entertainment tablet for everyone.",
    price:38000, stock:20,
    images:["https://images.unsplash.com/photo-1587033411391-5d9e51cce126?w=600&q=80"] },
  // Lenovo Tab
  { name:"Lenovo Tab P12 Pro", category:"Tablets", subcategory:"Lenovo Tab", brand:"Lenovo",
    description:"Snapdragon 870, 12.6\" AMOLED 2560×1600, 8GB RAM, quad JBL speakers. Productivity powerhouse.",
    price:72000, stock:8,
    images:["https://images.unsplash.com/photo-1589739900243-4b52cd9b104e?w=600&q=80"] },
  { name:"Lenovo Tab M10 Plus Gen 3", category:"Tablets", subcategory:"Lenovo Tab", brand:"Lenovo",
    description:"Helio G80, 10.61\" 2K display, 128GB, 7700mAh, kids mode. Family entertainment at great value.",
    price:28000, stock:24,
    images:["https://images.unsplash.com/photo-1540553016722-983e48a2cd10?w=600&q=80"] },

  /* ══════════════ DRONES ══════════════ */
  // DJI Mini Series
  { name:"DJI Mini 4 Pro", category:"Drones", subcategory:"DJI Mini Series", brand:"DJI",
    description:"Under 249g, 4K/60fps HDR, 1/1.3\" CMOS, omnidirectional obstacle sensing, 34-min flight.",
    price:95000, stock:6,
    images:["https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=600&q=80"] },
  { name:"DJI Mini 3", category:"Drones", subcategory:"DJI Mini Series", brand:"DJI",
    description:"Under 249g, 4K/30fps HDR, 51-min flight, True Vertical Shooting, beginner-friendly. Best entry drone.",
    price:62000, stock:10,
    images:["https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=600&q=80"] },
  // DJI Air Series
  { name:"DJI Air 3", category:"Drones", subcategory:"DJI Air Series", brand:"DJI",
    description:"Dual cameras (wide + medium tele), 4K/60fps HDR, 46-min flight, APAS 5.0 obstacle avoidance.",
    price:145000, stock:4,
    images:["https://images.unsplash.com/photo-1486572788966-cfd3df1f5b42?w=600&q=80"] },
  { name:"DJI Air 2S", category:"Drones", subcategory:"DJI Air Series", brand:"DJI",
    description:"1\" CMOS, 5.4K video, 31-min flight, MasterShots + SkyPixel. Award-winning aerial photographer.",
    price:98000, stock:7,
    images:["https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?w=600&q=80"] },
  // Holy Stone
  { name:"Holy Stone HS720E 4K GPS Drone", category:"Drones", subcategory:"Holy Stone", brand:"Holy Stone",
    description:"4K EIS camera, GPS auto return, follow me mode, 23-min flight. Beginner-friendly brushless motors.",
    price:22000, stock:18,
    images:["https://images.unsplash.com/photo-1506947411487-a56738267384?w=600&q=80"] },
  { name:"Holy Stone HS100D FPV Drone", category:"Drones", subcategory:"Holy Stone", brand:"Holy Stone",
    description:"2K camera, FPV real-time transmission, GPS hold, 1-key return. Great first drone for starters.",
    price:12500, stock:22,
    images:["https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=600&q=80"] },

  /* ══════════════ PRINTERS & SCANNERS ══════════════ */
  // HP
  { name:"HP LaserJet Pro M404n", category:"Printers & Scanners", subcategory:"HP", brand:"HP",
    description:"40ppm, 1200 dpi, duplex, 250-sheet tray, USB + Ethernet. High-volume monochrome workhorse.",
    price:18500, stock:10,
    images:["https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&q=80"] },
  { name:"HP DeskJet Plus 4120 All-in-One", category:"Printers & Scanners", subcategory:"HP", brand:"HP",
    description:"Print/scan/copy/fax, WiFi, HP+ enabled, Instant Ink ready. Best value all-in-one for home.",
    price:8500, stock:16,
    images:["https://images.unsplash.com/photo-1562887245-74ee44c9c86d?w=600&q=80"] },
  // Epson
  { name:"Epson EcoTank L3250 All-in-One", category:"Printers & Scanners", subcategory:"Epson", brand:"Epson",
    description:"Refillable ink tank, WiFi, 5760×1440 dpi, prints up to 7700 colour pages. Ultra-low cost per page.",
    price:14000, stock:18,
    images:["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80"] },
  { name:"Epson WorkForce WF-7840 A3", category:"Printers & Scanners", subcategory:"Epson", brand:"Epson",
    description:"A3 colour inkjet, duplex, WiFi, fax, 50-sheet ADF. Compact powerhouse for small business.",
    price:28000, stock:8,
    images:["https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&q=80"] },
  // Canon
  { name:"Canon PIXMA G3420 MegaTank", category:"Printers & Scanners", subcategory:"Canon", brand:"Canon",
    description:"Wireless MegaTank, print/scan/copy, 7700 colour pages per tank. Mobile/cloud printing ready.",
    price:13500, stock:14,
    images:["https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=600&q=80"] },
  { name:"Canon PIXMA TS9550 A3+ Printer", category:"Printers & Scanners", subcategory:"Canon", brand:"Canon",
    description:"A3+ colour inkjet, 6-colour ink, WiFi, PictBridge, 4800×1200 dpi. Stunning photo printing.",
    price:22000, stock:10,
    images:["https://images.unsplash.com/photo-1565379210474-5a8b2d5ef96e?w=600&q=80"] },

  /* ══════════════ SMART HOME ══════════════ */
  // Amazon Alexa
  { name:"Amazon Echo Dot 5th Gen", category:"Smart Home", subcategory:"Amazon Alexa", brand:"Amazon",
    description:"Alexa built-in, improved sound, temperature sensor, motion detection. The gateway to smart home.",
    price:5500, stock:40,
    images:["https://images.unsplash.com/photo-1543512214-318c7553f230?w=600&q=80"] },
  { name:"Amazon Echo Show 10 3rd Gen", category:"Smart Home", subcategory:"Amazon Alexa", brand:"Amazon",
    description:"10.1\" HD display, 13MP camera, motion tracking, Zigbee hub, Alexa. The smart home hub screen.",
    price:28000, stock:12,
    images:["https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=600&q=80"] },
  // Philips Hue
  { name:"Philips Hue White & Color Starter Kit", category:"Smart Home", subcategory:"Philips Hue", brand:"Philips",
    description:"3 A19 smart bulbs + Hue Bridge, 16M colours, Alexa/Google/HomeKit compatible.",
    price:18000, stock:20,
    images:["https://images.unsplash.com/photo-1557318041-1ce374d55ebf?w=600&q=80"] },
  { name:"Philips Hue Go Portable Light", category:"Smart Home", subcategory:"Philips Hue", brand:"Philips",
    description:"Cordless & portable, 16M colours, up to 3hrs battery, IP20. Mood lighting anywhere.",
    price:12000, stock:16,
    images:["https://images.unsplash.com/photo-1600086064506-a06b7c0c2be5?w=600&q=80"] },
  // TP-Link Tapo
  { name:"TP-Link Tapo C200 1080p Pan/Tilt Camera", category:"Smart Home", subcategory:"TP-Link Tapo", brand:"TP-Link",
    description:"360° pan/tilt, 1080p, night vision 30ft, 2-way audio, motion alerts. Alexa & Google compatible.",
    price:3800, stock:35,
    images:["https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&q=80"] },
  { name:"TP-Link Tapo P115 Smart Plug", category:"Smart Home", subcategory:"TP-Link Tapo", brand:"TP-Link",
    description:"16A smart plug, energy monitoring, voice control, away mode scheduling. Automate any device.",
    price:1200, stock:60,
    images:["https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=600&q=80"] },

  /* ══════════════ CAMERAS ══════════════ */
  // Sony
  { name:"Sony Alpha A7 IV Full-Frame Mirrorless", category:"Cameras", subcategory:"Sony", brand:"Sony",
    description:"33MP BSI-CMOS, 4K60p, 10fps, 759-point AF, dual cards, weather sealing. Hybrid powerhouse.",
    price:320000, stock:4,
    images:["https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=80"] },
  { name:"Sony ZV-E10 Vlogging Camera", category:"Cameras", subcategory:"Sony", brand:"Sony",
    description:"24.2MP APS-C, 4K, side-flip screen, directional 3-capsule mic, E-mount. Creator's first mirrorless.",
    price:68000, stock:12,
    images:["https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600&q=80"] },
  // Canon
  { name:"Canon EOS R50 Mirrorless", category:"Cameras", subcategory:"Canon", brand:"Canon",
    description:"24.2MP APS-C, 4K, Dual Pixel CMOS AF II, 375g, vertical 4K shooting. Perfect creator camera.",
    price:95000, stock:9,
    images:["https://images.unsplash.com/photo-1495121553079-4c61bcce1894?w=600&q=80"] },
  { name:"Canon EOS 250D DSLR", category:"Cameras", subcategory:"Canon", brand:"Canon",
    description:"24.1MP APS-C, 4K video, Dual Pixel AF, fully articulating screen. The world's lightest DSLR.",
    price:72000, stock:10,
    images:["https://images.unsplash.com/photo-1540553016722-983e48a2cd10?w=600&q=80"] },
  // Nikon
  { name:"Nikon Z50 APS-C Mirrorless", category:"Cameras", subcategory:"Nikon", brand:"Nikon",
    description:"20.9MP DX CMOS, 4K, tilting touchscreen, 11fps, Snapbridge. Compact mirrorless for travel.",
    price:88000, stock:8,
    images:["https://images.unsplash.com/photo-1555848962-6e79363ec58f?w=600&q=80"] },
  { name:"Nikon D3500 DSLR Camera", category:"Cameras", subcategory:"Nikon", brand:"Nikon",
    description:"24.2MP CMOS, Guide Mode for beginners, 1500-shot battery, 415g. Best beginner DSLR value.",
    price:52000, stock:12,
    images:["https://images.unsplash.com/photo-1452780212461-71e958cb7e4a?w=600&q=80"] },
];

async function seed() {
  try {
    console.log("\n🔌 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
    console.log("✅ Connected:", mongoose.connection.host);

    // Ensure all 12 main categories exist
    const CATEGORIES = ["Laptops","Smartphones","Gaming","Network","Smart Accessories",
      "Smart Watch","Headphones & Audio","Tablets","Drones","Printers & Scanners",
      "Smart Home","Cameras"];

    console.log("\n📂 Ensuring main categories exist...");
    for (const name of CATEGORIES) {
      await Category.findOneAndUpdate({ name }, { name }, { upsert: true, new: true });
      console.log(`  ✓ ${name}`);
    }

    // Upsert products
    console.log(`\n📦 Upserting ${PRODUCTS.length} products with subcategories...`);
    let created = 0, updated = 0;

    for (const p of PRODUCTS) {
      const existing = await Product.findOne({
        name: { $regex: new RegExp(`^${p.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      });

      if (existing) {
        // Update subcategory on existing products (backfill)
        if (!existing.subcategory || existing.subcategory !== p.subcategory) {
          existing.subcategory = p.subcategory;
          if (!existing.images || existing.images.length === 0) existing.images = p.images;
          await existing.save();
          console.log(`  ↻ Updated: ${p.name}`);
          updated++;
        } else {
          console.log(`  ⏭  Skip:    ${p.name}`);
        }
      } else {
        await Product.create({
          ...p,
          isPublic: true,
          approvalStatus: "approved",
          originalPrice: null,
          discountPrice: p.price,
        });
        console.log(`  ✅ Created: ${p.name} [${p.subcategory}]`);
        created++;
      }
    }

    const total = await Product.countDocuments({ isPublic: true });
    console.log(`\n🎉 Done! Created: ${created}, Updated: ${updated}, Total products: ${total}\n`);
    process.exit(0);
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
}

seed();
