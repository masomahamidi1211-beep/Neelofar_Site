# نیلوفر Website

A Persian-language, RTL website for نیلوفر built with Next.js and local Markdown/JSON content.

## Content model

All current articles belong to the «مادران و دختران» ویژه‌نامه, extracted from
`مادران و دختران.docx` via `scripts/extract-special-issue.py` (see that script for the
heading-to-section mapping). Re-run it any time the source docx changes:

```
python scripts/extract-special-issue.py
```

It regenerates `content/articles/*.md` and `content/special-issues.json`. Do not hand-edit
`مادران و دختران.docx`-derived articles without also checking whether re-running the script
would just overwrite your change.

## Adding an article by hand

1. Create a new Markdown file in `content/articles/`.
2. Use this frontmatter structure:

```md
---
title: "عنوان مقاله"
author: "نام نویسنده"
section: sarsokhan
order: 19
jalaliDate: "1404-05-01"
footnotes: []
---
```

`section` must be one of the keys in `content/special-issues.json` (or a new section you add
there) if the article should appear grouped under a ویژه‌نامه. `order` controls sort order in
`یادداشت‌ها`. `footnotes` is a list of `{id, text}`; reference a footnote inline in the body
with `<sup class="fn-ref"><a id="fnref-N" href="#fn-N">N</a></sup>`.

3. Add the article body below the frontmatter (Markdown; raw HTML is passed through).

## Adding a book

1. Open `content/books.json`.
2. Add a new object with the fields `title`, `author`, `translator`, `genre`, and `country`.
3. An empty array renders a «به‌زودی» empty state on `/recommendations`.

## Replacing Google Form URLs

1. Open `content/forms.json`.
2. Replace `null` with your real Google Form link for that province/section. `/forms/[slug]`
   renders a «به‌زودی» message in place of the form for any slug whose value is still `null`.

## Known Next.js 16 / Turbopack quirk

In dev mode, `params.slug` on `[slug]` dynamic routes arrives still percent-encoded for
non-ASCII (Persian) slugs instead of pre-decoded. The article and special-issue routes
under `app/(fa)` decode it defensively (`decodeURIComponent` when the raw value
contains `%`). Keep this in mind if you add another Persian-slugged dynamic route.

## Content editor (CMS) at `/admin`

The site has a no-code editor ([Decap CMS](https://decapcms.org)) at
`https://<site>/admin`. It edits the same files in this repository: every
save is a commit to `master`, and Vercel redeploys the site automatically
(about 1–2 minutes). What it can edit:

- **مقاله‌ها و روایت‌ها** — every article in `content/articles/` (title,
  author, date, cover image and crop, optional PDF, keywords, footnotes, text).
  New articles can be created; deleting is turned off on purpose.
- **تنظیمات ← صفحه‌ی اول** — `content/homepage.json`: section headings and
  which articles appear in each homepage section.
- **تنظیمات ← پیوندهای فرم ثبت‌نام** — `content/forms.json`.
- Uploaded images and PDFs go to `public/uploads/` (served at `/uploads/...`).

Decap configuration and editor assets are in `app/admin/_assets/` and are served by the authenticated `/admin` route.

**Article text** defaults to rich text for new editor sessions. Decap
remembers the selected mode. Use rich text to paste from Word and use the
formatting toolbar. Single line breaks remain visible in the preview and on
the published article. Use Markdown for older articles with custom HTML,
figures, or footnote markup such as `<sup class="fn-ref">`.

**Careful:** `scripts/extract-special-issue.py` regenerates the special-issue
articles from the Word file and would overwrite edits made in the CMS.

### Vercel login and publishing setup

In Vercel Dashboard → Project Settings → Environment Variables, add these
server-only values to the Production environment and redeploy.

| Variable | Value |
| --- | --- |
| `ADMIN_EMAIL` | The one allowed email address. The login matches it exactly after surrounding whitespace is removed from the configured value. |
| `ADMIN_PASSWORD` | A unique, randomly generated password of at least 16 characters. |
| `SESSION_SECRET` | A random signing secret of at least 32 bytes after trimming surrounding whitespace. Generate one with `openssl rand -hex 32` or a password manager. |
| `GITHUB_TOKEN` | A fine-grained GitHub personal access token restricted to `masomahamidi1211-beep/Neelofar_Site`, with repository **Contents: Read and write**. The token account must be permitted to push to `master`. |

Use `/admin` to sign in. The session expires after eight hours. The **خروج**
button clears the browser cookie. Changing the password or signing secret
invalidates all existing sessions on the redeployed instance. CMS publishing
commits to `master` as the GitHub token account. GitHub branch requirements
still apply.

If the login page says «ورود به پنل هنوز پیکربندی نشده است.», submit the
form on the current Production deployment and inspect its Vercel runtime
logs for `[admin-login]`. The log identifies missing or short variables
without recording their values. Confirm that the variables are assigned to
Production and that the deployment was created after their last change.
`GITHUB_TOKEN` is checked when the editor accesses GitHub. The publishing
endpoint targets the repository named above and does not require
`GITHUB_OWNER` or `GITHUB_REPO`.

Configure a Vercel Firewall rate limit on `POST /api/admin-login`, for example
10 requests per client IP in 15 minutes. The application also limits attempts
on a warm instance, while the firewall applies a shared limit across instances.

The CMS accepts JPEG, PNG, WebP, GIF, AVIF and PDF uploads. Keep individual
uploads under 3 MB and the combined Decap media library under 3.15 MB for
Vercel's JSON response limit. Files already served from `public/images` and
`public/docs` are separate from that library.

For local authentication testing, set the first three variables in the shell
or an ignored `.env.local` and use `http://localhost:3000/admin`. Supply
`GITHUB_TOKEN` only when you intend to let the local editor access the real
repository.

## Production hosting and custom domain

The Vercel project uses the GitHub repository's `master` branch as its
production branch. Use `neelofar-site` as the Root Directory, the Next.js
framework preset, and `npm run build` as the build command. This command
generates the responsive WebP files before compiling and checks the size
budget after compiling. Run `npm run build` locally before publishing changes.

When the domain is available, add it to the Vercel project's Domains settings
and configure the exact DNS records Vercel provides. If both the apex and
`www` are used, redirect one to the primary host in those settings.

The canonical origin in `app/lib/site-url.ts` is `https://www.neelofar.org`.
It is used for canonical and share URLs, social metadata, and the sitemap.

The public site is in Dari/Persian. The root layout sets `lang="fa"` and
`dir="rtl"`, and pages in the `app/(fa)` route group keep their existing
URLs. The former English landing URLs permanently redirect to their Persian
counterparts. Persian articles, issues, tags, and forms are listed in the
sitemap at their published URLs.
