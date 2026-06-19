import { Router, type IRouter } from "express";
import multer from "multer";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { google } from "googleapis";
import { Readable } from "node:stream";
import sharp from "sharp";
import { loadDbUser } from "../lib/auth";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});

const lessonVideoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 500 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("video/")) {
      cb(null, true);
      return;
    }
    cb(new Error("Only video files are allowed"));
  },
});

const handleLessonVideoUpload = (req: any, res: any, next: any) => {
  lessonVideoUpload.single("file")(req, res, (err: any) => {
    if (!err) {
      next();
      return;
    }

    const message =
      err?.message ||
      "Invalid lesson video upload. Please check file type/size.";
    res.status(400).json({ error: message });
  });
};

const normalizeEndpoint = (endpoint: string, region: string): string => {
  const normalized = endpoint.replace(/^https?:\/\//, "").replace(/\/$/, "");

  if (normalized === "digitaloceanspaces.com") {
    return `${region}.digitaloceanspaces.com`;
  }

  return normalized;
};

const createSpacesClient = (
  endpoint: string,
  region: string,
  accessKeyId: string,
  secretAccessKey: string,
) =>
  new S3Client({
    region,
    endpoint: `https://${endpoint}`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

const createYouTubeClient = () => {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.youtube({ version: "v3", auth: oauth2Client });
};

const parseObjectKey = (
  url: string,
  bucket: string,
  endpoint: string,
): string | null => {
  try {
    const parsedUrl = new URL(url);
    const host = parsedUrl.hostname;
    const pathname = parsedUrl.pathname.replace(/^\/+/, "");

    if (!pathname) {
      return null;
    }

    if (host === `${bucket}.${endpoint}`) {
      return pathname;
    }

    return pathname;
  } catch {
    return null;
  }
};

const parseYoutubeVideoId = (url: string): string | null => {
  try {
    const parsedUrl = new URL(url);
    const host = parsedUrl.hostname.toLowerCase();

    if (host.includes("youtu.be")) {
      const idFromPath = parsedUrl.pathname.replace(/^\/+/, "").split("/")[0];
      return idFromPath || null;
    }

    if (host.includes("youtube.com")) {
      const fromQuery = parsedUrl.searchParams.get("v");
      if (fromQuery) return fromQuery;

      const parts = parsedUrl.pathname.split("/").filter(Boolean);
      const embedIndex = parts.findIndex((part) => part === "embed");
      if (embedIndex >= 0 && parts[embedIndex + 1]) {
        return parts[embedIndex + 1];
      }
    }

    return null;
  } catch {
    return null;
  }
};

const sanitizeFileName = (fileName: string): string => {
  const normalized = fileName.trim().replace(/\s+/g, " ");
  const safe = normalized.replace(/[^a-zA-Z0-9._ -]/g, "_");
  return safe || "file.bin";
};

const MAX_THUMBNAIL_BYTES = 1024 * 1024;
const MAX_THUMBNAIL_DIMENSION = 1600;

type ProcessedThumbnail = {
  buffer: Buffer;
  mimeType: string;
  extension: string;
};

const processThumbnail = async (file: any): Promise<ProcessedThumbnail> => {
  const image = sharp(file.buffer, { failOn: "none" }).rotate();
  const metadata = await image.metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;

  const needsResize =
    width > MAX_THUMBNAIL_DIMENSION || height > MAX_THUMBNAIL_DIMENSION;
  const needsCompress = file.size > MAX_THUMBNAIL_BYTES || needsResize;

  if (!needsCompress) {
    const originalExt =
      (file.originalname || "jpg").split(".").pop()?.toLowerCase() || "jpg";
    return {
      buffer: file.buffer,
      mimeType: file.mimetype || "image/jpeg",
      extension: originalExt,
    };
  }

  let pipeline = image.resize({
    width: MAX_THUMBNAIL_DIMENSION,
    height: MAX_THUMBNAIL_DIMENSION,
    fit: "inside",
    withoutEnlargement: true,
  });

  if (file.mimetype === "image/png") {
    const buffer = await pipeline
      .png({ compressionLevel: 9, quality: 80, palette: true })
      .toBuffer();
    return { buffer, mimeType: "image/png", extension: "png" };
  }

  if (file.mimetype === "image/webp") {
    const buffer = await pipeline.webp({ quality: 80 }).toBuffer();
    return { buffer, mimeType: "image/webp", extension: "webp" };
  }

  const buffer = await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return { buffer, mimeType: "image/jpeg", extension: "jpg" };
};

router.post(
  "/uploads/lesson-video",
  loadDbUser,
  handleLessonVideoUpload,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "Video file is required" });
      return;
    }

    const youtube = createYouTubeClient();
    if (!youtube) {
      res.status(500).json({
        error:
          "YouTube configuration missing. Required env: YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN",
      });
      return;
    }

    const titleFromBody =
      typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const descriptionFromBody =
      typeof req.body?.description === "string"
        ? req.body.description.trim()
        : "";

    const videoTitle = titleFromBody || file.originalname || "Lesson video";
    const rawPrivacy = (process.env.YOUTUBE_VIDEO_PRIVACY_STATUS || "")
      .split("#")[0]
      .trim()
      .toLowerCase();
    const privacyStatus =
      rawPrivacy === "private" ||
      rawPrivacy === "public" ||
      rawPrivacy === "unlisted"
        ? rawPrivacy
        : "unlisted";

    let uploadResult: any;
    try {
      uploadResult = await youtube.videos.insert({
        part: ["snippet", "status"],
        requestBody: {
          snippet: {
            title: videoTitle,
            description: descriptionFromBody,
          },
          status: {
            privacyStatus,
          },
        },
        media: {
          mimeType: file.mimetype || "video/mp4",
          body: Readable.from(file.buffer),
        },
      });
    } catch (err: any) {
      const status = Number(err?.response?.status) || 500;
      const oauthError = err?.response?.data?.error;
      const oauthDescription = err?.response?.data?.error_description;
      const apiReason = err?.response?.data?.error?.errors?.[0]?.reason;
      const apiMessage = err?.response?.data?.error?.message;

      if (oauthError === "unauthorized_client") {
        res.status(500).json({
          error:
            "YouTube OAuth client is not authorized. Regenerate refresh token using the same YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET.",
          details: oauthDescription || "unauthorized_client",
        });
        return;
      }

      if (oauthError === "invalid_grant") {
        res.status(500).json({
          error:
            "YouTube refresh token is invalid or expired. Generate a new YOUTUBE_REFRESH_TOKEN with youtube.upload scope.",
          details: oauthDescription || "invalid_grant",
        });
        return;
      }

      if (apiReason === "youtubeSignupRequired") {
        res.status(500).json({
          error:
            "The Google account does not have an active YouTube channel. Open YouTube once with this account and complete channel setup.",
          details: apiMessage || apiReason,
        });
        return;
      }

      if (status === 403) {
        res.status(500).json({
          error:
            "YouTube upload forbidden. Confirm YouTube Data API v3 is enabled and OAuth consent/test-user settings are correct.",
          details: apiMessage || apiReason || "forbidden",
        });
        return;
      }

      res.status(500).json({
        error: "Failed to upload video to YouTube",
        details: apiMessage || oauthDescription || "unknown_error",
      });
      return;
    }

    const videoId = uploadResult.data.id;
    if (!videoId) {
      res.status(500).json({ error: "Failed to upload video to YouTube" });
      return;
    }

    res.status(201).json({
      videoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      title: videoTitle,
    });
  },
);

router.post(
  "/uploads/lesson-material",
  loadDbUser,
  upload.single("file"),
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "File is required" });
      return;
    }

    const endpointRaw = process.env.DO_SPACES_ENDPOINT;
    const region = process.env.DO_SPACES_REGION || "sgp1";
    const bucket = process.env.DO_SPACES_BUCKET;
    const accessKeyId = process.env.DO_SPACES_ACCESS_KEY_ID;
    const secretAccessKey = process.env.DO_SPACES_SECRET_ACCESS_KEY;

    if (!endpointRaw || !bucket || !accessKeyId || !secretAccessKey) {
      res.status(500).json({
        error:
          "Spaces configuration missing. Required env: DO_SPACES_ENDPOINT, DO_SPACES_BUCKET, DO_SPACES_ACCESS_KEY_ID, DO_SPACES_SECRET_ACCESS_KEY",
      });
      return;
    }

    const endpoint = normalizeEndpoint(endpointRaw, region);
    const originalName = sanitizeFileName(file.originalname || "file.bin");
    const key = `lesson-materials/${req.userId}/${crypto.randomUUID()}/${originalName}`;

    const client = createSpacesClient(
      endpoint,
      region,
      accessKeyId,
      secretAccessKey,
    );

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype || "application/octet-stream",
        ACL: "public-read",
      }),
    );

    const cdnBase = process.env.DO_SPACES_CDN_BASE_URL?.replace(/\/$/, "");
    const url = cdnBase
      ? `${cdnBase}/${key}`
      : `https://${bucket}.${endpoint}/${key}`;

    res.status(201).json({
      url,
      key,
      size: file.size,
      name: file.originalname,
      contentType: file.mimetype,
    });
  },
);

router.delete(
  "/uploads/lesson-video",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { url } = req.body ?? {};
    if (!url || typeof url !== "string") {
      res.status(400).json({ error: "Video URL is required" });
      return;
    }

    const videoId = parseYoutubeVideoId(url);
    if (!videoId) {
      res.status(400).json({ error: "Invalid YouTube video URL" });
      return;
    }

    const youtube = createYouTubeClient();
    if (!youtube) {
      res.status(500).json({
        error:
          "YouTube configuration missing. Required env: YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN",
      });
      return;
    }

    try {
      await youtube.videos.delete({ id: videoId });
      res.sendStatus(204);
      return;
    } catch (err: any) {
      const status = Number(err?.response?.status) || 500;
      const oauthError = err?.response?.data?.error;
      const oauthDescription = err?.response?.data?.error_description;
      const apiReason = err?.response?.data?.error?.errors?.[0]?.reason;
      const apiMessage = err?.response?.data?.error?.message;

      if (oauthError === "unauthorized_client") {
        res.status(500).json({
          error:
            "YouTube OAuth client is not authorized. Regenerate refresh token using the same YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET.",
          details: oauthDescription || "unauthorized_client",
        });
        return;
      }

      if (oauthError === "invalid_grant") {
        res.status(500).json({
          error:
            "YouTube refresh token is invalid or expired. Generate a new YOUTUBE_REFRESH_TOKEN with youtube.upload and youtube.force-ssl scopes.",
          details: oauthDescription || "invalid_grant",
        });
        return;
      }

      if (apiReason === "insufficientPermissions") {
        res.status(500).json({
          error:
            "YouTube delete requires broader OAuth scope. Regenerate YOUTUBE_REFRESH_TOKEN with scopes: https://www.googleapis.com/auth/youtube.upload and https://www.googleapis.com/auth/youtube.force-ssl.",
          details: apiMessage || apiReason,
        });
        return;
      }

      if (status === 403) {
        let authenticatedChannelId: string | undefined;
        let authenticatedChannelTitle: string | undefined;
        let videoOwnerChannelId: string | undefined;
        let videoOwnerChannelTitle: string | undefined;

        try {
          const [mineResponse, videoResponse] = await Promise.all([
            youtube.channels.list({
              part: ["id", "snippet"],
              mine: true,
              maxResults: 1,
            }),
            youtube.videos.list({
              part: ["snippet"],
              id: [videoId],
              maxResults: 1,
            }),
          ]);

          authenticatedChannelId = mineResponse.data.items?.[0]?.id || undefined;
          authenticatedChannelTitle =
            mineResponse.data.items?.[0]?.snippet?.title || undefined;
          videoOwnerChannelId =
            videoResponse.data.items?.[0]?.snippet?.channelId || undefined;
          videoOwnerChannelTitle =
            videoResponse.data.items?.[0]?.snippet?.channelTitle || undefined;
        } catch {
          // Keep original error flow when diagnostics cannot be fetched.
        }

        res.status(500).json({
          error:
            "YouTube delete forbidden. Confirm the video belongs to the same authenticated channel and token has delete-capable scope.",
          details: apiMessage || apiReason || "forbidden",
          diagnostic: {
            authenticatedChannelId,
            authenticatedChannelTitle,
            videoOwnerChannelId,
            videoOwnerChannelTitle,
            matches:
              !!authenticatedChannelId &&
              !!videoOwnerChannelId &&
              authenticatedChannelId === videoOwnerChannelId,
          },
        });
        return;
      }

      res.status(500).json({
        error: "Failed to delete video from YouTube",
        details: apiMessage || oauthDescription || "unknown_error",
      });
      return;
    }
  },
);

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

router.post(
  "/uploads/thumbnail",
  loadDbUser,
  imageUpload.single("file"),
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "Image file is required" });
      return;
    }

    const endpointRaw = process.env.DO_SPACES_ENDPOINT;
    const region = process.env.DO_SPACES_REGION || "sgp1";
    const bucket = process.env.DO_SPACES_BUCKET;
    const accessKeyId = process.env.DO_SPACES_ACCESS_KEY_ID;
    const secretAccessKey = process.env.DO_SPACES_SECRET_ACCESS_KEY;

    if (!endpointRaw || !bucket || !accessKeyId || !secretAccessKey) {
      res.status(500).json({ error: "Spaces configuration missing" });
      return;
    }

    const endpoint = normalizeEndpoint(endpointRaw, region);
    const processed = await processThumbnail(file);
    const key = `thumbnails/${req.userId}/${crypto.randomUUID()}.${processed.extension}`;

    const client = createSpacesClient(
      endpoint,
      region,
      accessKeyId,
      secretAccessKey,
    );

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: processed.buffer,
        ContentType: processed.mimeType,
        ACL: "public-read",
      }),
    );

    const cdnBase = process.env.DO_SPACES_CDN_BASE_URL?.replace(/\/$/, "");
    const url = cdnBase
      ? `${cdnBase}/${key}`
      : `https://${bucket}.${endpoint}/${key}`;

    res.status(201).json({ url, key });
  },
);

router.delete(
  "/uploads/lesson-material",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { url } = req.body ?? {};
    if (!url || typeof url !== "string") {
      res.status(400).json({ error: "Material URL is required" });
      return;
    }

    const endpointRaw = process.env.DO_SPACES_ENDPOINT;
    const region = process.env.DO_SPACES_REGION || "sgp1";
    const bucket = process.env.DO_SPACES_BUCKET;
    const accessKeyId = process.env.DO_SPACES_ACCESS_KEY_ID;
    const secretAccessKey = process.env.DO_SPACES_SECRET_ACCESS_KEY;

    if (!endpointRaw || !bucket || !accessKeyId || !secretAccessKey) {
      res.status(500).json({
        error:
          "Spaces configuration missing. Required env: DO_SPACES_ENDPOINT, DO_SPACES_BUCKET, DO_SPACES_ACCESS_KEY_ID, DO_SPACES_SECRET_ACCESS_KEY",
      });
      return;
    }

    const endpoint = normalizeEndpoint(endpointRaw, region);
    const key = parseObjectKey(url, bucket, endpoint);

    if (!key) {
      res.status(400).json({ error: "Invalid material URL" });
      return;
    }

    const allowedPrefix = `lesson-materials/${req.userId}/`;
    const isLessonMaterialKey = key.startsWith("lesson-materials/");
    const isAllowedForRole =
      role === "admin" ? isLessonMaterialKey : key.startsWith(allowedPrefix);

    if (!isAllowedForRole) {
      res.status(403).json({ error: "Forbidden: invalid material ownership" });
      return;
    }

    const client = createSpacesClient(
      endpoint,
      region,
      accessKeyId,
      secretAccessKey,
    );

    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    res.sendStatus(204);
  },
);

export default router;
