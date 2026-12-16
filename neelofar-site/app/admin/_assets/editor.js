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
const coverChanged = new Event("cms-featured-image-changed");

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
      if (props.field.get("name") === "image") window.dispatchEvent(coverChanged);
    },
  }));
}

CMS.registerWidget(
  "image",
  CoverControl,
  (props) => h(imageWidget.preview, { ...props, getAsset: coverAsset(props.getAsset) }),
  imageWidget.schema,
);

const framingPresets = [
  ["بالا", "50% 20%"],
  ["وسط", "50% 50%"],
  ["پایین", "50% 80%"],
];

const FocalPointControl = createClass({
  componentDidMount() {
    window.addEventListener(coverChanged.type, this.refresh);
  },

  componentWillUnmount() {
    window.removeEventListener(coverChanged.type, this.refresh);
  },

  refresh() {
    this.forceUpdate();
  },

  setPoint(x, y) {
    const percent = (value) => Math.max(0, Math.min(100, Math.round(value))) + "%";
    this.props.onChange(percent(x) + " " + percent(y));
  },

  movePoint(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    this.setPoint(
      100 * (event.clientX - bounds.left) / bounds.width,
      100 * (event.clientY - bounds.top) / bounds.height,
    );
  },

  render() {
    const { collection, getAsset, getEntry, onChange, uniqueFieldId, value } = this.props;
    const cover = getEntry().getIn(["data", "image"]);
    if (!featuredImageUrl(cover)) return h("p", null, "ابتدا تصویر اصلی را انتخاب کنید.");

    const imageField = collection.get("fields").find((field) => field.get("name") === "image");
    const asset = coverAsset(getAsset)(cover, imageField);
    const position = featuredImagePosition(value);
    const [x, y] = position.split(" ");
    const keyboardMoves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

    return h("div", { className: "cms-focal", onErrorCapture: coverError, onLoadCapture: coverLoaded },
      h("button", {
        id: uniqueFieldId,
        type: "button",
        className: "cms-focal-frame",
        "aria-label": "نقطهٔ تمرکز تصویر. برای جابه‌جایی از کلیدهای جهت‌دار استفاده کنید.",
        onPointerDown: (event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          this.movePoint(event);
        },
        onPointerMove: (event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) this.movePoint(event);
        },
        onKeyDown: (event) => {
          const move = keyboardMoves[event.key];
          if (!move) return;
          event.preventDefault();
          const step = event.shiftKey ? 10 : 1;
          this.setPoint(parseFloat(x) + move[0] * step, parseFloat(y) + move[1] * step);
        },
      },
      h("img", { src: asset.url || asset, alt: "", draggable: false, style: { objectPosition: position } }),
      h("span", { className: "cms-focal-marker", "aria-hidden": true, style: { left: x, top: y } })),
      h("div", { className: "cms-focal-presets" },
        framingPresets.map(([label, preset]) => h("button", {
          type: "button", key: preset, "aria-pressed": position === preset, onClick: () => onChange(preset),
        }, label)),
        h("button", { type: "button", onClick: () => onChange("") }, "بازنشانی"),
      ),
    );
  },
});

CMS.registerWidget("image-focal-point", FocalPointControl);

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
