/** 本地 zip 解包：只读文本条目，不解压执行任何内容，不发网络请求。
 * 依赖浏览器原生 DecompressionStream("deflate-raw")（Chrome / Edge / Firefox 较新版本）。 */

export interface ZipEntry {
  path: string;
  bytes: Uint8Array;
}

/** 明显不该进解析结果的目录与二进制/压缩包后缀 */
const SKIP_DIR =
  /(^|\/)(?:node_modules|dist|build|out|bin|obj|\.git|\.svn|\.hg|vendor|coverage|target|__pycache__|\.venv|venv|\.idea|\.next|_cache)(\/|$)/i;
const SKIP_EXT =
  /\.(?:png|jpe?g|gif|webp|bmp|ico|svg|pdf|zip|gz|tar|rar|7z|bz2|xz|mp[34]|mov|avi|wav|mp3|woff2?|ttf|otf|eot|class|jar|war|exe|dll|so|dylib|pyc|pyo|bin|lock)$/i;

function findEocd(dv: DataView): number {
  // EOCD 固定 22 字节起，注释最长 65535，从尾部向前扫
  const min = Math.max(0, dv.byteLength - 22 - 65535);
  for (let i = dv.byteLength - 22; i >= min; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) return i;
  }
  return -1;
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const DS = (
    globalThis as unknown as { DecompressionStream?: typeof DecompressionStream }
  ).DecompressionStream;
  if (!DS) throw new Error("当前浏览器无法解压 zip，请更新浏览器或直接上传单个文本文件。");
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DS("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** 解出 zip 内的文本候选条目（目录、依赖产物、二进制已跳过） */
export async function unzip(file: File, accept: (path: string) => boolean): Promise<ZipEntry[]> {
  const buf = await file.arrayBuffer();
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);
  const eocd = findEocd(dv);
  if (eocd < 0) throw new Error("这个 zip 文件读不出目录，可能已损坏，换一份再试。");
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder("utf-8", { fatal: false });
  const out: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (off + 46 > dv.byteLength || dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const cmtLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const path = dec
      .decode(u8.subarray(off + 46, off + 46 + nameLen))
      .replace(/\\/g, "/")
      .replace(/^\.\//, "");
    off += 46 + nameLen + extraLen + cmtLen;
    if (!path || path.endsWith("/")) continue;
    if (csize >= 0xffffffff) continue; // zip64 大条目跳过
    if (SKIP_DIR.test(path) || SKIP_EXT.test(path) || !accept(path)) continue;
    if (method !== 0 && method !== 8) continue;
    if (localOff + 30 > dv.byteLength || dv.getUint32(localOff, true) !== 0x04034b50) continue;
    const lName = dv.getUint16(localOff + 26, true);
    const lExtra = dv.getUint16(localOff + 28, true);
    const start = localOff + 30 + lName + lExtra;
    if (start + csize > dv.byteLength) continue;
    const raw = u8.subarray(start, start + csize);
    out.push({ path, bytes: method === 8 ? await inflateRaw(raw) : raw });
    if (out.length >= 60) break;
  }
  if (!out.length) throw new Error("压缩包里没有找到可解析的文本文件（README、配置或源码）。");
  return out;
}
