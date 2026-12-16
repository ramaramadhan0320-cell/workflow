import fs from "fs/promises";
import path from "path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const S3_BUCKET = process.env.S3_BUCKET || "";

function getS3Client(): S3Client | null {
  if (!S3_BUCKET || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    return null;
  }
  return new S3Client({
    region: process.env.S3_REGION || "ap-southeast-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    },
  });
}

function getLocalRoot(): string {
  return process.env.VERCEL ? path.join("/tmp", "storage-v2") : path.join(process.cwd(), "uploads", "storage-v2");
}

function safeLocalPath(key: string): string {
  const clean = key.replace(/^\/+/, "").replace(/\.\./g, "");
  return path.join(getLocalRoot(), clean);
}

export async function storagePut(key: string, body: Buffer | Uint8Array, contentType = "application/octet-stream"): Promise<string> {
  const s3 = getS3Client();
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: body, ContentType: contentType }));
    return key;
  }
  const dest = safeLocalPath(key);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, body);
  return key;
}

export async function storageGet(key: string): Promise<Buffer | null> {
  const s3 = getS3Client();
  if (s3) {
    try {
      const res = await s3.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }));
      const bytes = await res.Body?.transformToByteArray();
      return bytes ? Buffer.from(bytes) : null;
    } catch {
      return null;
    }
  }
  return fs.readFile(safeLocalPath(key)).catch(() => null);
}

export async function storageMove(fromKey: string, toKey: string): Promise<string> {
  const s3 = getS3Client();
  if (s3) {
    await s3.send(
      new CopyObjectCommand({
        Bucket: S3_BUCKET,
        CopySource: `${S3_BUCKET}/${fromKey}`,
        Key: toKey,
      })
    );
    await s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: fromKey }));
    return toKey;
  }
  const src = safeLocalPath(fromKey);
  const dst = safeLocalPath(toKey);
  await fs.mkdir(path.dirname(dst), { recursive: true });
  await fs.rename(src, dst).catch(async () => {
    const data = await fs.readFile(src).catch(() => null);
    if (data) {
      await fs.writeFile(dst, data);
      await fs.unlink(src).catch(() => {});
    }
  });
  return toKey;
}

export async function storageDelete(key: string): Promise<void> {
  const s3 = getS3Client();
  if (s3) {
    await s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key })).catch(() => {});
    return;
  }
  await fs.unlink(safeLocalPath(key)).catch(() => {});
}

export async function storageSignedUrl(key: string, expiresInSeconds = 300): Promise<string | null> {
  const s3 = getS3Client();
  if (!s3) return null;
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }), {
    expiresIn: expiresInSeconds,
  });
}
