import fsp from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import { html } from "satori-html";
import sharp from "sharp";
import tailwindConfig from "tailwind.config";

const dictionary =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXY";
const binary = dictionary.length;

function bitwise(str: string) {
  let hash = 0;
  if (str.length === 0) {
    return hash;
  }
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    hash = (hash << 5) - hash + ch;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash;
}

function shorthash(text: string) {
  let num: number;
  let result = "";

  let integer = bitwise(text);
  const sign = integer < 0 ? "Z" : ""; // If it's negative, start with Z, which isn't in the dictionary

  integer = Math.abs(integer);

  while (integer >= binary) {
    num = integer % binary;
    integer = Math.floor(integer / binary);
    result = dictionary[num] + result;
  }

  if (integer > 0) {
    result = dictionary[integer] + result;
  }

  return sign + result;
}

function deterministic_string(array: Array<string>) {
  //add the constructor as a key
  let ret = `(${array.constructor.name}:[`;

  //add all key/value pairs
  for (const [k, v] of array.entries()) {
    ret += `(${k}:${JSON.stringify(v)}),`;
  }

  ret += "])";

  return ret;
}

export const compute_hash = (array: Array<string>) =>
  shorthash(deterministic_string(array));

const HEIGHT = 853;
const WIDTH = 1342;

class ImageCache {
  #dir_cache = new Set<string>();
  /** Ensure the requested directory exists. */
  async #mkdir(dir: string) {
    if (this.#dir_cache.has(dir)) {
      return;
    }
    try {
      await fsp.mkdir(dir, { recursive: true });
      this.#dir_cache.add(dir);
    } catch {
      // do nothing
    }
  }
  /** Retrieve an image from the file system cache if it exists. */
  async get(cachePath: string): Promise<Buffer | undefined> {
    await this.#mkdir(path.dirname(cachePath));
    return await fsp.readFile(cachePath).catch(() => undefined);
  }
  /** Write an image to the file system cache. */
  async set(cachePath: string, image: Buffer): Promise<void> {
    await this.#mkdir(path.dirname(cachePath));
    await fsp
      .writeFile(cachePath, new Uint8Array(image))
      .catch(() => undefined);
  }
}
const image_cache = new ImageCache();

export const get_font_data = async (font: string) =>
  fsp.readFile(path.resolve(process.cwd(), "./src/assets/fonts/og/", font));

export const get_og_image = async ({
  hash,
  get_html,
  get_fonts,
}: {
  hash: string;
  get_html: () => string;
  get_fonts: () => Parameters<typeof satori>[1]["fonts"];
}): Promise<Buffer> => {
  const cache_dir = "./node_modules/.sqt-og";
  const cache_file_path = path.join(cache_dir, `${hash}.png`);
  // Only retrieve cached version in builds
  if (import.meta.env.PROD) {
    const cached = await image_cache.get(cache_file_path);
    if (cached) {
      return cached;
    }
  }

  const svg = await satori(html(get_html()), {
    fonts: get_fonts(),
    height: HEIGHT,
    width: WIDTH,
    tailwindConfig: {
      // @ts-expect-error there's a type mismtach
      theme: tailwindConfig.theme,
    },
  });

  const buffer = await sharp(Buffer.from(svg))
    .resize(WIDTH, HEIGHT)
    .png()
    .toBuffer();
  await image_cache.set(cache_file_path, buffer);

  return buffer;
};
