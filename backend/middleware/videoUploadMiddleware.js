/**
 * videoUploadMiddleware.js
 * Handles promotional video + thumbnail uploads via Cloudinary.
 * Videos   → tech-ecommerce/videos/      (resource_type: video)
 * Thumbnails → tech-ecommerce/video-thumbnails/ (resource_type: image)
 *
 * Uses memory storage + explicit Cloudinary upload so we can route
 * each field to a different folder / resource_type in one request.
 */
import multer    from "multer";
import cloudinary from "../config/cloudinary.js";
import { Readable } from "stream";

const memStore = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (file.fieldname === "video") {
    if (file.mimetype.startsWith("video/")) cb(null, true);
    else cb(new Error("Only video files (MP4, WebM, MOV) are allowed for the video field"), false);
  } else if (file.fieldname === "thumbnail") {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed for the thumbnail field"), false);
  } else {
    cb(null, false);
  }
};

const multerUpload = multer({
  storage: memStore,
  fileFilter,
  limits: { fileSize: 200 * 1024 * 1024, files: 2 },
}).fields([
  { name: "video",     maxCount: 1 },
  { name: "thumbnail", maxCount: 1 },
]);

/** Upload a buffer to Cloudinary, returning { secure_url, public_id } */
const uploadBuffer = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    Readable.from(buffer).pipe(stream);
  });

/**
 * Main middleware:
 * 1. Parse multipart with multer (memory)
 * 2. Upload video buffer to Cloudinary resource_type:video
 * 3. Upload thumbnail buffer to Cloudinary resource_type:image
 * 4. Attach results as req.cloudinaryVideo and req.cloudinaryThumb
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

    // ── Upload video ────────────────────────────────────────────
    if (videoFile) {
      try {
        const result = await uploadBuffer(videoFile.buffer, {
          folder:        "tech-ecommerce/videos",
          resource_type: "video",
          public_id:     `promo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          transformation: [{ quality: "auto", fetch_format: "auto" }],
        });
        // Mimic multer-storage-cloudinary shape (path = secure_url, filename = public_id)
        videoFile.path     = result.secure_url;
        videoFile.filename = result.public_id;
        videoFile.duration = result.duration || 0;
      } catch (e) {
        console.error("Cloudinary video upload error:", e.message);
        return res.status(500).json({ success: false, message: "Failed to upload video to Cloudinary" });
      }
    }

    // ── Upload thumbnail ────────────────────────────────────────
    if (thumbFile) {
      try {
        const result = await uploadBuffer(thumbFile.buffer, {
          folder:        "tech-ecommerce/video-thumbnails",
          resource_type: "image",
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
