import { z } from "zod";

// NEXT_PUBLIC_ values are included in the browser code, so this key is public.
const IMGBB_API_KEY = process.env.NEXT_PUBLIC_IMAGE_BB_API_KEY;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const imgbbResponseSchema = z.object({
  data: z.object({ url: z.url({ protocol: /^https$/ }) }),
});

// Returns a message when the chosen file cannot be used, otherwise null.
export function getImageFileError(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "The image must be 5 MB or smaller.";
  return null;
}

// Uploads one image to ImgBB and returns its public URL.
export async function uploadImage(file: File): Promise<string> {
  if (!IMGBB_API_KEY) throw new Error("NEXT_PUBLIC_IMAGE_BB_API_KEY is not set");

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
    { method: "POST", body: formData },
  );
  if (!response.ok) throw new Error(`Image upload failed with status ${response.status}`);

  const result = imgbbResponseSchema.parse(await response.json());
  return result.data.url;
}
