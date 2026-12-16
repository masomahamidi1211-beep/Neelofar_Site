const repository = "https://api.github.com/repos/masomahamidi1211-beep/Neelofar_Site";
const branch = "master";
const articles = "neelofar-site/content/articles";
const uploads = "neelofar-site/public/uploads";
const settings = new Set(["neelofar-site/content/homepage.json", "neelofar-site/content/forms.json"]);
const mediaExtension = /\.(?:avif|gif|jpe?g|pdf|png|webp)$/i;
const mediaLimit = 3_000_000;
const responseMediaLimit = 3_150_000;

type ObjectData = Record<string, unknown>;
type FileInfo = { name: string; path: string; sha: string; size: number; type: string };
type TreeFile = { path: string; type: "blob"; mode: "100644"; content?: string; sha?: string | null };

export class CmsError extends Error {
  constructor(public status: number, message: string, public code = "cms_error") {
    super(message);
  }
}

export function cmsGithubToken() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token || !/^[a-zA-Z0-9_-]+$/.test(token)) {
    console.warn("[admin-cms] Invalid GitHub configuration", {
      reason: token ? "malformed-token" : "missing-token", repository, branch,
    });
    throw new CmsError(503, token
      ? "قالب GITHUB_TOKEN نامعتبر است. فقط مقدار توکن را در Vercel وارد کنید."
      : "GITHUB_TOKEN در تنظیمات محیط Vercel وارد نشده است.", token ? "github_token_malformed" : "github_token_missing");
  }
  return token;
}

function invalid(): never {
  throw new CmsError(400, "ساختار یا داده‌های درخواست ویرایش نامعتبر است.", "cms_invalid_payload");
}

function object(value: unknown): ObjectData {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
  return value as ObjectData;
}

function array(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) invalid();
  return value;
}

function filePath(value: unknown, folder: string, extension: RegExp): value is string {
  if (typeof value !== "string" || !value.startsWith(folder + "/")) return false;
  const name = value.slice(folder.length + 1);
  return !name.startsWith(".") && Buffer.byteLength(name) <= 255
    && !/[/\\\x00-\x1f\x7f]/.test(name) && extension.test(name);
}

function contentPath(value: unknown): string {
  if (typeof value === "string" && settings.has(value)) return value;
  if (filePath(value, articles, /\.md$/)) return value;
  throw new CmsError(400, "مسیر مقاله یا فایل تنظیمات برای ویرایش مجاز نیست.", "cms_content_path");
}

function mediaPath(value: unknown): string {
  if (filePath(value, uploads, mediaExtension)) return value;
  throw new CmsError(400, "نام، مسیر یا پسوند فایل رسانه معتبر نیست.", "cms_media_path");
}

function asset(value: unknown) {
  const file = object(value);
  const path = mediaPath(file.path);
  const content = file.content;
  if (file.encoding !== "base64" || typeof content !== "string" || !content) invalid();
  const bytes = Buffer.from(content, "base64");
  if (bytes.length > mediaLimit) {
    throw new CmsError(413, "حجم هر فایل رسانه باید حداکثر ۳ مگابایت باشد.", "cms_media_size");
  }
  if (bytes.toString("base64") !== content) invalid();
  const extension = path.split(".").pop()?.toLowerCase();
  const header = bytes.toString("ascii", 0, 16);
  const valid = {
    jpeg: bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    jpg: bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    png: bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
    gif: /^GIF8[79]a/.test(header),
    webp: header.startsWith("RIFF") && header.slice(8, 12) === "WEBP",
    avif: /^ftypavi[fs]/.test(header.slice(4)),
    pdf: header.startsWith("%PDF-"),
  };
  if (!extension || !valid[extension as keyof typeof valid]) {
    throw new CmsError(400, "محتوای فایل رسانه با پسوند آن سازگار نیست.", "cms_media_format");
  }
  return { path, content };
}

function message(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 500) : fallback;
}

async function github<T>(token: string, endpoint: string, method = "GET", body?: unknown): Promise<T> {
  const operation = endpoint.startsWith("/contents/") ? "/contents" : endpoint.replace(/\/[a-f0-9]{40}$/, "/:sha");
  const context = { repository, branch, method, operation };
  const response = await fetch(repository + endpoint, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "Neelofar-CMS",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  }).catch((error: unknown) => {
    const name = error instanceof Error ? error.name : "";
    const timeout = name === "TimeoutError" || name === "AbortError";
    console.error("[admin-cms] GitHub request failed", { ...context, timeout });
    throw new CmsError(timeout ? 504 : 502, timeout
      ? "زمان انتظار برای پاسخ گیت‌هاب پایان یافت. دوباره کوشش کنید."
      : "ارتباط شبکه با گیت‌هاب برقرار نشد. دوباره کوشش کنید.");
  });
  if (!response.ok) {
    const { status } = response;
    const detail = await response.json().catch(() => null);
    const message = typeof detail?.message === "string" ? detail.message : "";
    const limited = status === 429 || (status === 403 &&
      (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after") || /rate limit/i.test(message)));
    const protectedBranch = method === "PATCH" && /protected branch|repository rule|GH006|GH013/i.test(message);
    const ssoRequired = /^required\b/i.test(response.headers.get("x-github-sso") ?? "");
    const permissionHint = response.headers.get("x-accepted-github-permissions") ?? "";
    const contentsPermission = /\bcontents=(?:read|write)\b/i.exec(permissionHint)?.[0];
    console.warn("[admin-cms] GitHub rejected request", {
      ...context, status, limited, protectedBranch, ssoRequired, contentsPermission,
      requestId: response.headers.get("x-github-request-id"),
    });
    if (status === 401 || (status === 403 && /bad credentials|(?:token|authentication).*(?:expired|revoked)/i.test(message))) {
      throw new CmsError(502, "گیت‌هاب GITHUB_TOKEN را نپذیرفت. توکن نامعتبر، منقضی یا لغوشده را در Vercel جایگزین کنید.", "github_token_rejected");
    }
    if (limited) throw new CmsError(429, "سقف درخواست‌های گیت‌هاب پر شده است. کمی صبر کنید و دوباره کوشش کنید.");
    if (ssoRequired) throw new CmsError(403, "گیت‌هاب برای دسترسی این توکن به مخزن تأیید SSO می‌خواهد.", "github_sso_required");
    if (protectedBranch) throw new CmsError(403, "قواعد شاخهٔ master انتشار مستقیم را رد کرد. تنظیمات محافظت شاخه را در گیت‌هاب بررسی کنید.", "github_branch_protected");
    if (status === 403) {
      throw new CmsError(403, method === "GET"
        ? "گیت‌هاب خواندن مخزن Neelofar_Site را رد کرد. انتخاب مخزن، مجوز خواندن Contents و محدودیت‌های حساب را بررسی کنید."
        : "گیت‌هاب نوشتن در Neelofar_Site را رد کرد. دسترسی نوشتن حساب و مجوز Contents: Read and write توکن را بررسی کنید.",
      method === "GET" ? "github_repository_read_denied" : "github_repository_write_denied");
    }
    if (status === 404) {
      if (!endpoint) throw new CmsError(502, "مخزن Neelofar_Site پیدا نشد یا توکن به آن دسترسی ندارد.", "github_repository_unavailable");
      if (method !== "GET") {
        await head(token);
        throw new CmsError(403, "گیت‌هاب مسیر نوشتن را در دسترس قرار نداد. دسترسی نوشتن حساب و مجوز Contents: Read and write توکن را بررسی کنید.", "github_repository_write_unavailable");
      }
      if (endpoint.startsWith("/git/ref")) {
        await github(token, "");
        throw new CmsError(502, "شاخهٔ master پیدا نشد یا توکن به محتوای آن دسترسی ندارد.", "github_branch_unavailable");
      }
      if (endpoint.startsWith("/contents/")) {
        if (endpoint.endsWith("?ref=" + branch)) await head(token);
        throw new CmsError(404, "مسیر فایل در شاخهٔ master پیدا نشد.", "github_file_missing");
      }
      throw new CmsError(502, "گیت‌هاب به داده‌های گیت دسترسی نداد. دسترسی مخزن و مجوز Contents توکن را بررسی کنید.");
    }
    if (method === "PATCH" && [409, 422].includes(status)) {
      throw new CmsError(409, "شاخه هم‌زمان تغییر کرده یا گیت‌هاب به‌روزرسانی آن را رد کرده است. صفحه را تازه کنید و دوباره کوشش کنید.");
    }
    if (status === 422) throw new CmsError(422, "گیت‌هاب داده‌های انتشار را نپذیرفت. نام و مسیر فایل‌ها را بررسی کنید.");
    throw new CmsError(502, `گیت‌هاب با خطای ${status} پاسخ داد. دوباره کوشش کنید.`);
  }
  return response.json().catch(() => {
    console.error("[admin-cms] Invalid GitHub response", {
      ...context, status: response.status, requestId: response.headers.get("x-github-request-id"),
    });
    throw new CmsError(502, "پاسخ گیت‌هاب قابل خواندن نبود. دوباره کوشش کنید.");
  }) as Promise<T>;
}

function contents(path: string, ref: string) {
  return "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(ref);
}

async function head(token: string) {
  const ref = await github<{ object: { sha: string } }>(token, `/git/ref/heads/${branch}`);
  return ref.object.sha;
}

async function entry(token: string, path: string, ref: string, label?: string) {
  try {
    const file = await github<FileInfo & { content: string; encoding: string }>(token, contents(path, ref));
    if (file.type !== "file" || file.encoding !== "base64") invalid();
    return {
      file: { path, label, id: file.sha },
      data: Buffer.from(file.content, "base64").toString("utf8"),
    };
  } catch (error) {
    if (error instanceof CmsError && error.status === 404) return { file: { path, label, id: null }, data: null };
    throw error;
  }
}

function media(path: string, sha: string, content: string) {
  return { id: sha, path, name: path.split("/").pop(), content, encoding: "base64" };
}

async function readMedia(token: string, file: FileInfo) {
  if (file.type !== "file" || file.size > mediaLimit) invalid();
  const blob = await github<{ content: string; encoding: string }>(token, `/git/blobs/${file.sha}`);
  if (blob.encoding !== "base64") invalid();
  return media(file.path, file.sha, blob.content.replace(/\s/g, ""));
}

export async function readCmsImage(token: string, name: string) {
  const types = new Map([
    ["avif", "image/avif"], ["gif", "image/gif"], ["jpg", "image/jpeg"],
    ["jpeg", "image/jpeg"], ["png", "image/png"], ["webp", "image/webp"],
  ]);
  const type = types.get(name.split(".").pop()?.toLowerCase() ?? "");
  if (!type) invalid();
  const file = await github<FileInfo>(token, contents(mediaPath(`${uploads}/${name}`), branch));
  const image = await readMedia(token, file);
  return { type, bytes: new Uint8Array(Buffer.from(image.content, "base64")) };
}

async function writeCommit(
  token: string,
  files: TreeFile[],
  assets: ReturnType<typeof asset>[],
  commitMessage: string,
) {
  const paths = [...files, ...assets].map(({ path }) => path);
  if (!paths.length || new Set(paths).size !== paths.length) invalid();
  const parent = await head(token);
  const commit = await github<{ tree: { sha: string } }>(token, `/git/commits/${parent}`);
  const blobs = await Promise.all(assets.map(file =>
    github<{ sha: string }>(token, "/git/blobs", "POST", { content: file.content, encoding: "base64" })
  ));
  const tree = await github<{ sha: string }>(token, "/git/trees", "POST", {
    base_tree: commit.tree.sha,
    tree: [...files, ...assets.map((file, i) => ({
      path: file.path, type: "blob", mode: "100644", sha: blobs[i].sha,
    }))],
  });
  if (tree.sha !== commit.tree.sha) {
    const nextCommit = await github<{ sha: string }>(token, "/git/commits", "POST", {
      message: commitMessage, tree: tree.sha, parents: [parent],
    });
    await github(token, `/git/refs/heads/${branch}`, "PATCH", { sha: nextCommit.sha, force: false });
  }
  return blobs;
}

export async function runCmsAction(token: string, payload: unknown) {
  const { action, params: input, branch: requestBranch } = object(payload);
  const params = object(input);
  if (requestBranch !== branch || params.branch !== branch) {
    throw new CmsError(400, "شاخهٔ درخواست CMS باید master باشد.", "cms_branch_mismatch");
  }

  switch (action) {
    case "getEntry":
      return entry(token, contentPath(params.path), branch);
    case "entriesByFolder": {
      if (params.folder !== articles || params.extension !== "md") invalid();
      const ref = await head(token);
      const files = await github<FileInfo[]>(token, contents(articles, ref));
      const selected = files.filter(file => file.type === "file" && filePath(file.path, articles, /\.md$/));
      return Promise.all(selected.map(file => entry(token, file.path, ref)));
    }
    case "entriesByFiles": {
      const files = array(params.files, 40).map(value => {
        const file = object(value);
        return { path: contentPath(file.path), label: typeof file.label === "string" ? file.label : undefined };
      });
      const ref = await head(token);
      return Promise.all(files.map(file => entry(token, file.path, ref, file.label)));
    }
    case "getMedia": {
      if (params.mediaFolder !== uploads) invalid();
      const files = (await github<FileInfo[]>(token, contents(uploads, branch)))
        .filter(file => file.type === "file" && filePath(file.path, uploads, mediaExtension));
      if (files.reduce((sum, file) => sum + file.size, 0) > responseMediaLimit) {
        throw new CmsError(413, "حجم مجموع فایل‌های کتابخانه از سقف پاسخ سرور بیشتر است.");
      }
      return Promise.all(files.map(file => readMedia(token, file)));
    }
    case "getMediaFile": {
      const file = await github<FileInfo>(token, contents(mediaPath(params.path), branch));
      return readMedia(token, file);
    }
    case "persistEntry": {
      const options = object(params.options);
      if (options.useWorkflow) invalid();
      const files = array(params.dataFiles, 20).map((value): TreeFile => {
        const { path, raw, newPath } = object(value);
        const allowedPath = contentPath(path);
        if (newPath !== undefined || typeof raw !== "string") invalid();
        if (settings.has(allowedPath)) {
          let data;
          try { data = JSON.parse(raw); } catch { invalid(); }
          object(data);
        }
        return { path: allowedPath, mode: "100644", type: "blob", content: raw };
      });
      if (!files.length) invalid();
      await writeCommit(token, files, array(params.assets, 20).map(asset), message(options.commitMessage, "CMS: Update content"));
      return { message: "entry persisted" };
    }
    case "persistMedia": {
      const file = asset(params.asset);
      const [blob] = await writeCommit(token, [], [file], message(object(params.options).commitMessage, "CMS: Upload media"));
      return media(file.path, blob.sha, file.content);
    }
    case "deleteFiles": {
      // Article deletion is disabled in the CMS configuration.
      const files = array(params.paths, 20).map((path): TreeFile => ({
        path: mediaPath(path), mode: "100644", type: "blob", sha: null,
      }));
      await writeCommit(token, files, [], message(object(params.options).commitMessage, "CMS: Delete media"));
      return { message: "media deleted" };
    }
    case "getDeployPreview":
      return null;
    default:
      return invalid();
  }
}
