// A local checklist, never a database client. No project identifiers, credentials,
// verification answers or progress are sent to any server or persisted.
(() => {
  "use strict";
  const one = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const de = document.documentElement.lang === "de";
  const tr = (en, german) => de ? german : en;
  const base = new URL(".", document.currentScript.src);
  const sections = all(".panel section");
  const steps = all("[data-step]");
  const sources = all(".source");
  const permission = one("#fresh");
  const status = one("#stop");
  const values = new Map();
  const copied = tr("Copied.", "Kopiert.");
  const manual = tr(
    "Select the text below and copy it manually.",
    "Markiere den Text unten und kopiere ihn selbst.",
  );
  let page = 0;
  let route = [0];
  let rechecked = false;

  function sync() {
    const active = route.includes(1) && page === 1 && permission.checked;
    one('[data-file="install.sql"] [data-copy]').disabled = !active ||
      !values.has("install.sql");
    one("#installed").disabled = !active || !rechecked ||
      !values.has("install.sql");
    one("#recheck").disabled = !active || !values.has("check.sql");
    steps.forEach((b, index) => {
      b.disabled = !route.includes(index);
      if (index === page) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  }

  function show(index, focus = true) {
    if (!route.includes(index)) return;
    page = index;
    route = route.slice(0, route.indexOf(index) + 1);
    sections.forEach((s, i) => s.hidden = i !== index);
    status.hidden = true;
    permission.checked = false;
    rechecked = false;
    one("#repeat").hidden = true;
    for (const file of sources) {
      file.querySelector("[data-show]").setAttribute("aria-expanded", "false");
      file.querySelector("[id^=view-]").hidden = true;
      if (values.has(file.dataset.file)) {
        file.querySelector("[role=status]").textContent = "";
      }
    }
    one("#checked").textContent = "";
    one("#token-status").textContent = "";
    sync();
    if (focus) {
      const heading = sections[page].querySelector("h2");
      heading.focus({ preventScroll: true });
      one(".guide-layout").scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    }
  }
  const next = (n) => {
    route.push(n);
    show(n);
  };
  steps.forEach((b, i) => b.onclick = () => show(i));
  for (const button of all("[data-back]")) {
    button.onclick = () => show(route.at(-2));
  }
  for (const b of all("[data-result]")) {
    b.onclick = () => {
      if (b.dataset.result === "stop") {
        status.hidden = false;
        status.scrollIntoView({ block: "nearest" });
        return;
      }
      if (page !== 0 || !values.has("check.sql")) return;
      next(b.dataset.result === "empty" ? 1 : 2);
    };
  }
  permission.onchange = () => {
    rechecked = false;
    one("#checked").textContent = "";
    one("#repeat").hidden = true;
    sync();
  };
  one("#installed").onclick = () => {
    if (permission.checked && rechecked && page === 1) next(2);
  };
  one("#email").onclick = () => next(3);

  const expose = (file, open) => {
    file.querySelector("[id^=view-]").hidden = !open;
    file.querySelector("[data-show]").setAttribute(
      "aria-expanded",
      String(open),
    );
  };
  async function put(value, message, fallback) {
    if (typeof value !== "string" || !value) return;
    message.textContent = "";
    try {
      await navigator.clipboard.writeText(value);
      message.textContent = copied;
    } catch {
      const code = fallback();
      message.textContent = tr(
        "Copy the selected text manually.",
        "Kopiere den markierten Text manuell.",
      );
      try {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        code.scrollIntoView({ block: "nearest" });
      } catch {
        message.textContent = manual;
      }
    }
  }

  one("#recheck").onclick = async () => {
    if (!permission.checked || page !== 1 || !values.has("check.sql")) return;
    const check = values.get("check.sql");
    const feedback = one("#checked");
    await put(check, feedback, () => {
      const preview = one("#repeat");
      preview.hidden = false;
      preview.querySelector("code").textContent = check;
      return preview.querySelector("code");
    });
    if (page === 1 && permission.checked) {
      rechecked = true;
      sync();
    }
  };
  one("#copy-token").onclick = () => {
    const c = one(".token code");
    return put(c.textContent, one("#token-status"), () => c);
  };
  async function load(file) {
    const name = file.dataset.file;
    const button = file.querySelector("[data-copy]");
    const reveal = file.querySelector("[data-show]");
    const msg = file.querySelector("[role=status]");
    const view = file.querySelector("code");
    msg.textContent = tr("Checking the file…", "Datei wird geprüft …");
    try {
      if (
        !["check.sql", "install.sql"].includes(name) ||
        base.origin !== location.origin
      ) throw Error();
      const resource = new URL(name, base);
      resource.searchParams.set("v", file.dataset.digest.slice(0, 12));
      const r = await fetch(resource, {
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(18000),
      });
      if (!r.ok) throw Error();
      const bytes = await r.arrayBuffer();
      const sum = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(
        new Uint8Array(sum),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      if (hex !== file.dataset.digest) throw Error();
      const sql = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      values.set(name, sql);
      view.textContent = sql;
      msg.textContent = "";
      reveal.disabled = false;
      reveal.onclick = () =>
        expose(file, reveal.getAttribute("aria-expanded") !== "true");
      button.onclick = () => {
        if (name === "install.sql" && (page !== 1 || !permission.checked)) {
          return;
        }
        return put(sql, msg, () => {
          expose(file, true);
          return view;
        });
      };
      if (name === "check.sql") {
        button.disabled = false;
        one('[data-result="empty"]').disabled = false;
        one('[data-result="ready"]').disabled = false;
      }
      sync();
    } catch {
      msg.textContent = tr(
        "The file could not be verified. Do not run it. Reload or use the command-line guide.",
        "Dateiprüfung fehlgeschlagen. Führe sie nicht aus. Lade die Seite neu oder nutze die Terminal-Anleitung.",
      );
    }
  }
  one(".guide-layout").hidden = false;
  show(0, false);
  sources.forEach(load);
})();
