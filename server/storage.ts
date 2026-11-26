import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ENV } from "./_core/env";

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
 * If Forge API is configured, uses Forge S3 presigned PUT.
 * Otherwise, falls back to local disk storage in client/public/wardrobe/
 * so uploads always succeed and persist seamlessly across development and local deployments.
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const key = appendHashSuffix(normalizeKey(relKey));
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
          const blob =
            typeof data === "string"
              ? new Blob([data], { type: contentType })
              : new Blob([data as any], { type: contentType });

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

  // Local filesystem fallback
  const filename = path.basename(key);
  const localDir = path.resolve(process.cwd(), "client", "public", "wardrobe");
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true });
  }

  const filePath = path.join(localDir, filename);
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

  fs.writeFileSync(filePath, buffer);
  return { key, url: `/wardrobe/${filename}` };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  const localDir = path.resolve(process.cwd(), "client", "public", "wardrobe");
  const filename = path.basename(key);
  if (fs.existsSync(path.join(localDir, filename))) {
    return { key, url: `/wardrobe/${filename}` };
  }
  return { key, url: `/manus-storage/${key}` };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  const forgeConfig = getForgeConfig();
  const key = normalizeKey(relKey);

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
