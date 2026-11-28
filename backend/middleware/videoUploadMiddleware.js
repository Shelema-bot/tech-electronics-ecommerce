/**
 * videoUploadMiddleware.js
 * Handles promotional video + thumbnail uploads via Cloudinary.
 *
 * Key enforcement:
 *  - Videos   → tech-ecommerce/videos/           (resource_type: video)
 *  - Thumbs   → tech-ecommerce/video-thumbnails/ (resource_type: image)
 *  - Duration → capped at MAX_VIDEO_DURATION_SECONDS (90 s) using
 *               Cloudinary's trusted metadata — cannot be bypassed client-side.
 *
 * Uses memory storage + explicit Cloudinary upload so we can:
 *  a) Route each field to a different folder / resource_type.
 *  b) Read the actual duration from the Cloudinary result before saving.
 *  c) Destroy the just-uploaded video immediately if it exceeds the cap.
 */
import multer    from "multer";
import cloudinary from "../config/cloudinary.js";
import { Readable } from "stream";
import { MAX_VIDEO_DURATION_SECONDS } from "../models/PromotionalVideo.js";

const memStore = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (file.fieldname === "video") {
    if (file.mimetype.startsWith("video/")) cb(null, true);
    else cb(new Error("Only video files (MP4, WebM, MOV) are allowed"), false);
  } else if (file.fieldname === "thumbnail") {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed for thumbnails"), false);
  } else {
    cb(null, false);
  }
};

const multerUpload = multer({
  storage:    memStore,
  fileFilter,
  limits: { fileSize: 200 * 1024 * 1024, files: 2 }, // 200 MB
}).fields([
  { name: "video",     maxCount: 1 },
  { name: "thumbnail", maxCount: 1 },
]);

/** Upload a buffer to Cloudinary and return the full result object. */
const uploadBuffer = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    Readable.from(buffer).pipe(stream);
  });

/** Silently delete a Cloudinary asset — used to clean up an over-length video. */
const safeDestroy = async (publicId, resourceType = "video") => {
  if (!publicId) return;
  try { await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }); }
  catch (e) { console.warn("Cloudinary cleanup warning:", e.message); }
};

/**
 * Main middleware:
 *  1. Parse multipart with multer (memory).
 *  2. Upload video to Cloudinary and read actual duration from metadata.
 *  3. If duration > MAX_VIDEO_DURATION_SECONDS, destroy it immediately
 *     and return a 400 — cannot be bypassed from the frontend.
 *  4. Upload thumbnail (optional).
 *  5. Attach path / filename / duration onto each file object for the controller.
 */
const handleVideoUpload = async (req, res, next) => {
  multerUpload(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    const videoFile = req.files?.video?.[0];
    const thumbFile = req.files?.thumbnail?.[0];

    // ── Upload video to Cloudinary ────────────────────────────────
    if (videoFile) {
      let cloudResult;
      try {
        cloudResult = await uploadBuffer(videoFile.buffer, {
          folder:        "tech-ecommerce/videos",
          resource_type: "video",
          public_id:     `promo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          // Ask Cloudinary to include duration in the response
          eager_async:   false,
        });
      } catch (e) {
        console.error("Cloudinary video upload error:", e.message);
        return res.status(500).json({ success: false, message: "Failed to upload video to Cloudinary. Please try again." });
      }

      // ── Duration enforcement (backend-side, trusted Cloudinary metadata) ──
      const durationSeconds = Number(cloudResult.duration || 0);

      if (durationSeconds > MAX_VIDEO_DURATION_SECONDS) {
        // Delete the already-uploaded video before rejecting
        await safeDestroy(cloudResult.public_id, "video");
        const maxFmt = `${Math.floor(MAX_VIDEO_DURATION_SECONDS / 60)}:${String(MAX_VIDEO_DURATION_SECONDS % 60).padStart(2,"0")}`;
        const gotFmt = `${Math.floor(durationSeconds / 60)}:${String(Math.round(durationSeconds % 60)).padStart(2,"0")}`;
        return res.status(400).json({
          success: false,
          code:    "VIDEO_TOO_LONG",
          message: `Video duration must not exceed 1 minute and 30 seconds (${maxFmt}). Your video is ${gotFmt}.`,
          duration:    durationSeconds,
          maxDuration: MAX_VIDEO_DURATION_SECONDS,
        });
      }

      // Attach Cloudinary data onto the file object for the controller
      videoFile.path       = cloudResult.secure_url;    // HTTPS URL
      videoFile.filename   = cloudResult.public_id;     // public_id
      videoFile.duration   = durationSeconds;
      videoFile.format     = cloudResult.format || "mp4";
    }

    // ── Upload thumbnail (optional, non-blocking) ─────────────────
    if (thumbFile) {
      try {
        const result = await uploadBuffer(thumbFile.buffer, {
          folder:         "tech-ecommerce/video-thumbnails",
          resource_type:  "image",
          transformation: [{ width: 1280, height: 720, crop: "fill", quality: "auto" }],
        });
        thumbFile.path     = result.secure_url;
        thumbFile.filename = result.public_id;
      } catch (e) {
        console.warn("Cloudinary thumbnail upload warning:", e.message);
        // Thumbnail is optional — continue without it
        if (req.files?.thumbnail) delete req.files.thumbnail;
      }
    }

    next();
  });
};

export default handleVideoUpload;
