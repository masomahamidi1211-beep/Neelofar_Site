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
  constructor(public status: number, message: string) {
    super(message);
  }
}

function invalid(): never {
  throw new CmsError(400, "درخواست ویرایش نامعتبر است.");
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
    && !/[/\\%\x00-\x1f\x7f]/.test(name) && extension.test(name);
}

function contentPath(value: unknown): string {
  if (typeof value === "string" && settings.has(value)) return value;
  if (filePath(value, articles, /\.md$/)) return value;
  return invalid();
}

function mediaPath(value: unknown): string {
  if (filePath(value, uploads, mediaExtension)) return value;
  return invalid();
}

function asset(value: unknown) {
  const file = object(value);
  const path = mediaPath(file.path);
  const content = file.content;
  if (file.encoding !== "base64" || typeof content !== "string" || !content) invalid();
  const bytes = Buffer.from(content, "base64");
  if (bytes.length > mediaLimit || bytes.toString("base64") !== content) invalid();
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
  if (!extension || !valid[extension as keyof typeof valid]) invalid();
  return { path, content };
}

function message(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 500) : fallback;
}

async function github<T>(token: string, endpoint: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(repository + endpoint, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    if (response.status === 404) throw new CmsError(404, "فایل یا مخزن پیدا نشد.");
    if (method === "PATCH" && [409, 422].includes(response.status)) {
      throw new CmsError(409, "انتشار انجام نشد. صفحه را تازه کنید و دوباره کوشش کنید یا دسترسی شاخه را بررسی کنید.");
    }
    throw new CmsError(502, "ارتباط با گیت‌هاب برقرار نشد. دسترسی توکن را بررسی کنید.");
  }
  return response.json() as Promise<T>;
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
  if (requestBranch !== branch || params.branch !== branch) invalid();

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
