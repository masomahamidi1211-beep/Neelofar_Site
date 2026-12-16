import { decodeImageSegment, featuredImagePosition, featuredImageUrl } from "/featured-image.mjs";

// Keep CommonMark soft breaks visible when entering the rich-text editor.
CMS.registerRemarkPlugin(function preserveLines() {
  function visit(node) {
    if (!node.children) return;
    node.children = node.children.flatMap((child) => {
      if (child.type === "text" && child.value.includes("\n")) {
        return child.value.split("\n").flatMap((line, index) => [
          ...(index ? [{ type: "break" }] : []),
          ...(line ? [{ type: "text", value: line }] : []),
        ]);
      }
      visit(child);
      return [child];
    });
  }
  return visit;
});

const imageWidget = CMS.getWidget("image");

function coverAsset(getAsset) {
  return (value, field) => {
    const url = featuredImageUrl(value);
    if (!url) return "";
    if (/^\/uploads\/[^/]+$/.test(url)) {
      const name = decodeImageSegment(url.slice("/uploads/".length));
      // A relative filename lets Decap look up the draft by its repository path.
      const asset = getAsset(name, field);
      if (asset?.url?.startsWith("blob:") && asset.path !== "empty.svg") return asset;
      return "/api/admin-cms?image=" + encodeURIComponent(name);
    }
    return url;
  };
}

function coverError(event) {
  const image = event.target;
  if (image.tagName !== "IMG") return;
  const url = new URL(image.getAttribute("src") || "", location.origin);
  const name = url.pathname === "/api/admin-cms" && url.searchParams.get("image");
  if (name) {
    image.src = "/uploads/" + encodeURIComponent(name);
    return;
  }
  image.dataset.unavailable = "true";
}

function coverLoaded(event) {
  if (event.target.tagName === "IMG") delete event.target.dataset.unavailable;
}

function CoverControl(props) {
  return h("div", { className: "cms-cover", onErrorCapture: coverError, onLoadCapture: coverLoaded }, h(imageWidget.control, {
    ...props,
    getAsset: coverAsset(props.getAsset),
    onChange(value) {
      if (typeof value === "string") {
        value = value.trim();
        if (/^(?:images|uploads)\//.test(value)) value = "/" + value;
      }
      props.onChange(value);
    },
  }));
}

CMS.registerWidget(
  "image",
  CoverControl,
  (props) => h(imageWidget.preview, { ...props, getAsset: coverAsset(props.getAsset) }),
  imageWidget.schema,
);

CMS.registerPreviewTemplate("articles", ({ entry, widgetFor }) => h("article", { dir: "rtl" },
  h("h1", null, entry.getIn(["data", "title"])),
  h("p", null, entry.getIn(["data", "author"])),
  entry.getIn(["data", "image"]) && h("div", {
    className: "cms-cover",
    style: { "--cover-position": featuredImagePosition(entry.getIn(["data", "imagePosition"])) },
    onErrorCapture: coverError,
    onLoadCapture: coverLoaded,
  }, widgetFor("image")),
  widgetFor("body"),
));

CMS.registerPreviewStyle(`
  @font-face{font-family:Neelofar Lotus;src:url("/fonts/IRLotus-Regular.woff") format("woff");font-display:swap}
  @font-face{font-family:Neelofar Lotus;src:url("/fonts/IRLotus-Bold.woff") format("woff");font-weight:700;font-display:swap}
  body{direction:rtl;font-family:Neelofar Lotus,Tahoma,sans-serif;line-height:2;padding:1rem 1.5rem;text-align:start;overflow-wrap:anywhere}
  p,li,h1,h2,h3,h4,h5,h6{white-space:pre-line}
  img{max-width:100%;height:auto}
  .cms-cover img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;object-position:var(--cover-position,50% 20%)}
  .cms-cover img[data-unavailable]{visibility:hidden}
`, { raw: true });

CMS.init({
  config: {
    site_url: window.location.origin,
    display_url: window.location.origin,
  },
});
