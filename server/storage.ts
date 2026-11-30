import fs from "fs";
import path from "path";
import crypto from "crypto";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ENV } from "./_core/env";

function getS3Config() {
  const bucket = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET_NAME;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "us-east-1";
  const endpoint = process.env.AWS_S3_ENDPOINT;

  if (bucket && accessKeyId && secretAccessKey) {
    return {
      bucket,
      region,
      endpoint,
      client: new S3Client({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
        ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
      }),
    };
  }
  return null;
}

function getForgeConfig() {
  const forgeUrl = ENV.forgeApiUrl;
  const forgeKey = ENV.forgeApiKey;

  if (!forgeUrl || !forgeKey) {
    return null;
  }

  return { forgeUrl: forgeUrl.replace(/\/+$/, ""), forgeKey };
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

/**
 * Stores file data.
 * Priority:
 * 1. Direct AWS S3 / Cloudflare R2 if configured via AWS_S3_BUCKET & AWS credentials.
 * 2. Forge API presigned S3 PUT if configured.
 * 3. Local filesystem fallback (with serverless /tmp support).
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const key = appendHashSuffix(normalizeKey(relKey));

  let buffer: Buffer;
  if (typeof data === "string") {
    if (data.startsWith("data:") && data.includes(";base64,")) {
      const base64Data = data.split(";base64,")[1];
      buffer = Buffer.from(base64Data, "base64");
    } else {
      buffer = Buffer.from(data, "utf8");
    }
  } else {
    buffer = Buffer.from(data);
  }

  // 1. Direct AWS S3 storage
  const s3 = getS3Config();
  if (s3) {
    try {
      await s3.client.send(
        new PutObjectCommand({
          Bucket: s3.bucket,
          Key: key,
          Body: buffer,
          ContentType: contentType,
        })
      );
      const publicUrl = s3.endpoint
        ? `${s3.endpoint.replace(/\/+$/, "")}/${s3.bucket}/${key}`
        : `https://${s3.bucket}.s3.${s3.region}.amazonaws.com/${key}`;
      return { key, url: publicUrl };
    } catch (s3Err) {
      console.warn("[Storage] Direct S3 upload failed, checking fallbacks:", s3Err);
    }
  }

  // 2. Forge API presigned S3 storage
  const forgeConfig = getForgeConfig();
  if (forgeConfig) {
    try {
      const { forgeUrl, forgeKey } = forgeConfig;
      const presignUrl = new URL("v1/storage/presign/put", forgeUrl + "/");
      presignUrl.searchParams.set("path", key);

      const presignResp = await fetch(presignUrl, {
        headers: { Authorization: `Bearer ${forgeKey}` },
      });

      if (presignResp.ok) {
        const { url: s3Url } = (await presignResp.json()) as { url: string };
        if (s3Url) {
          const blob = new Blob([new Uint8Array(buffer)], { type: contentType });
          const uploadResp = await fetch(s3Url, {
            method: "PUT",
            headers: { "Content-Type": contentType },
            body: blob,
          });

          if (uploadResp.ok) {
            return { key, url: `/manus-storage/${key}` };
          }
        }
      }
    } catch (err) {
      console.warn("[Storage] Remote S3 upload fallback to local storage:", err);
    }
  }

  // 3. Local filesystem fallback (with serverless /tmp support)
  const filename = path.basename(key);
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const localDir = isServerless
    ? path.resolve(process.env.TMPDIR || "/tmp", "wardrobe")
    : path.resolve(process.cwd(), "client", "public", "wardrobe");

  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    const filePath = path.join(localDir, filename);
    fs.writeFileSync(filePath, buffer);
  } catch (fsErr) {
    console.warn("[Storage] Local filesystem write warning:", fsErr);
  }

  return { key, url: `/wardrobe/${filename}` };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  const s3 = getS3Config();
  if (s3) {
    const publicUrl = s3.endpoint
      ? `${s3.endpoint.replace(/\/+$/, "")}/${s3.bucket}/${key}`
      : `https://${s3.bucket}.s3.${s3.region}.amazonaws.com/${key}`;
    return { key, url: publicUrl };
  }

  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const localDir = isServerless
    ? path.resolve(process.env.TMPDIR || "/tmp", "wardrobe")
    : path.resolve(process.cwd(), "client", "public", "wardrobe");
  const filename = path.basename(key);
  if (fs.existsSync(path.join(localDir, filename))) {
    return { key, url: `/wardrobe/${filename}` };
  }
  return { key, url: `/manus-storage/${key}` };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  const key = normalizeKey(relKey);
  const s3 = getS3Config();
  if (s3) {
    try {
      return await getSignedUrl(
        s3.client,
        new GetObjectCommand({ Bucket: s3.bucket, Key: key }),
        { expiresIn: 3600 }
      );
    } catch {
      return s3.endpoint
        ? `${s3.endpoint.replace(/\/+$/, "")}/${s3.bucket}/${key}`
        : `https://${s3.bucket}.s3.${s3.region}.amazonaws.com/${key}`;
    }
  }

  const forgeConfig = getForgeConfig();
  if (forgeConfig) {
    try {
      const { forgeUrl, forgeKey } = forgeConfig;
      const getUrl = new URL("v1/storage/presign/get", forgeUrl + "/");
      getUrl.searchParams.set("path", key);

      const resp = await fetch(getUrl, {
        headers: { Authorization: `Bearer ${forgeKey}` },
      });

      if (resp.ok) {
        const { url } = (await resp.json()) as { url: string };
        if (url) return url;
      }
    } catch {}
  }

  const filename = path.basename(key);
  return `/wardrobe/${filename}`;
}
