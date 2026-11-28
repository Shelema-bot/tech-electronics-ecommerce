import express from "express";
import protect from "../middleware/authMiddleware.js";
import { anyStaff } from "../middleware/roleMiddleware.js";
import handleVideoUpload from "../middleware/videoUploadMiddleware.js";
import {
  getPublicVideos, getFeaturedVideo, getVideoById,
  getSubcategoryVideo, getVideosBySubcategory,
  getAllVideosAdmin, createVideo, updateVideo, deleteVideo,
  approveVideo, rejectVideo, toggleStatus, toggleFeatured,
  getVideoStats,
} from "../controllers/videoController.js";

const router = express.Router();

// ── Public routes — MUST come before /:id ────────────────────
router.get("/featured",                                  getFeaturedVideo);
router.get("/by-subcategory",                            getVideosBySubcategory);
router.get("/subcategory/:category/:subcategory",        getSubcategoryVideo);
router.get("/",                                          getPublicVideos);

// ── Admin management (before /:id) ───────────────────────────
router.get("/admin/all",   protect, anyStaff, getAllVideosAdmin);
router.get("/admin/stats", protect, anyStaff, getVideoStats);

// ── Upload ───────────────────────────────────────────────────
router.post("/", protect, anyStaff, handleVideoUpload, createVideo);

// ── Single video ─────────────────────────────────────────────
router.get("/:id",             getVideoById);
router.put("/:id",             protect, anyStaff, handleVideoUpload, updateVideo);
router.delete("/:id",          protect, anyStaff, deleteVideo);
router.patch("/:id/approve",   protect, anyStaff, approveVideo);
router.patch("/:id/reject",    protect, anyStaff, rejectVideo);
router.patch("/:id/status",    protect, anyStaff, toggleStatus);
router.patch("/:id/featured",  protect, anyStaff, toggleFeatured);

export default router;
