/* @soffits/dsh-plugin-sdk/transfers: built by scripts/build.mjs from src/ and locale/. Do not edit. */
window.__ModuleLoader__.load({
  id: "@soffits/dsh-plugin-sdk/transfers",
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// transfers/src/client/index.js
var index_exports = {};
__export(index_exports, {
  NS: () => NS,
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// locales:locales
var locales_default = { "en": { "meta": { "title": "Transfers", "description": "A card in the corner of every page with the files being uploaded or downloaded: progress, time left, cancel and retry." }, "ui": { "title": "Transfers", "downloadingOne": "Downloading", "downloading": "Downloading {n}", "uploadingOne": "Uploading", "uploading": "Uploading {n}", "transferring": "{n} transfers", "left": "{time} left", "starting": "Starting\u2026", "waiting": "Waiting\u2026", "pausedAt": "Paused at {percent}%", "pausedCount": "{n} paused", "ready": "Ready to save", "failed": "Something went wrong", "failedCount": "{n} failed", "downloaded": "Downloaded", "sent": "Sent", "done": "Done", "doneCount": "{n} done", "cancel": "Cancel", "dismiss": "Dismiss", "dismissAll": "Dismiss all", "retry": "Retry", "resume": "Continue", "pick": "Pick file", "save": "Save" } }, "fr": { "meta": { "title": "Transferts", "description": "Une carte dans le coin de chaque page avec les fichiers envoy\xE9s ou t\xE9l\xE9charg\xE9s : progression, temps restant, annuler et r\xE9essayer." }, "ui": { "title": "Transferts", "downloadingOne": "T\xE9l\xE9chargement", "downloading": "T\xE9l\xE9chargement : {n}", "uploadingOne": "Envoi", "uploading": "Envoi : {n}", "transferring": "{n} transferts", "left": "encore {time}", "starting": "D\xE9marrage\u2026", "waiting": "En attente\u2026", "pausedAt": "En pause \xE0 {percent} %", "pausedCount": "{n} en pause", "ready": "Pr\xEAt \xE0 enregistrer", "failed": "Une erreur est survenue", "failedCount": "{n} en \xE9chec", "downloaded": "T\xE9l\xE9charg\xE9", "sent": "Envoy\xE9", "done": "Termin\xE9", "doneCount": "{n} termin\xE9s", "cancel": "Annuler", "dismiss": "Fermer", "dismissAll": "Tout fermer", "retry": "R\xE9essayer", "resume": "Continuer", "pick": "Choisir le fichier", "save": "Enregistrer" } }, "zh": { "meta": { "title": "\u4F20\u8F93", "description": "\u6BCF\u4E2A\u9875\u9762\u89D2\u843D\u91CC\u7684\u4E00\u5F20\u5361\u7247\uFF0C\u663E\u793A\u6B63\u5728\u4E0A\u4F20\u6216\u4E0B\u8F7D\u7684\u6587\u4EF6\uFF1A\u8FDB\u5EA6\u3001\u5269\u4F59\u65F6\u95F4\u3001\u53D6\u6D88\u548C\u91CD\u8BD5\u3002" }, "ui": { "title": "\u4F20\u8F93", "downloadingOne": "\u6B63\u5728\u4E0B\u8F7D", "downloading": "\u6B63\u5728\u4E0B\u8F7D {n} \u9879", "uploadingOne": "\u6B63\u5728\u4E0A\u4F20", "uploading": "\u6B63\u5728\u4E0A\u4F20 {n} \u9879", "transferring": "\u6B63\u5728\u4F20\u8F93 {n} \u9879", "left": "\u5269\u4F59 {time}", "starting": "\u6B63\u5728\u5F00\u59CB\u2026", "waiting": "\u7B49\u5F85\u4E2D\u2026", "pausedAt": "\u5DF2\u6682\u505C {percent}%", "pausedCount": "{n} \u9879\u5DF2\u6682\u505C", "ready": "\u53EF\u4EE5\u4FDD\u5B58\u4E86", "failed": "\u51FA\u9519\u4E86", "failedCount": "{n} \u9879\u5931\u8D25", "downloaded": "\u5DF2\u4E0B\u8F7D", "sent": "\u5DF2\u53D1\u9001", "done": "\u5B8C\u6210", "doneCount": "\u5B8C\u6210 {n} \u9879", "cancel": "\u53D6\u6D88", "dismiss": "\u5173\u95ED", "dismissAll": "\u5168\u90E8\u5173\u95ED", "retry": "\u91CD\u8BD5", "resume": "\u7EE7\u7EED", "pick": "\u9009\u62E9\u6587\u4EF6", "save": "\u4FDD\u5B58" } } };

// ui/src/client/words.js
var import_react = require("react");
function intlTag(active) {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(active).length > 0 ? active : "en";
  } catch {
    return "en";
  }
}
function createWords(ctx, ns) {
  const t = ctx.locale.bind(ns);
  function useLanguage() {
    const subscribe = (0, import_react.useCallback)((listener) => ctx.locale.subscribe(listener), []);
    return (0, import_react.useSyncExternalStore)(subscribe, () => ctx.locale.getSnapshot().active);
  }
  function useWords() {
    const active = useLanguage();
    return { t, locale: intlTag(active) };
  }
  return { t, useLanguage, useWords };
}

// transfers/src/store.js
var WINDOW = 1e4;
var WARM_UP = 1500;
var QUICK = 1e4;
var LINGER = 6e3;
var MOVING = /* @__PURE__ */ new Set(["queued", "running"]);
var moving = (row) => MOVING.has(row.status);
function rateOf(samples, now) {
  if (samples.length < 2) return 0;
  const first = samples[0];
  const span = now - first.at;
  return span < WARM_UP ? 0 : (samples.at(-1).loaded - first.loaded) / span * 1e3;
}
function sample(entry, now) {
  if (entry.job.status !== "running") {
    entry.samples = [];
    return;
  }
  const last = entry.samples.at(-1);
  if (last !== void 0 && entry.job.loaded < last.loaded) entry.samples = [];
  if (last?.loaded !== entry.job.loaded || entry.samples.length === 0) entry.samples.push({ at: now, loaded: entry.job.loaded });
  while (entry.samples.length > 2 && now - entry.samples[1].at > WINDOW) entry.samples.shift();
}
function timeLeft(rows) {
  const counted = rows.filter((row) => row.status === "running" && row.total !== void 0);
  const rate = counted.reduce((sum, row) => sum + row.rate, 0);
  const left = counted.reduce((sum, row) => sum + row.total - row.loaded, 0);
  return rate > 0 && left > 0 ? left / rate * 1e3 : null;
}
function fraction(rows) {
  const sized = rows.filter((row) => moving(row) && row.total > 0);
  const total = sized.reduce((sum, row) => sum + row.total, 0);
  return total === 0 ? 0 : sized.reduce((sum, row) => sum + row.loaded, 0) / total;
}
function createStore({ now = Date.now } = {}) {
  const entries = /* @__PURE__ */ new Map();
  const listeners = /* @__PURE__ */ new Set();
  let feeds = 0;
  let snapshot = [];
  const anyMoving = () => [...entries.values()].some((entry) => moving(entry.job));
  function publish() {
    const at = now();
    snapshot = [...entries.entries()].filter(([, entry]) => entry.hidden !== entry.job.status).map(([id, entry]) => ({ ...entry.job, actions: entry.job.actions ?? {}, id, rate: rateOf(entry.samples, at) }));
    for (const listener of listeners) listener();
  }
  function put(id, job) {
    const at = now();
    const before = entries.get(id);
    const entry = before === void 0 || before.job.status === "done" && job.status !== "done" ? { startedAt: at, samples: [], shown: 0 } : before;
    if (job.status === "done" && entry.job?.status !== "done") entry.quick = at - entry.startedAt < QUICK;
    entry.job = job;
    if (entry.hidden !== job.status) entry.hidden = null;
    sample(entry, at);
    entries.set(id, entry);
  }
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    feed() {
      const prefix = `${++feeds}:`;
      const drop = (keep) => {
        for (const [id, { job }] of entries) if (id.startsWith(prefix) && !keep.has(id) && job.status !== "done") entries.delete(id);
      };
      return {
        set(jobs) {
          if (!anyMoving() && jobs.some((job) => moving(job) && !entries.has(prefix + job.key))) {
            for (const [id, { job }] of entries) if (job.status === "done") entries.delete(id);
          }
          for (const job of jobs) put(prefix + job.key, job);
          drop(new Set(jobs.map((job) => prefix + job.key)));
          publish();
        },
        dispose() {
          drop(/* @__PURE__ */ new Set());
          publish();
        }
      };
    },
    tick(elapsed) {
      if (anyMoving()) {
        for (const entry of entries.values()) sample(entry, now());
      } else {
        for (const [id, entry] of entries) {
          if (entry.job.status !== "done" || !entry.quick) continue;
          entry.shown += elapsed;
          if (entry.shown >= LINGER) entries.delete(id);
        }
      }
      publish();
    },
    dismiss(ids) {
      const dismissed = [];
      for (const id of ids) {
        const entry = entries.get(id);
        if (entry === void 0) continue;
        if (entry.job.status === "done") entries.delete(id);
        else entry.hidden = entry.job.status;
        dismissed.push(entry.job);
      }
      publish();
      for (const job of dismissed) job.actions?.dismiss?.();
    }
  };
}

// transfers/src/client/card.js
var import_react2 = require("react");
var import_react_dom = require("react-dom");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// ui/src/time.js
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
var UNITS = [["day", DAY], ["hour", HOUR], ["minute", MINUTE]];
function durationParts(ms, max = 2) {
  if (ms < MINUTE) return [{ unit: "second", n: Math.max(0, Math.ceil(ms / 1e3)) }];
  let rest = ms;
  const parts = [];
  for (const [unit, size] of UNITS) {
    const n = Math.floor(rest / size);
    rest -= n * size;
    if (n > 0 || parts.length > 0) parts.push({ unit, n });
  }
  return parts.filter((part) => part.n > 0).slice(0, max);
}
function unitText(n, unit, locale, display = "narrow") {
  return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: display }).format(n);
}
function formatDuration(ms, locale, max = 2) {
  const texts = durationParts(ms, max).map(({ n, unit }) => unitText(n, unit, locale));
  return new Intl.ListFormat(locale, { type: "unit", style: "narrow" }).format(texts);
}

// transfers/src/round.js
function roundedLeft(ms) {
  if (ms < 6e4) return Math.max(1e3, ms < 1e4 ? Math.ceil(ms / 1e3) * 1e3 : Math.min(55e3, Math.ceil(ms / 5e3) * 5e3));
  return Math.ceil(ms / 6e4) * 6e4;
}

// transfers/src/client/card.js
var TICK = 1e3;
var NARROW = "(width <= 640px)";
var WAITS_FOR_PERSON = /* @__PURE__ */ new Set(["paused", "ready", "failed"]);
var PRIMARY = { ready: ["save", "save"], failed: ["retry", "retry"] };
var subscribeNarrow = (listener) => {
  const query = matchMedia(NARROW);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
var useNarrow = () => (0, import_react2.useSyncExternalStore)(subscribeNarrow, () => matchMedia(NARROW).matches);
var percentOf = (row) => row.total > 0 ? Math.min(100, Math.floor(row.loaded / row.total * 100)) : 0;
function Track({ part, status, label }) {
  return (0, import_react2.createElement)("span", {
    className: "tr-track",
    "data-status": status,
    role: "progressbar",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(part * 100)
  }, (0, import_react2.createElement)("span", { style: { transform: `scaleX(${part.toFixed(4)})` } }));
}
function createCard({ store, useWords }) {
  const useRows = () => (0, import_react2.useSyncExternalStore)(store.subscribe, store.getSnapshot);
  function IconButton({ label, icon, onClick, ...rest }) {
    return (0, import_react2.createElement)(
      import_dsh_client_ui_primitives.Tooltip,
      { label, side: "bottom", portal: true, delayMs: 500 },
      (0, import_react2.createElement)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", className: "tr-icon", "aria-label": label, icon: (0, import_react2.createElement)(icon, null), onClick, ...rest })
    );
  }
  function statusText(row, { t, locale }) {
    const percent = percentOf(row);
    const size = (0, import_dsh_client_ui_primitives.fileSizeText)(row.total ?? row.loaded);
    if (row.status === "queued") return t("waiting");
    if (row.status === "paused") return [t("pausedAt", { percent }), row.note].filter(Boolean).join(" \xB7 ");
    if (row.status === "ready") return t("ready");
    if (row.status === "failed") return row.note ?? t("failed");
    if (row.status === "done") return `${row.direction === "up" ? t("sent") : t("downloaded")} \xB7 ${size}`;
    if (row.total === void 0) return row.note ?? (row.loaded > 0 ? size : t("starting"));
    const left = timeLeft([row]);
    const after = row.note ?? (left === null ? null : t("left", { time: formatDuration(roundedLeft(left), locale, 1) }));
    return [`${percent}%`, `${(0, import_dsh_client_ui_primitives.fileSizeText)(row.loaded)} / ${size}`, after].filter(Boolean).join(" \xB7 ");
  }
  function goingText(going, t) {
    const ups = going.filter((row) => row.direction === "up").length;
    const n = going.length;
    if (n === 1) return ups === 1 ? t("uploadingOne") : t("downloadingOne");
    return ups === 0 ? t("downloading", { n }) : ups === n ? t("uploading", { n }) : t("transferring", { n });
  }
  function folded(row, { t, locale }) {
    const left = row.status === "running" && row.note === void 0 ? timeLeft([row]) : null;
    const state = left !== null ? t("left", { time: formatDuration(roundedLeft(left), locale, 1) }) : row.status === "running" ? row.note ?? `${percentOf(row)}%` : row.status === "done" ? row.direction === "up" ? t("sent") : t("downloaded") : statusText(row, { t, locale });
    return [(0, import_react2.createElement)("span", { key: "name" }, row.name), (0, import_react2.createElement)("span", { key: "state", className: "tr-state" }, state)];
  }
  function headline(rows, open, { t, locale }) {
    const going = rows.filter(moving);
    if (going.length > 0) {
      const what = goingText(going, t);
      const left = open && rows.length === 1 ? null : timeLeft(going);
      return left === null ? what : `${what} \xB7 ${t("left", { time: formatDuration(roundedLeft(left), locale, 1) })}`;
    }
    const count = (status) => rows.filter((row) => row.status === status).length;
    if (count("ready") > 0) return t("ready");
    if (count("failed") > 0) return t("failedCount", { n: count("failed") });
    if (count("paused") > 0) return t("pausedCount", { n: count("paused") });
    return rows.length > 1 ? t("doneCount", { n: rows.length }) : t("done");
  }
  function RowActions({ row, t }) {
    const { actions, status } = row;
    const [name2, word] = status === "paused" ? actions.resume ? ["resume", "resume"] : ["pick", "pick"] : PRIMARY[status] ?? [];
    const stops = moving(row) || status === "paused";
    return (0, import_react2.createElement)(
      "span",
      { className: "tr-actions" },
      actions[name2] && (0, import_react2.createElement)(import_dsh_client_ui_primitives.Button, { variant: status === "ready" ? "primary" : "outline", size: "sm", onClick: actions[name2] }, t(word)),
      stops ? actions.cancel && (0, import_react2.createElement)(IconButton, { label: t("cancel"), icon: import_dsh_client_ui_primitives.IconCloseOutlineRegular, onClick: actions.cancel, "data-transfer-cancel": true }) : (0, import_react2.createElement)(IconButton, { label: t("dismiss"), icon: import_dsh_client_ui_primitives.IconCloseOutlineRegular, onClick: () => store.dismiss([row.id]) })
    );
  }
  function Row({ row, words }) {
    return (0, import_react2.createElement)(
      "li",
      { className: "tr-row", "data-transfer": row.status },
      (0, import_react2.createElement)(import_dsh_client_ui_primitives.FileTypeIcon, { path: row.name, className: "tr-type", "aria-hidden": true }),
      (0, import_react2.createElement)(
        "span",
        { className: "tr-what" },
        (0, import_react2.createElement)("span", { className: "tr-name", title: row.name }, row.name),
        (0, import_react2.createElement)("span", { className: "tr-status" }, statusText(row, words)),
        (moving(row) || row.status === "paused") && (0, import_react2.createElement)(Track, { part: percentOf(row) / 100, status: row.status, label: row.name })
      ),
      (0, import_react2.createElement)(RowActions, { row, t: words.t })
    );
  }
  function Announcer({ rows, words }) {
    const seen = (0, import_react2.useRef)(/* @__PURE__ */ new Map());
    const [text, setText] = (0, import_react2.useState)("");
    (0, import_react2.useEffect)(() => {
      const next = new Map(rows.map((row) => [row.id, row.status]));
      const said = rows.filter((row) => row.status !== "queued" && seen.current.get(row.id) !== row.status).map((row) => `${row.name}: ${row.status === "running" ? goingText([row], words.t) : statusText(row, words)}`);
      seen.current = next;
      if (said.length > 0) setText(said.join(". "));
    }, [rows]);
    return (0, import_react2.createElement)("span", { className: "tr-said", role: "status" }, text);
  }
  return function Transfers() {
    const rows = useRows();
    const words = useWords();
    const narrow = useNarrow();
    const [chosen, setChosen] = (0, import_react2.useState)(null);
    const present = rows.length > 0;
    (0, import_react2.useEffect)(() => {
      if (!present) {
        setChosen(null);
        return void 0;
      }
      const timer = setInterval(() => {
        if (document.visibilityState === "visible") store.tick(TICK);
      }, TICK);
      return () => clearInterval(timer);
    }, [present]);
    const { t } = words;
    const open = chosen ?? (!narrow || rows.some((row) => WAITS_FOR_PERSON.has(row.status)));
    const active = rows.some(moving);
    return (0, import_react_dom.createPortal)((0, import_react2.createElement)(
      "div",
      { className: "tr-root" },
      (0, import_react2.createElement)(Announcer, { rows, words }),
      present && (0, import_react2.createElement)(
        "section",
        { className: "tr-card", "aria-label": t("title"), "data-open": open },
        (0, import_react2.createElement)(
          "div",
          { className: "tr-head" },
          (0, import_react2.createElement)(
            "button",
            { type: "button", className: "tr-title", "aria-expanded": open, onClick: () => setChosen(!open) },
            rows.length === 1 && !open ? folded(rows[0], words) : (0, import_react2.createElement)("span", null, headline(rows, open, words)),
            (0, import_react2.createElement)(open ? import_dsh_client_ui_primitives.IconChevronUpOutlineRegular : import_dsh_client_ui_primitives.IconChevronDownOutlineRegular, { "aria-hidden": true })
          ),
          !active && (rows.length > 1 || !open) && (0, import_react2.createElement)(IconButton, { label: t("dismissAll"), icon: import_dsh_client_ui_primitives.IconCloseOutlineRegular, onClick: () => store.dismiss(rows.map((row) => row.id)) })
        ),
        !open && active && (0, import_react2.createElement)(Track, { part: fraction(rows), status: "running", label: t("title") }),
        open && (0, import_react2.createElement)("ul", { className: "tr-rows" }, rows.map((row) => (0, import_react2.createElement)(Row, { key: row.id, row, words })))
      )
    ), document.body);
  };
}

// transfers/src/client/look.js
var STYLE_ID = "dsh-transfers-style";
var CSS = `
.tr-root{display:contents}
.tr-said{position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.tr-card{position:fixed;z-index:65;top:calc(84px + env(safe-area-inset-top));right:16px;width:344px;max-width:calc(100vw - 16px);max-height:min(56vh,420px);box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 8px 28px rgba(0,0,0,.14);-webkit-user-select:none;user-select:none;animation:tr-in .2s ease-out}
.tr-head{flex:none;display:flex;align-items:center;gap:2px;padding:4px 8px 4px 14px}
.tr-title{flex:1;min-width:0;min-height:36px;display:flex;align-items:center;gap:6px;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:13px;font-weight:500;line-height:20px;text-align:left;font-variant-numeric:tabular-nums;cursor:pointer}
.tr-title span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tr-title .tr-state{flex:none;font-weight:400;color:var(--dsw-alias-label-tertiary)}
.tr-title svg{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary)}
.tr-icon.tr-icon{width:28px;padding:0;flex:none;color:var(--dsw-alias-label-tertiary)}
.tr-icon svg{width:14px;height:14px}
.tr-rows{margin:0;padding:0 8px 8px;list-style:none;overflow:auto;overscroll-behavior:contain}
.tr-row{display:flex;align-items:center;gap:10px;min-height:48px;padding:4px 0 4px 6px;animation:tr-in .2s ease-out}
.tr-type{flex:none;width:28px;height:28px}
.tr-what{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.tr-name,.tr-status{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tr-name{font-size:13px;line-height:18px}
.tr-status{font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.tr-row[data-transfer=done] .tr-status{color:var(--dsw-alias-state-success-primary)}
.tr-row[data-transfer=failed] .tr-status{color:var(--dsw-alias-state-error-primary);white-space:normal}
.tr-actions{flex:none;display:flex;align-items:center;gap:6px}
.tr-track{display:block;height:4px;margin-top:3px;border-radius:2px;background:var(--dsw-alias-border-l2);overflow:hidden}
.tr-track span{display:block;height:100%;border-radius:2px;background:var(--dsw-alias-state-business-primary);transform-origin:left;transition:transform .4s ease-out}
.tr-track[data-status=paused] span{background:var(--dsw-alias-label-tertiary)}
.tr-card>.tr-track{flex:none;margin:0 14px 10px}
@keyframes tr-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media (width<=640px){.tr-card{left:8px;right:8px;width:auto}}
@media (pointer:coarse){.tr-title{min-height:44px}.tr-icon.tr-icon{width:40px;height:40px}.tr-actions button{min-height:40px}}
@media (prefers-reduced-motion:reduce){.tr-card,.tr-row{animation:none}.tr-track span{transition:none}}
`;

// transfers/src/client/index.js
var NS = "dsh-transfers";
var name = "transfers";
var inject = ["slots", "locale"];
function apply(ctx) {
  ctx.effect(() => {
    const disposers = Object.entries(locales_default).map(([tag, file]) => ctx.locale.register(NS, tag, file.ui));
    return () => {
      for (const dispose of disposers) dispose();
    };
  }, "transfers: words");
  ctx.effect(() => {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.dataset.plugin = "@soffits/dsh-plugin-sdk";
    style.textContent = CSS;
    document.head.appendChild(style);
    return () => style.remove();
  }, "transfers: styles");
  const store = createStore();
  ctx.effect(() => {
    const leaving = (event) => {
      if (store.getSnapshot().some((row) => row.lostOnLeave && (moving(row) || row.status === "ready"))) event.preventDefault();
    };
    window.addEventListener("beforeunload", leaving);
    return () => window.removeEventListener("beforeunload", leaving);
  }, "transfers: leaving");
  ctx.provide("transfers", Object.freeze({ feed: store.feed }));
  const Transfers = createCard({ store, useWords: createWords(ctx, NS).useWords });
  ctx.slots.inject("shell.overlay", () => ctx.slots.register({ name: "shell.overlay", id: "transfers" }, Transfers));
}

    return module.exports
  },
})
