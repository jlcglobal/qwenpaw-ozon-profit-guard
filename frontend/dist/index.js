// Zero-build QwenPaw Console frontend entry for Ozon Profit Guard v2.3.0
// Minimal Swiss editorial desk matching ozon-profit-guard.pages.dev tokens, low noise, smooth motion.
const host = globalThis.window?.QwenPaw;
if (!host) throw new Error("QwenPaw host is unavailable");

const React = host.host.React;
const { createElement: h, useEffect, useState, useCallback } = React;
const PLUGIN_ID = "jlc-ozon-profit-guard";
const ROUTE_PATH = "/apps/jlc-ozon-profit-guard";
const API_PREFIX = `/${PLUGIN_ID}`;

host.modules ??= {};
const mod = (host.modules[PLUGIN_ID] ??= {});
mod.route?.dispose?.();
mod.menu?.dispose?.();

const PRESETS = {
  tc02: { sku: "TC-02", purchase_cny: 65, domestic_cny: 5, sale_price_cny: 240, commission_pct: 14, weight_g: 2200, length_cm: 45, width_cm: 35, height_cm: 25, vat_2027_pct: 22 },
  tc01: { sku: "TC-01", purchase_cny: 58, domestic_cny: 3, sale_price_cny: 100, commission_pct: 15, weight_g: 300, length_cm: 20, width_cm: 20, height_cm: 10, vat_2027_pct: 22 },
  tc03: { sku: "TC-03", purchase_cny: 980, domestic_cny: 12, sale_price_cny: 1780, commission_pct: 12, weight_g: 3200, length_cm: 42, width_cm: 32, height_cm: 18, vat_2027_pct: 22 },
};

const fmt = (v) => `¥${Number(v || 0).toFixed(2)}`;
const CSS = `
.opg-root{--paper:#f6f5f0;--surface:#fff;--ink:#111;--muted:#7d7c74;--line:#dcd9cf;--loss:#c4281c;--loss-bg:#fcf0ee;--safe:#166534;--safe-bg:#eef8f1;--warn:#9a5806;--warn-bg:#fdf7ea;--ease:cubic-bezier(.2,.8,.2,1);background:var(--paper);color:var(--ink);min-height:100%;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;padding:0 0 48px}
.opg-top{display:flex;justify-content:space-between;align-items:center;padding:16px 32px;background:#fff;border-bottom:2px solid #111}
.opg-top h1{margin:0;font-family:Georgia,"Songti SC",serif;font-size:24px;letter-spacing:-.025em}
.opg-pill{display:inline-flex;align-items:center;gap:6px;font:700 10px ui-monospace,Menlo,monospace;color:var(--loss);background:var(--loss-bg);border:1px solid var(--loss);padding:3px 9px}
.opg-wrap{max-width:1120px;margin:0 auto;padding:24px 32px}
.opg-tabs{display:flex;gap:24px;border-bottom:1px solid var(--line);margin-bottom:28px}
.opg-tab{background:none;border:0;padding:0 0 11px;font-size:13px;color:var(--muted);cursor:pointer;position:relative;transition:color 160ms var(--ease)}
.opg-tab.active{color:var(--ink);font-weight:600}
.opg-tab::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#111;transform:scaleX(0);transform-origin:left;transition:transform 240ms var(--ease)}
.opg-tab.active::after{transform:scaleX(1)}
.opg-hero{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:36px;align-items:start}
.opg-hnum{font:700 44px "DIN Alternate","Bahnschrift",Inter,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.opg-verdict{background:#fff;border:1px solid var(--line);padding:26px 28px;transition:background 260ms var(--ease),border-color 260ms var(--ease)}
.opg-verdict.is-loss{background:var(--loss-bg);border-color:#e4bdb9}
.opg-verdict.is-safe{background:var(--safe-bg);border-color:#b7d7c2}
.opg-vnum{font:700 60px/1.05 "DIN Alternate","Bahnschrift",Inter,sans-serif;letter-spacing:-.03em;margin:10px 0 6px;font-variant-numeric:tabular-nums;transition:color 220ms var(--ease)}
.opg-verdict.is-loss .opg-vnum{color:var(--loss)}
.opg-verdict.is-safe .opg-vnum{color:var(--safe)}
.opg-bar{margin-top:20px;display:flex;height:6px;background:#e9e7df;overflow:hidden}
.opg-seg{height:100%;transition:width 260ms var(--ease)}
.opg-micro{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);margin-top:20px;padding-top:14px;gap:10px}
.opg-btn{background:#111;color:#f6f5f0;border:1px solid #111;padding:9px 16px;font-size:12px;font-weight:600;cursor:pointer;margin-top:22px;transition:transform 150ms var(--ease)}
.opg-btn:hover{transform:translateY(-1px)}
.opg-tag{font:700 10px ui-monospace,Menlo,monospace;padding:1px 6px}
.opg-table{width:100%;border-collapse:collapse;font-size:12.5px}
.opg-table th,.opg-table td{padding:9px 8px;border-bottom:1px solid #e9e7df;text-align:left}
.opg-table th{font:600 10px ui-monospace,Menlo,monospace;color:var(--muted)}
@media (prefers-reduced-motion:reduce){.opg-root *{transition-duration:.01ms!important;animation-duration:.01ms!important}}
`;

function OzonProfitGuardApp() {
  const zh = String(host.host.useLocale?.() || "zh-CN").startsWith("zh");
  const [inputs, setInputs] = useState(PRESETS.tc02);
  const [bundle, setBundle] = useState(null);
  const [realCase, setRealCase] = useState(null);
  const [view, setView] = useState("compare");
  const [error, setError] = useState("");

  const runCalc = useCallback(async (next) => {
    setError("");
    try {
      const r = await host.host.fetch(`${API_PREFIX}/api/calc`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      setBundle(d);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => { void runCalc(inputs); }, [inputs, runCalc]);
  useEffect(() => {
    let alive = true;
    host.host.fetch(`${API_PREFIX}/api/case`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d) setRealCase(d); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const upd = (k, v) => setInputs((prev) => ({ ...prev, [k]: Number(v) }));
  const p = bundle?.profit;
  const opt = bundle?.optimizer;
  const hike = bundle?.hike;
  const quote = bundle?.quote;
  const trim = opt?.box_micro_trim;
  const p27 = p?.vat_2027?.profit_if_no_hike_cny ?? 0;
  const c = p?.costs_2026_cny;
  const vat = p?.vat_2027?.vat_cost_at_current_price_cny ?? 0;
  const fees = c ? c.commission + c.acquiring_and_contract + c.extra + c.elec_service_fee : 0;
  const scale = p && c ? Math.max(1, p.sale_price_cny, c.total + vat) : 1;
  const best = quote?.quotes?.find((q) => q.recommended) || quote?.quotes?.[1];
  const sortedReal = realCase ? [...realCase.items].sort((a, b) => a.profit_2027_no_hike_cny - b.profit_2027_no_hike_cny) : [];

  return h("div", { className: "opg-root" },
    h("style", null, CSS),
    h("div", { className: "opg-top" },
      h("div", { style: { display: "flex", alignItems: "center", gap: 14 } },
        h("h1", null, "Ozon Profit Guard"),
        h("span", { className: "opg-pill" }, "● 22% VAT"),
      ),
      h("span", { style: { font: "11px ui-monospace,Menlo,monospace", color: "#7d7c74" } }, "LOCAL PYTHON · v2.3.0"),
    ),
    h("div", { className: "opg-wrap" },
      h("div", { className: "opg-tabs" },
        [["tc02", zh ? "抛重露营灯" : "Volumetric"], ["tc01", zh ? "轻量标品" : "Light"], ["tc03", zh ? "200 欧元门槛" : "Over €200"]].map(([id, lbl]) =>
          h("button", { key: id, className: `opg-tab${inputs.sku === PRESETS[id].sku ? " active" : ""}`, onClick: () => setInputs(PRESETS[id]) }, lbl),
        ),
      ),
      h("div", { className: "opg-hero" },
        h("div", null,
          h("div", { style: { font: "10px ui-monospace,Menlo,monospace", color: "#7d7c74", letterSpacing: ".12em", marginBottom: 8 } }, zh ? "拖动箱高 · 零涨价看亏转盈" : "DRAG BOX HEIGHT"),
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 } },
            h("div", null, h("span", { className: "opg-hnum" }, Number(inputs.height_cm).toFixed(1)), h("span", { style: { marginLeft: 4, color: "#7d7c74" } }, "cm")),
            p && h("span", { style: { font: "11px ui-monospace,Menlo,monospace", color: "#7d7c74" } }, p.ogl.volumetric_triggered ? `DIM ${p.ogl.vol_g}g` : (zh ? "按实重" : "Actual wt")),
          ),
          h("input", { type: "range", min: 8, max: Math.max(40, Math.ceil(inputs.height_cm + 8)), step: 0.1, value: inputs.height_cm, onChange: (e) => upd("height_cm", e.target.value), style: { width: "100%", accentColor: "#111" } }),
          trim
            ? h("button", { className: "opg-btn", onClick: () => upd("height_cm", trim.target_height_cm) }, zh ? `压到 ${trim.target_height_cm} cm · 省 ${fmt(trim.freight_saved_cny)} →` : `Trim to ${trim.target_height_cm} cm →`)
            : h("div", { style: { marginTop: 22, font: "11px ui-monospace,Menlo,monospace", color: "#166534" } }, zh ? "● 已按实重计费" : "● Actual weight"),
          error && h("div", { style: { marginTop: 12, color: "#c4281c", fontSize: 12 } }, error),
        ),
        p && h("div", { className: `opg-verdict ${p27 < 0 ? "is-loss" : "is-safe"}` },
          h("div", { style: { display: "flex", justifyContent: "space-between", font: "10px ui-monospace,Menlo,monospace", color: "#7d7c74" } },
            h("span", null, zh ? "2027 新税单件净利" : "2027 NET / UNIT"),
            h("span", null, (p.ogl.tier || "OVER").split("（")[0]),
          ),
          h("div", { className: "opg-vnum" }, fmt(p27)),
          h("div", { style: { font: "11px ui-monospace,Menlo,monospace", color: "#4b4b46" } }, `2026 ${fmt(p.profit_2026_cny)} → ${zh ? "新税扣" : "VAT"} ${fmt(vat)}`),
          c && h("div", { className: "opg-bar" },
            [["#111", c.purchase + c.domestic], ["#6e6d66", c.freight], ["#c9c6bb", fees + vat], [p27 >= 0 ? "#166534" : "#c4281c", Math.abs(p27)]].map(([col, v], i) =>
              h("div", { key: i, className: "opg-seg", style: { width: `${(v / scale * 100).toFixed(2)}%`, background: col } }),
            ),
          ),
          h("div", { className: "opg-micro" },
            h("div", null, h("div", { style: { font: "10px ui-monospace,Menlo,monospace", color: "#7d7c74" } }, zh ? "保本价" : "BREAKEVEN"), h("div", { style: { font: "700 19px DIN Alternate,Inter,sans-serif" } }, fmt(p.vat_2027.breakeven_2027_cny))),
            h("div", null, h("div", { style: { font: "10px ui-monospace,Menlo,monospace", color: "#7d7c74" } }, zh ? "保利需涨" : "SAFE HIKE"), h("div", { style: { font: "700 19px DIN Alternate,Inter,sans-serif" } }, hike?.rounds_needed ? `+${hike.total_hike_pct}% · ${hike.rounds_needed}r` : "—")),
            h("div", null, h("div", { style: { font: "10px ui-monospace,Menlo,monospace", color: "#7d7c74" } }, zh ? "压箱净省*" : "REPACK*"), h("div", { style: { font: "700 19px DIN Alternate,Inter,sans-serif" } }, best && trim ? fmt(best.net_gain_per_unit_cny) : "—")),
          ),
        ),
      ),
      h("div", { style: { marginTop: 40, borderTop: "1px solid #dcd9cf", paddingTop: 22 } },
        h("div", { className: "opg-tabs", style: { marginBottom: 18 } },
          [["compare", zh ? "对比与报价" : "Compare"], ["case25", zh ? "25 款真实货" : "25 Real SKUs"]].map(([id, lbl]) =>
            h("button", { key: id, className: `opg-tab${view === id ? " active" : ""}`, onClick: () => setView(id) }, lbl),
          ),
        ),
        view === "compare" && p && h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 28 } },
          h("table", { className: "opg-table" },
            h("thead", null, h("tr", null, h("th", null, zh ? "对比项" : "CHECK"), h("th", null, zh ? "普通 AI" : "CHATBOT"), h("th", { style: { textAlign: "right" } }, zh ? "代码" : "ARBITER"))),
            h("tbody", null,
              h("tr", null, h("td", null, zh ? "税基" : "VAT"), h("td", null, h("span", { className: "opg-tag", style: { color: "#c4281c", background: "#fcf0ee" } }, fmt((c.purchase + c.domestic) * inputs.vat_2027_pct / 100))), h("td", { style: { textAlign: "right" } }, h("span", { className: "opg-tag", style: { color: "#166534", background: "#eef8f1" } }, fmt(vat)))),
              h("tr", null, h("td", null, zh ? "抛重" : "DIM"), h("td", null, h("span", { className: "opg-tag", style: { color: "#c4281c", background: "#fcf0ee" } }, zh ? "漏算" : "Miss")), h("td", { style: { textAlign: "right" } }, h("span", { className: "opg-tag", style: { color: "#9a5806", background: "#fdf7ea" } }, p.ogl.volumetric_triggered ? `${p.ogl.vol_g}g` : "OK"))),
              h("tr", null, h("td", null, zh ? "涨价" : "Hike"), h("td", null, h("span", { className: "opg-tag", style: { color: "#c4281c", background: "#fcf0ee" } }, zh ? "掉绿标" : "1-shot")), h("td", { style: { textAlign: "right" } }, h("span", { className: "opg-tag", style: { color: "#166534", background: "#eef8f1" } }, `${hike?.rounds_needed || 0}r ≤9.5%`))),
            ),
          ),
          h("table", { className: "opg-table" },
            h("thead", null, h("tr", null, h("th", null, "MOQ*"), h("th", { style: { textAlign: "right" } }, zh ? "成本" : "COST"), h("th", { style: { textAlign: "right" } }, zh ? "净省" : "NET"))),
            h("tbody", null, quote?.quotes?.length
              ? quote.quotes.map((q) => h("tr", { key: q.moq }, h("td", null, h("b", null, q.moq), q.recommended ? " · 优选" : ""), h("td", { style: { textAlign: "right" } }, fmt(q.effective_repack_cost_cny)), h("td", { style: { textAlign: "right", fontWeight: 700, color: q.net_gain_per_unit_cny >= 0 ? "#166534" : "#c4281c" } }, fmt(q.net_gain_per_unit_cny))))
              : h("tr", null, h("td", { colSpan: 3, style: { color: "#7d7c74" } }, zh ? "无需压箱" : "No repack needed")),
            ),
          ),
        ),
        view === "case25" && realCase && h("div", { style: { maxHeight: 300, overflow: "auto", background: "#fff", border: "1px solid #dcd9cf" } },
          h("table", { className: "opg-table" },
            h("tbody", null, sortedReal.map((it) => h("tr", {
              key: it.id, style: { cursor: "pointer" },
              onClick: () => setInputs({ sku: it.id, purchase_cny: it.purchase_cny, domestic_cny: 0, sale_price_cny: it.sale_price_cny, commission_pct: it.commission_pct, weight_g: it.weight_g, length_cm: it.length_cm, width_cm: it.width_cm, height_cm: it.height_cm, vat_2027_pct: 22 }),
            },
              h("td", { style: { fontFamily: "monospace" } }, it.id),
              h("td", null, zh ? it.label_cn : it.label_en),
              h("td", { style: { textAlign: "right" } }, fmt(it.profit_2026_cny)),
              h("td", { style: { textAlign: "right", fontWeight: 700, color: it.profit_2027_no_hike_cny < 0 ? "#c4281c" : "#166534" } }, fmt(it.profit_2027_no_hike_cny)),
            ))),
          ),
        ),
      ),
    ),
  );
}

if (host.route?.add && host.menu?.add) {
  mod.route = host.route.add(PLUGIN_ID, {
    id: `${PLUGIN_ID}.dashboard`, path: ROUTE_PATH, component: OzonProfitGuardApp,
    meta: { domain: "extensions", title: (l) => (String(l).startsWith("zh") ? "俄语核价看板" : "Ozon Profit Guard"), scope: "global", layout: "workbench", navigation: "rail" },
  });
  mod.menu = host.menu.add(PLUGIN_ID, {
    id: `${PLUGIN_ID}.menu`, location: "primary.agentScoped", order: 80,
    label: () => (String(host.host.useLocale?.() || "zh").startsWith("zh") ? "俄语核价看板" : "Ozon Profit Guard"), route: ROUTE_PATH,
  });
} else if (typeof host.registerRoutes === "function") {
  host.registerRoutes(PLUGIN_ID, [{ path: ROUTE_PATH, component: OzonProfitGuardApp, label: (l) => (String(l).startsWith("zh") ? "俄语核价看板" : "Ozon Profit Guard"), title: "Ozon Profit Guard" }]);
}
