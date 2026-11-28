// ──────────────────────────────────────────────────────────────
// server.js — Tech & Electronic E-Commerce Backend
// Architecture: Alibaba-inspired modular MERN
// ──────────────────────────────────────────────────────────────

// dotenv MUST be loaded before any other imports that use env vars
import dotenv from "dotenv";
dotenv.config();

import dns from "dns";
if (process.env.NODE_ENV !== "production" && process.env.OVERRIDE_DNS === "true") {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

import express from "express";
import cors    from "cors";

// ── Config ─────────────────────────────────────────────────────
import connectDB  from "./config/db.js";
import corsOptions, { isOriginAllowed } from "./config/cors.js";


// ── Utils / Middleware ──────────────────────────────────────────
import logger       from "./utils/logger.js";
import errorHandler from "./middleware/errorHandler.js";
import { authRateLimit, paymentRateLimit } from "./middleware/rateLimit.middleware.js";

// ── Customer Routes ─────────────────────────────────────────────
import authRoutes     from "./routes/authRoutes.js";
import productRoutes  from "./routes/productRoutes.js";
import orderRoutes    from "./routes/orderRoutes.js";
import paymentRoutes  from "./routes/paymentRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import userRoutes     from "./routes/userRoutes.js";
import reviewRoutes   from "./routes/reviewRoutes.js";
import contactRoutes      from "./routes/contactRoutes.js";
import staffRoutes        from "./routes/staffRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import couponRoutes       from "./routes/couponRoutes.js";
import aiRoutes           from "./routes/aiRoutes.js";

// ── Admin Routes ────────────────────────────────────────────────
import adminRoutes          from "./routes/adminRoutes.js";
import adminProductRoutes   from "./routes/adminProductRoutes.js";
import adminOrderRoutes     from "./routes/adminOrderRoutes.js";
import adminUserRoutes      from "./routes/adminUserRoutes.js";
import adminDashboardRoutes from "./routes/adminDashboardRoutes.js";
import adminPaymentRoutes   from "./routes/adminPaymentRoutes.js";
import adminReportRoutes    from "./routes/adminReportRoutes.js";
import sellerPlanRoutes     from "./routes/sellerPlanRoutes.js";
import meetingRoutes        from "./routes/meetingRoutes.js";
import videoRoutes          from "./routes/videoRoutes.js";

// ══════════════════════════════════════════════════════════════
// STARTUP ENVIRONMENT CHECK
// (values are checked, NEVER logged)
// ══════════════════════════════════════════════════════════════
const requiredEnv = ["JWT_SECRET", "MONGO_URI", "CHAPA_SECRET_KEY", "CLOUDINARY_CLOUD_NAME"];
requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    logger.warn(`Environment variable missing: ${key}`);
  } else {
    logger.info(`${key}: loaded ✅`);
  }
});

// ══════════════════════════════════════════════════════════════
// APP
// ══════════════════════════════════════════════════════════════
const app = express();

// ── Security / CORS / Preflight ──────────────────────────────────
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions)); // Enable pre-flight across-the-board

// Explicit CORS headers safety net (ensures headers are present even on errors/404s)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept, Origin");
  }
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));


// ── Request logger (dev) ────────────────────────────────────────
if (process.env.NODE_ENV !== "production") {
  app.use((req, _res, next) => {
    logger.debug(`${req.method} ${req.originalUrl}`);
    next();
  });
}

// ══════════════════════════════════════════════════════════════
// CUSTOMER ROUTES
// ══════════════════════════════════════════════════════════════
app.use("/api/auth",       authRateLimit,    authRoutes);
app.use("/api/products",                     productRoutes);
app.use("/api/orders",                       orderRoutes);
app.use("/api/payment",    paymentRateLimit, paymentRoutes);
app.use("/api/payments",   paymentRateLimit, paymentRoutes);
app.use("/api/categories",                   categoryRoutes);
app.use("/api/users",                        userRoutes);
app.use("/api/reviews",                      reviewRoutes);
app.use("/api/contact",        contactRoutes);
app.use("/api/staff",          staffRoutes);
app.use("/api/notifications",  notificationRoutes);
app.use("/api/coupons",        couponRoutes);
app.use("/api/ai",             aiRoutes);

// ══════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ══════════════════════════════════════════════════════════════
app.use("/api/admin",              adminRoutes);
app.use("/api/admin/products",     adminProductRoutes);
app.use("/api/admin/orders",       adminOrderRoutes);
app.use("/api/admin/users",        adminUserRoutes);
app.use("/api/admin/dashboard",    adminDashboardRoutes);
app.use("/api/admin/payments",     adminPaymentRoutes);
app.use("/api/admin/reports",      adminReportRoutes);
app.use("/api/seller-plans",       sellerPlanRoutes);
app.use("/api/meetings",           meetingRoutes);
app.use("/api/videos",             videoRoutes);

// ── Static uploads ──────────────────────────────────────────────
app.use("/uploads", express.static("uploads"));

// ── Health check ────────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Tech & Electronic E-Commerce API is running 🚀",
    version: "2.0.0",
    environment: process.env.NODE_ENV || "development",
  });
});

// ── 404 handler ─────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "API endpoint not found" });
});

// ── Centralized error handler (MUST be last) ────────────────────
app.use(errorHandler);

// ══════════════════════════════════════════════════════════════
// START SERVER
// ══════════════════════════════════════════════════════════════
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, "0.0.0.0", () => {
      logger.info(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
    });
  } catch (error) {
    logger.error("Failed to start server", error.message);
    process.exit(1);
  }
};

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception thrown:", error);
});

startServer();
