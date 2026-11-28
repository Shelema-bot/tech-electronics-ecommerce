import mongoose from "mongoose";

/**
 * PromotionalVideo
 * Stores Cloudinary-hosted promotional videos with scheduling,
 * category/product links, and admin-approval workflow.
 */
const promotionalVideoSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    // ── Cloudinary video ───────────────────────────────────────
    videoUrl:            { type: String, required: true },
    cloudinaryPublicId:  { type: String, required: true },
    videoFormat:         { type: String, default: "mp4" },   // mp4 | webm
    duration:            { type: Number, default: 0 },        // seconds — capped at MAX_DURATION

    // ── Cloudinary thumbnail ───────────────────────────────────
    thumbnailUrl:        { type: String, default: "" },
    thumbnailPublicId:   { type: String, default: "" },

    // ── Category / product links ───────────────────────────────
    category:    { type: String, default: "" },
    subcategory: { type: String, default: "" },
    relatedProduct: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },

    // ── Promotional CTA ────────────────────────────────────────
    buttonText: { type: String, default: "Shop Now" },
    buttonLink: { type: String, default: "" },  // e.g. /products?category=Laptops

    // ── Scheduling ─────────────────────────────────────────────
    startDate: { type: Date, default: null },  // null = active immediately
    endDate:   { type: Date, default: null },  // null = no expiry

    // ── Status ─────────────────────────────────────────────────
    isFeatured:  { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },

    // Approval workflow for staff-submitted videos
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    approvalNote:  { type: String, default: "" },
    approvedBy:    { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt:    { type: Date, default: null },

    // ── Ownership ──────────────────────────────────────────────
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    displayOrder: { type: Number, default: 0 },
    tags:         [String],
    views:        { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ── Maximum allowed video duration ───────────────────────────
export const MAX_VIDEO_DURATION_SECONDS = 90; // 1 min 30 sec

// Indexes for efficient public queries
promotionalVideoSchema.index({ isPublished: 1, approvalStatus: 1, startDate: 1, endDate: 1 });
promotionalVideoSchema.index({ isFeatured: 1, isPublished: 1 });
promotionalVideoSchema.index({ category: 1 });
promotionalVideoSchema.index({ subcategory: 1 });
promotionalVideoSchema.index({ category: 1, subcategory: 1 });
promotionalVideoSchema.index({ displayOrder: 1, createdAt: -1 });

/**
 * Virtual: isActive — true if the video is within its scheduled window
 */
promotionalVideoSchema.virtual("isActive").get(function () {
  const now = new Date();
  const afterStart = !this.startDate || now >= this.startDate;
  const beforeEnd  = !this.endDate   || now <= this.endDate;
  return afterStart && beforeEnd;
});

/**
 * Static helper: build the public filter
 * published + approved + currently within schedule
 */
promotionalVideoSchema.statics.publicFilter = function () {
  const now = new Date();
  return {
    isPublished:    true,
    approvalStatus: "approved",
    $or: [{ startDate: null }, { startDate: { $lte: now } }],
    $and: [
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ],
  };
};

export default mongoose.model("PromotionalVideo", promotionalVideoSchema);
