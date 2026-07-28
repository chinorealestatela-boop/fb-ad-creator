import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads", "marketplace");
const MAX_DIMENSION = 2048;

export interface StoredPhoto {
  url: string;
  width: number;
  height: number;
  bytes: number;
  hash: string;
}

export async function storeProductPhoto(productId: string, file: File): Promise<StoredPhoto> {
  const arrayBuffer = await file.arrayBuffer();
  const inputBuffer = Buffer.from(arrayBuffer);
  const hash = crypto.createHash("sha1").update(inputBuffer).digest("hex");

  const dir = path.join(UPLOAD_ROOT, productId);
  await mkdir(dir, { recursive: true });

  const image = sharp(inputBuffer).rotate();

  const processed = await image
    .resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });

  const filename = `${hash.slice(0, 16)}.jpg`;
  const filePath = path.join(dir, filename);
  await writeFile(filePath, processed.data);

  return {
    url: `/uploads/marketplace/${productId}/${filename}`,
    width: processed.info.width,
    height: processed.info.height,
    bytes: processed.info.size,
    hash,
  };
}
