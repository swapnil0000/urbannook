// Review photos: kept in memory and passed straight to S3. Shared by the v1 and
// v2 review routes so both have the same limits.
import multer from "multer";

export const reviewImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max per file
  fileFilter: (_, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed"), false);
  },
});
