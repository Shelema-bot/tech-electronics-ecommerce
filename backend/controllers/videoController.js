import PromotionalVideo, { MAX_VIDEO_DURATION_SECONDS } from "../models/PromotionalVideo.js";
import cloudinary       from "../config/cloudinary.js";
import asyncHandler     from "../utils/asyncHandler.js";
import { isShelema, normalizeRole } from "../middleware/roleMiddleware.js";

// ── helpers ──────────────────────────────────────────────────────────────────
const isAdmin = (user) =>
  isShelema(user) ||
  ["SuperAdmin", "Admin", "InventoryManager"].includes(normalizeRole(user?.role, user));

const safeDelete = async (publicId, resourceType = "image") => {
  if (!publicId) return;
  try { await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }); }
  catch (e) { console.warn("Cloudinary delete warning:", e.message); }
};

// ═══════════════════════════════════════════════════════════════════════
// PUBLIC — GET published + approved + active videos
// GET /api/videos
// ═══════════════════════════════════════════════════════════════════════
export const getPublicVideos = asyncHandler(async (req, res) => {
  const { category, subcategory, featured, page = 1, limit = 12 } = req.query;
  const filter = PromotionalVideo.publicFilter();

  if (category)    filter.category    = { $regex: new RegExp(category, "i") };
  if (subcategory) filter.subcategory = { $regex: new RegExp(subcategory, "i") };
  if (featured === "true") filter.isFeatured = true;

  const skip  = (Number(page) - 1) * Number(limit);
  const [videos, total] = await Promise.all([
    PromotionalVideo.find(filter)
      .populate("relatedProduct", "name price images category subcategory")
      .populate("uploadedBy",    "name")
      .sort({ isFeatured: -1, displayOrder: 1, createdAt: -1 })
      .skip(skip).limit(Number(limit)),
    PromotionalVideo.countDocuments(filter),
  ]);

  res.json({ success: true, videos, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// ═══════════════════════════════════════════════════════════════════════
// PUBLIC — GET featured video for homepage
// GET /api/videos/featured
// ═══════════════════════════════════════════════════════════════════════
export const getFeaturedVideo = asyncHandler(async (_req, res) => {
  const filter = { ...PromotionalVideo.publicFilter(), isFeatured: true };
  const video  = await PromotionalVideo.findOne(filter)
    .populate("relatedProduct", "name price images category subcategory")
    .sort({ displayOrder: 1, createdAt: -1 });
  res.json({ success: true, video: video || null });
});

// ═══════════════════════════════════════════════════════════════════════
// PUBLIC — GET video for a specific subcategory
// GET /api/videos/subcategory/:category/:subcategory
// Returns the single published+approved video for that subcategory.
// ═══════════════════════════════════════════════════════════════════════
export const getSubcategoryVideo = asyncHandler(async (req, res) => {
  const { category, subcategory } = req.params;

  const filter = {
    ...PromotionalVideo.publicFilter(),
    category:    { $regex: new RegExp(`^${category.trim()}$`,    "i") },
    subcategory: { $regex: new RegExp(`^${subcategory.trim()}$`, "i") },
  };

  const video = await PromotionalVideo.findOne(filter)
    .populate("relatedProduct", "name price images category subcategory")
    .sort({ displayOrder: 1, createdAt: -1 });

  res.json({ success: true, video: video || null });
});

// ═══════════════════════════════════════════════════════════════════════
// PUBLIC — GET all subcategory videos as a map
// GET /api/videos/by-subcategory
// Returns { map: { "Laptops|Dell": video, ... } }
// ═══════════════════════════════════════════════════════════════════════
export const getVideosBySubcategory = asyncHandler(async (_req, res) => {
  const filter = PromotionalVideo.publicFilter();
  filter.subcategory = { $ne: "" };

  const videos = await PromotionalVideo.find(filter)
    .populate("relatedProduct", "name price images")
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();

  // Build map — first video per category|subcategory key wins
  const map = {};
  for (const v of videos) {
    const key = `${v.category}|${v.subcategory}`;
    if (!map[key]) map[key] = v;
  }

  res.json({ success: true, map, videos });
});

// ═══════════════════════════════════════════════════════════════════════
// PUBLIC — GET single video (published only unless staff)
// GET /api/videos/:id
// ═══════════════════════════════════════════════════════════════════════
export const getVideoById = asyncHandler(async (req, res) => {
  const video = await PromotionalVideo.findById(req.params.id)
    .populate("relatedProduct", "name price images category subcategory")
    .populate("uploadedBy",   "name email role")
    .populate("approvedBy",   "name");

  if (!video) return res.status(404).json({ success: false, message: "Video not found" });

  const isStaff = req.user && isAdmin(req.user);
  const isOwner = req.user && video.uploadedBy?._id?.toString() === req.user._id.toString();

  if (!isStaff && !isOwner) {
    const now = new Date();
    const ok  = video.isPublished && video.approvalStatus === "approved" &&
                (!video.startDate || now >= video.startDate) &&
                (!video.endDate   || now <= video.endDate);
    if (!ok) return res.status(404).json({ success: false, message: "Video not found" });
  }

  if (!req.user || (!isStaff && !isOwner)) {
    video.views = (video.views || 0) + 1;
    await video.save();
  }

  res.json({ success: true, video });
});

// ═══════════════════════════════════════════════════════════════════════
// ADMIN — GET all videos (management view)
// GET /api/videos/admin/all
// ═══════════════════════════════════════════════════════════════════════
export const getAllVideosAdmin = asyncHandler(async (req, res) => {
  const { status, approval, category, subcategory, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (status   === "published")   filter.isPublished    = true;
  if (status   === "unpublished") filter.isPublished    = false;
  if (approval === "pending")     filter.approvalStatus = "pending";
  if (approval === "approved")    filter.approvalStatus = "approved";
  if (approval === "rejected")    filter.approvalStatus = "rejected";
  if (category)    filter.category    = { $regex: new RegExp(category, "i") };
  if (subcategory) filter.subcategory = { $regex: new RegExp(subcategory, "i") };

  if (!isAdmin(req.user)) {
    filter.uploadedBy = req.user._id;
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [videos, total] = await Promise.all([
    PromotionalVideo.find(filter)
      .populate("uploadedBy",    "name email role")
      .populate("approvedBy",    "name")
      .populate("relatedProduct","name price")
      .sort({ createdAt: -1 })
      .skip(skip).limit(Number(limit)),
    PromotionalVideo.countDocuments(filter),
  ]);

  res.json({ success: true, videos, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// ═══════════════════════════════════════════════════════════════════════
// UPLOAD a new promotional video
// POST /api/videos
// ═══════════════════════════════════════════════════════════════════════
export const createVideo = asyncHandler(async (req, res) => {
  const videoFile = req.files?.video?.[0];
  const thumbFile = req.files?.thumbnail?.[0];

  if (!videoFile) {
    return res.status(400).json({ success: false, message: "Video file is required" });
  }

  // Duration is already enforced by videoUploadMiddleware (90 s cap).
  // Double-check here as a belt-and-suspenders guard.
  const duration = Number(videoFile.duration || 0);
  if (duration > MAX_VIDEO_DURATION_SECONDS) {
    await safeDelete(videoFile.filename, "video");
    return res.status(400).json({
      success: false,
      code:    "VIDEO_TOO_LONG",
      message: `Video duration must not exceed 1 minute and 30 seconds. Your video is ${Math.round(duration)}s.`,
    });
  }

  const {
    title, description, category, subcategory, relatedProduct,
    buttonText, buttonLink, startDate, endDate, isFeatured, tags,
    displayOrder,
  } = req.body;

  if (!title) return res.status(400).json({ success: false, message: "Title is required" });

  // ── Prevent duplicate active subcategory video ──────────────────────
  // Rule: only one PUBLISHED + APPROVED video per category/subcategory pair.
  if (subcategory && category) {
    const existing = await PromotionalVideo.findOne({
      category:       { $regex: new RegExp(`^${category.trim()}$`,    "i") },
      subcategory:    { $regex: new RegExp(`^${subcategory.trim()}$`, "i") },
      isPublished:    true,
      approvalStatus: "approved",
    });
    if (existing) {
      // Don't block upload — but warn and default to unpublished so admin can review
      req.body.isPublished = "false";
      req.body._duplicateWarning = `A published video for ${category} › ${subcategory} already exists. This video has been saved as unpublished. Update or delete the existing one first.`;
    }
  }

  const uploaderIsAdmin = isAdmin(req.user);
  const approvalStatus  = uploaderIsAdmin ? "approved" : "pending";
  const isPublished     = uploaderIsAdmin
    ? (req.body.isPublished === "true" || req.body.isPublished === true)
    : false;

  const video = await PromotionalVideo.create({
    title,
    description:         description         || "",
    videoUrl:            videoFile.path,
    cloudinaryPublicId:  videoFile.filename,
    videoFormat:         videoFile.format    || (videoFile.mimetype?.includes("webm") ? "webm" : "mp4"),
    duration,
    thumbnailUrl:        thumbFile?.path     || "",
    thumbnailPublicId:   thumbFile?.filename || "",
    category:            category            || "",
    subcategory:         subcategory         || "",
    relatedProduct:      relatedProduct      || null,
    buttonText:          buttonText          || "Shop Now",
    buttonLink:          buttonLink          || (category && subcategory
                           ? `/products?category=${encodeURIComponent(category)}&subcategory=${encodeURIComponent(subcategory)}`
                           : category ? `/products?category=${encodeURIComponent(category)}` : ""),
    startDate:           startDate ? new Date(startDate) : null,
    endDate:             endDate   ? new Date(endDate)   : null,
    isFeatured:          isFeatured === "true" || isFeatured === true,
    isPublished,
    approvalStatus,
    approvedBy:          uploaderIsAdmin ? req.user._id : null,
    approvedAt:          uploaderIsAdmin ? new Date()   : null,
    uploadedBy:          req.user._id,
    displayOrder:        Number(displayOrder || 0),
    tags:                tags ? (Array.isArray(tags) ? tags : tags.split(",").map(t => t.trim())) : [],
  });

  await video.populate("uploadedBy", "name email");
  res.status(201).json({
    success: true,
    message: req.body._duplicateWarning || "Video uploaded successfully",
    warning: req.body._duplicateWarning || null,
    video,
  });
});

// ═══════════════════════════════════════════════════════════════════════
// UPDATE video metadata
// PUT /api/videos/:id
// ═══════════════════════════════════════════════════════════════════════
export const updateVideo = asyncHandler(async (req, res) => {
  const video = await PromotionalVideo.findById(req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "Video not found" });

  const isOwner    = video.uploadedBy.toString() === req.user._id.toString();
  const userIsAdmin = isAdmin(req.user);

  if (!isOwner && !userIsAdmin) {
    return res.status(403).json({ success: false, message: "Not authorized to edit this video" });
  }

  // Handle replacement video upload
  const newVideoFile = req.files?.video?.[0];
  if (newVideoFile) {
    const duration = Number(newVideoFile.duration || 0);
    if (duration > MAX_VIDEO_DURATION_SECONDS) {
      await safeDelete(newVideoFile.filename, "video");
      return res.status(400).json({
        success: false,
        code:    "VIDEO_TOO_LONG",
        message: `Video duration must not exceed 1 minute and 30 seconds. Your video is ${Math.round(duration)}s.`,
      });
    }
    // Delete old Cloudinary video
    safeDelete(video.cloudinaryPublicId, "video");
    video.videoUrl           = newVideoFile.path;
    video.cloudinaryPublicId = newVideoFile.filename;
    video.duration           = duration;
    video.videoFormat        = newVideoFile.format || "mp4";
  }

  // Handle new thumbnail upload
  const thumbFile = req.files?.thumbnail?.[0];
  if (thumbFile) {
    safeDelete(video.thumbnailPublicId, "image");
    video.thumbnailUrl      = thumbFile.path;
    video.thumbnailPublicId = thumbFile.filename;
  }

  // Update metadata fields
  const fields = ["title","description","category","subcategory","relatedProduct",
                  "buttonText","buttonLink","displayOrder","tags"];
  fields.forEach(f => { if (req.body[f] !== undefined) video[f] = req.body[f]; });

  if (req.body.startDate !== undefined) video.startDate = req.body.startDate ? new Date(req.body.startDate) : null;
  if (req.body.endDate   !== undefined) video.endDate   = req.body.endDate   ? new Date(req.body.endDate)   : null;

  if (userIsAdmin) {
    if (req.body.isFeatured  !== undefined) video.isFeatured  = req.body.isFeatured === "true"  || req.body.isFeatured === true;
    if (req.body.isPublished !== undefined) video.isPublished = req.body.isPublished === "true" || req.body.isPublished === true;
  }

  await video.save();
  res.json({ success: true, message: "Video updated", video });
});

// ═══════════════════════════════════════════════════════════════════════
// DELETE video (admin or owner)
// DELETE /api/videos/:id
// ═══════════════════════════════════════════════════════════════════════
export const deleteVideo = asyncHandler(async (req, res) => {
  const video = await PromotionalVideo.findById(req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "Video not found" });

  const isOwner    = video.uploadedBy.toString() === req.user._id.toString();
  const userIsAdmin = isAdmin(req.user);
  if (!isOwner && !userIsAdmin) {
    return res.status(403).json({ success: false, message: "Not authorized to delete this video" });
  }

  await safeDelete(video.cloudinaryPublicId, "video");
  await safeDelete(video.thumbnailPublicId,  "image");
  await video.deleteOne();
  res.json({ success: true, message: "Video deleted successfully" });
});

// ═══════════════════════════════════════════════════════════════════════
// APPROVE video (admin only)
// PATCH /api/videos/:id/approve
// ═══════════════════════════════════════════════════════════════════════
export const approveVideo = asyncHandler(async (req, res) => {
  const video = await PromotionalVideo.findById(req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "Video not found" });
  if (!isAdmin(req.user)) return res.status(403).json({ success: false, message: "Admin access required" });

  video.approvalStatus = "approved";
  video.approvedBy     = req.user._id;
  video.approvedAt     = new Date();
  video.approvalNote   = req.body.note || "";
  await video.save();
  res.json({ success: true, message: "Video approved", video });
});

// ═══════════════════════════════════════════════════════════════════════
// REJECT video (admin only)
// PATCH /api/videos/:id/reject
// ═══════════════════════════════════════════════════════════════════════
export const rejectVideo = asyncHandler(async (req, res) => {
  if (!req.body.reason?.trim()) {
    return res.status(400).json({ success: false, message: "Rejection reason is required" });
  }
  const video = await PromotionalVideo.findById(req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "Video not found" });
  if (!isAdmin(req.user)) return res.status(403).json({ success: false, message: "Admin access required" });

  video.approvalStatus = "rejected";
  video.approvalNote   = req.body.reason.trim();
  await video.save();
  res.json({ success: true, message: "Video rejected", video });
});

// ═══════════════════════════════════════════════════════════════════════
// TOGGLE publish status (admin only)
// PATCH /api/videos/:id/status
// ═══════════════════════════════════════════════════════════════════════
export const toggleStatus = asyncHandler(async (req, res) => {
  const video = await PromotionalVideo.findById(req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "Video not found" });
  if (!isAdmin(req.user)) return res.status(403).json({ success: false, message: "Admin access required" });

  const newPublished = req.body.isPublished !== undefined
    ? (req.body.isPublished === true || req.body.isPublished === "true")
    : !video.isPublished;

  // Guard: if publishing, check for duplicate active subcategory video
  if (newPublished && video.subcategory && video.category) {
    const existing = await PromotionalVideo.findOne({
      _id:            { $ne: video._id },
      category:       { $regex: new RegExp(`^${video.category.trim()}$`,    "i") },
      subcategory:    { $regex: new RegExp(`^${video.subcategory.trim()}$`, "i") },
      isPublished:    true,
      approvalStatus: "approved",
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        code:    "DUPLICATE_SUBCATEGORY_VIDEO",
        message: `A published video for ${video.category} › ${video.subcategory} already exists (ID: ${existing._id}). Unpublish it first.`,
        existingId: existing._id,
      });
    }
  }

  video.isPublished = newPublished;
  await video.save();
  res.json({ success: true, message: `Video ${video.isPublished ? "published" : "unpublished"}`, video });
});

// ═══════════════════════════════════════════════════════════════════════
// TOGGLE featured (admin only)
// PATCH /api/videos/:id/featured
// ═══════════════════════════════════════════════════════════════════════
export const toggleFeatured = asyncHandler(async (req, res) => {
  const video = await PromotionalVideo.findById(req.params.id);
  if (!video) return res.status(404).json({ success: false, message: "Video not found" });
  if (!isAdmin(req.user)) return res.status(403).json({ success: false, message: "Admin access required" });

  if (req.body.isFeatured === true || req.body.isFeatured === "true") {
    await PromotionalVideo.updateMany({ _id: { $ne: video._id } }, { isFeatured: false });
    video.isFeatured = true;
  } else {
    video.isFeatured = false;
  }
  await video.save();
  res.json({ success: true, message: `Video ${video.isFeatured ? "featured" : "unfeatured"}`, video });
});

// ═══════════════════════════════════════════════════════════════════════
// ADMIN STATS
// GET /api/videos/admin/stats
// ═══════════════════════════════════════════════════════════════════════
export const getVideoStats = asyncHandler(async (_req, res) => {
  const [total, published, pending, featured, expired] = await Promise.all([
    PromotionalVideo.countDocuments(),
    PromotionalVideo.countDocuments({ isPublished: true, approvalStatus: "approved" }),
    PromotionalVideo.countDocuments({ approvalStatus: "pending" }),
    PromotionalVideo.countDocuments({ isFeatured: true }),
    PromotionalVideo.countDocuments({ endDate: { $lt: new Date(), $ne: null } }),
  ]);
  res.json({ success: true, stats: { total, published, pending, featured, expired, maxDuration: MAX_VIDEO_DURATION_SECONDS } });
});
