// Feed clean, semantic HTML back to Slate's native paste handler.
(() => {
  const discarded = new Set(["SCRIPT", "STYLE", "META", "LINK", "IFRAME", "OBJECT", "SVG"]);
  const blocks = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "LI", "OL", "UL", "PRE"]);
  const inline = new Set(["STRONG", "EM", "S", "U", "CODE", "A", "BR", "IMG"]);
  const pendingPaste = new WeakMap();

  function webUrl(value, isLink) {
    if (!value) return null;
    try {
      const url = new URL(value, location.origin);
      return url.protocol === "https:" || url.protocol === "http:" || (isLink && url.protocol === "mailto:")
        ? value.trim()
        : null;
    } catch {
      return null;
    }
  }

  function normalizeHtml(source) {
    const input = new DOMParser().parseFromString(source, "text/html");
    const output = document.implementation.createHTMLDocument("");
    const make = (tag) => output.createElement(tag);

    function children(sourceNode, target) {
      const lists = [];
      for (const child of sourceNode.childNodes) {
        const wordList = child.nodeType === 1 && /mso-list:\s*(l\d+)\s+level(\d+)/i.exec(child.getAttribute("style") || "");
        if (wordList) {
          const marker = child.querySelector('[style*="mso-list"][style*="Ignore" i]')?.textContent.trim() || "";
          const tag = /^[\d۰-۹٠-٩]+[.)]|^[a-zA-Z][.)]/.test(marker) ? "ol" : "ul";
          const [, group, rawLevel] = wordList;
          const level = Math.min(Number(rawLevel), lists.length + 1);
          lists.length = Math.min(lists.length, level);
          if (lists[level - 1]?.tag !== tag || lists[level - 1]?.group !== group) {
            const list = make(tag);
            (lists[level - 2]?.list.lastElementChild || target).append(list);
            lists[level - 1] = { list, tag, group };
          }
          const item = make("li");
          children(child, item);
          lists[level - 1].list.append(item);
          continue;
        }
        if (child.nodeType === 3 && !child.textContent.trim() && lists.length) continue;
        lists.length = 0;
        const converted = convert(child);
        if (converted) target.append(converted);
      }
    }

    function convert(node) {
      if (node.nodeType === 3) return output.createTextNode(node.textContent.replace(/\r?\n\s*/g, " "));
      if (node.nodeType !== 1 || discarded.has(node.tagName)) return null;
      if (/mso-list:\s*ignore/i.test(node.getAttribute("style") || "")) return null;
      let tag = ({ B: "STRONG", I: "EM", DEL: "S", STRIKE: "S" })[node.tagName] || node.tagName;
      const heading = /\bMsoHeading([1-6])\b/i.exec(node.className);
      if (heading) tag = "H" + heading[1];
      if (/\bMso(?:Intense)?Quote\b/i.test(node.className)) tag = "BLOCKQUOTE";
      if (tag === "DIV" && !node.querySelector("div,p,h1,h2,h3,h4,h5,h6,blockquote,ol,ul,pre")) tag = "P";
      if (node.id?.startsWith("docs-internal-guid-")) tag = "SPAN";
      const known = blocks.has(tag) || inline.has(tag);
      const result = known ? make(tag) : output.createDocumentFragment();
      if (tag === "BR") return result;
      if (tag === "IMG") {
        const src = webUrl(node.getAttribute("src"), false);
        if (!src) return null;
        result.setAttribute("src", src);
        if (node.alt) result.setAttribute("alt", node.alt);
        return result;
      }
      if (tag === "A") {
        const href = webUrl(node.getAttribute("href"), true);
        if (href) result.setAttribute("href", href);
      }

      const { fontStyle, fontWeight, textDecorationLine } = node.style || {};
      let content = result;
      const marks = [
        ["strong", tag !== "STRONG" && (fontWeight === "bold" || Number(fontWeight) >= 600)],
        ["em", tag !== "EM" && fontStyle === "italic"],
        ["s", tag !== "S" && textDecorationLine?.includes("line-through")],
      ];
      for (const [mark, apply] of marks) {
        if (!apply) continue;
        const element = make(mark);
        content.append(element);
        content = element;
      }
      if (tag === "PRE") {
        content.textContent = node.textContent;
      } else {
        children(node, content);
      }
      return result;
    }

    children(input.body, output.body);
    return output.body.innerHTML.trim();
  }

  function plainTextHtml(text) {
    const document = window.document.implementation.createHTMLDocument("");
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    let paragraph;
    for (const line of lines) {
      if (!line.trim()) {
        paragraph = undefined;
        continue;
      }
      if (!paragraph) {
        paragraph = document.createElement("p");
        document.body.append(paragraph);
      } else {
        paragraph.append(document.createElement("br"));
      }
      paragraph.append(line);
    }
    return document.body.innerHTML;
  }

  document.addEventListener("paste", (event) => {
    const editor = event.target.closest?.(".cms-editor-visual [data-slate-editor]");
    if (!editor) return;
    pendingPaste.delete(editor);
    const clipboard = event.clipboardData;
    if (!clipboard || clipboard.files.length || clipboard.getData("application/x-slate-fragment")) return;
    const html = clipboard.getData("text/html");
    const text = clipboard.getData("text/plain");
    if (!html && !/[\r\n]/.test(text)) return;
    const cleaned = html ? normalizeHtml(html) : plainTextHtml(text);
    if (!cleaned) return;
    const data = new DataTransfer();
    data.setData("text/html", cleaned);
    data.setData("text/plain", text);
    // Keep the original event and selection so Decap's editor can consume it.
    Object.defineProperty(event, "clipboardData", { value: data });
    pendingPaste.set(editor, data);
    setTimeout(() => {
      if (pendingPaste.get(editor) === data) pendingPaste.delete(editor);
    }, 0);
  }, true);

  // Chromium's Slate handler reads rich clipboard data from beforeinput.
  document.addEventListener("beforeinput", (event) => {
    if (event.inputType !== "insertFromPaste") return;
    const editor = event.target.closest?.(".cms-editor-visual [data-slate-editor]");
    const data = pendingPaste.get(editor);
    if (!data) return;
    pendingPaste.delete(editor);
    Object.defineProperty(event, "dataTransfer", { value: data });
  }, true);
})();
