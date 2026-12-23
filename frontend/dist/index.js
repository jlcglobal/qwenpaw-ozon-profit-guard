// Zero-build QwenPaw Console frontend entry for Ozon Profit Guard v2.3.2
// Aligned with JLCPro theme-tokens.css: 宣纸 · 墨砚 · 朱砂印 + Georgia tnum/lnum serif numbers.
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
.opg-root{--canvas:#f3f2ee;--surface:#fbfbf9;--raised:#fff;--field:#ebe9e4;--line:rgba(31,29,26,.09);--line-strong:rgba(31,29,26,.16);--ink:#1f1d1a;--ink-2:#5f5b55;--ink-3:#67625b;--primary:#c2412a;--ok:#456136;--ok-bg:#e2ecdc;--warn:#7a5615;--warn-bg:#f5ead3;--err:#8a3f3f;--err-bg:#f5e1df;--ease:cubic-bezier(.22,1,.36,1);background:var(--canvas);color:var(--ink);min-height:100%;font-family:"Inter","PingFang SC","Microsoft YaHei",sans-serif;padding-bottom:48px}
.opg-num{font-family:Georgia,"Songti SC","Noto Serif SC","STSong",serif;font-variant-numeric:tabular-nums;font-feature-settings:"tnum","lnum";letter-spacing:-.015em}
.opg-top{display:flex;justify-content:space-between;align-items:center;padding:16px 32px;background:var(--surface);border-bottom:1px solid var(--line-strong)}
.opg-top h1{margin:0;font-family:Georgia,"Songti SC",serif;font-size:23px;letter-spacing:-.02em}
.opg-pill{font-size:11px;font-weight:600;color:var(--primary);background:#f3d6cf;padding:3px 10px;border-radius:999px}
.opg-wrap{max-width:1120px;margin:0 auto;padding:20px 32px}
.opg-guide{font-size:12.5px;color:var(--ink-2);margin-bottom:18px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.opg-tabs{display:flex;gap:24px;border-bottom:1px solid var(--line-strong);margin-bottom:24px}
.opg-tab{background:none;border:0;padding:0 0 10px;font-size:13.5px;color:var(--ink-3);cursor:pointer;position:relative;transition:color 180ms var(--ease)}
.opg-tab.active{color:var(--ink);font-weight:600}
.opg-tab::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--primary);transform:scaleX(0);transform-origin:left;transition:transform 260ms var(--ease)}
.opg-tab.active::after{transform:scaleX(1)}
.opg-hero{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:32px;align-items:start}
.opg-card{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:24px 26px;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 14px 30px -22px rgba(31,29,26,.22)}
.opg-verdict{border-radius:20px;padding:26px 30px;border:1px solid var(--line);background:var(--surface);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 14px 30px -22px rgba(31,29,26,.22);transition:background 300ms var(--ease),border-color 300ms var(--ease)}
.opg-verdict.is-loss{background:var(--err-bg);border-color:rgba(138,63,63,.22)}
.opg-verdict.is-safe{background:var(--ok-bg);border-color:rgba(69,97,54,.24)}
.opg-vnum{font-size:62px;font-weight:700;line-height:1.06;margin:10px 0 6px;transition:color 220ms var(--ease)}
.opg-verdict.is-loss .opg-vnum{color:var(--err)}
.opg-verdict.is-safe .opg-vnum{color:var(--ok)}
.opg-bar{margin-top:20px;display:flex;height:8px;background:rgba(31,29,26,.08);border-radius:999px;overflow:hidden}
.opg-seg{height:100%;transition:width 280ms var(--ease)}
.opg-micro{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line-strong);margin-top:20px;padding-top:14px;gap:10px}
.opg-btn{background:var(--primary);color:#fff;border:0;border-radius:999px;padding:10px 20px;font-size:13px;font-weight:600;cursor:pointer;margin-top:22px;transition:transform 160ms var(--ease)}
.opg-btn:hover{transform:translateY(-1px)}
.opg-table{width:100%;border-collapse:collapse;font-size:13px}
.opg-table th,.opg-table td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:left}
.opg-table th{font-size:11.5px;color:var(--ink-3)}
@media (prefers-reduced-motion:reduce){.opg-root *{transition-duration:.01ms!important;animation-duration:.01ms!important}}
`;

function OzonProfitGuardApp() {
  const zh = String(host.host.useLocale?.() || "zh-CN").startsWith("zh");
  const [inputs, setInputs] = useState(PRESETS.tc02);
  const [bundle, setBundle] = useState(null);
  const [realCase, setRealCase] = useState(null);
  const [view, setView] = useState("compare");

  const runCalc = useCallback(async (next) => {
    try {
      const r = await host.host.fetch(`${API_PREFIX}/api/calc`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      if (r.ok) setBundle(await r.json());
    } catch (_) {}
  }, []);

  useEffect(() => { void runCalc(inputs); }, [inputs, runCalc]);
  useEffect(() => {
    let alive = true;
    host.host.fetch(`${API_PREFIX}/api/case`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d) setRealCase(d); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const upd = (k, v) => setInputs((prev) => ({ ...prev, [k]: Number(v) }));
  const p = bundle?.profit, opt = bundle?.optimizer, hike = bundle?.hike, quote = bundle?.quote;
  const trim = opt?.box_micro_trim;
  const p27 = p?.vat_2027?.profit_if_no_hike_cny ?? 0;
  const c = p?.costs_2026_cny;
  const vat = p?.vat_2027?.vat_cost_at_current_price_cny ?? 0;
  const fees = c ? c.commission + c.acquiring_and_contract + c.extra + c.elec_service_fee : 0;
  const scale = p && c ? Math.max(1, p.sale_price_cny, c.total + vat) : 1;
  const extraKg = p ? ((p.ogl.vol_g - inputs.weight_g) / 1000).toFixed(1) : "0.0";
  const sortedReal = realCase ? [...realCase.items].sort((a, b) => a.profit_2027_no_hike_cny - b.profit_2027_no_hike_cny) : [];

  return h("div", { className: "opg-root" },
    h("style", null, CSS),
    h("div", { className: "opg-top" },
      h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
        h("h1", null, "Ozon Profit Guard"),
        h("span", { className: "opg-pill" }, zh ? "2027 年 22% 税率" : "22% VAT"),
      ),
      h("span", { style: { fontSize: 12, color: "#67625b" } }, zh ? "本地计算 · 博乐叔叔" : "v2.3.2"),
    ),
    h("div", { className: "opg-wrap" },
      h("div", { className: "opg-guide" }, zh ? "① 选个商品 → ② 拖动滑块调低箱高 → ③ 看右侧盈亏变化" : "① Pick item → ② Drag slider → ③ Loss flips to profit"),
      h("div", { className: "opg-tabs" },
        [["tc02", zh ? "露营灯（按体积计费）" : "Lantern"], ["tc01", zh ? "车载收纳盒（小件）" : "Light"], ["tc03", zh ? "投影仪（超 €200）" : "Over €200"]].map(([id, lbl]) =>
          h("button", { key: id, className: `opg-tab${inputs.sku === PRESETS[id].sku ? " active" : ""}`, onClick: () => setInputs(PRESETS[id]) }, lbl),
        ),
      ),
      h("div", { className: "opg-hero" },
        h("div", { className: "opg-card" },
          h("div", { style: { fontSize: 12, color: "#67625b", marginBottom: 10 } }, zh ? "外箱高度" : "Box height"),
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 } },
            h("div", null, h("span", { className: "opg-num", style: { fontSize: 44, fontWeight: 700 } }, Number(inputs.height_cm).toFixed(1)), h("span", { style: { marginLeft: 4, color: "#67625b" } }, "cm")),
            p && h("span", { style: { fontSize: 12, color: "#67625b" } }, p.ogl.volumetric_triggered ? (zh ? `按体积多算 ${extraKg} kg` : `DIM +${extraKg} kg`) : (zh ? "按实重计费" : "Actual wt")),
          ),
          h("input", { type: "range", min: 8, max: Math.max(40, Math.ceil(inputs.height_cm + 8)), step: 0.1, value: inputs.height_cm, onChange: (e) => upd("height_cm", e.target.value), style: { width: "100%", accentColor: "#c2412a" } }),
          trim
            ? h("button", { className: "opg-btn", onClick: () => upd("height_cm", trim.target_height_cm) }, zh ? `压到 ${trim.target_height_cm} cm，省 ${fmt(trim.freight_saved_cny)} →` : `Trim to ${trim.target_height_cm} cm →`)
            : h("div", { style: { marginTop: 22, fontSize: 12.5, fontWeight: 600, color: "#456136" } }, zh ? "● 已按实重计费，没有额外体积费" : "● No extra volumetric fee"),
        ),
        p && h("div", { className: `opg-verdict ${p27 < 0 ? "is-loss" : "is-safe"}` },
          h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, color: "#5f5b55" } },
            h("span", null, zh ? "加收 22% 税后单件净利" : "2027 net / unit"),
            h("span", null, p.ogl.volumetric_triggered ? (zh ? "大件，按体积重计费" : "Volumetric") : (zh ? "按实重计费" : "Actual wt")),
          ),
          h("div", { className: "opg-vnum opg-num" }, fmt(p27)),
          h("div", { className: "opg-num", style: { fontSize: 13, color: "#5f5b55" } }, zh ? `2026 年 ${fmt(p.profit_2026_cny)} · 扣税 ${fmt(vat)}（含税售价 22/122）` : `2026 ${fmt(p.profit_2026_cny)} → VAT ${fmt(vat)}`),
          c && h("div", { className: "opg-bar" },
            [["#1f1d1a", c.purchase + c.domestic], ["#7a746c", c.freight], ["#c9c4b9", fees + vat], [p27 >= 0 ? "#456136" : "#8a3f3f", Math.abs(p27)]].map(([col, v], i) =>
              h("div", { key: i, className: "opg-seg", style: { width: `${(v / scale * 100).toFixed(2)}%`, background: col } }),
            ),
          ),
          h("div", { className: "opg-micro" },
            h("div", null, h("div", { style: { fontSize: 11.5, color: "#67625b" } }, zh ? "保本价" : "Breakeven"), h("div", { className: "opg-num", style: { fontSize: 21, fontWeight: 700 } }, fmt(p.vat_2027.breakeven_2027_cny))),
            h("div", null, h("div", { style: { fontSize: 11.5, color: "#67625b" } }, zh ? "不换箱需涨" : "Hike"), h("div", { className: "opg-num", style: { fontSize: 21, fontWeight: 700 } }, hike?.rounds_needed ? `+${hike.total_hike_pct}% · ${hike.rounds_needed}轮` : "—")),
            h("div", null, h("div", { style: { fontSize: 11.5, color: "#67625b" } }, zh ? "压箱可省" : "Saved"), h("div", { className: "opg-num", style: { fontSize: 21, fontWeight: 700 } }, trim ? fmt(trim.freight_saved_cny) : "¥0.00")),
          ),
        ),
      ),
      h("div", { style: { marginTop: 32 } },
        h("div", { className: "opg-tabs", style: { marginBottom: 16 } },
          [["compare", zh ? "跟直接问 AI 差在哪" : "Why not chatbots?"], ["case25", zh ? "25 款在售实测" : "25 Real SKUs"]].map(([id, lbl]) =>
            h("button", { key: id, className: `opg-tab${view === id ? " active" : ""}`, onClick: () => setView(id) }, lbl),
          ),
        ),
        view === "compare" && p && h("div", { className: "opg-card" },
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 28 } },
            h("table", { className: "opg-table" },
              h("tbody", null,
                h("tr", null, h("td", null, zh ? "税额口径" : "Tax formula"), h("td", { className: "opg-num", style: { color: "#8a3f3f" } }, fmt((c.purchase + c.domestic) * inputs.vat_2027_pct / 100)), h("td", { className: "opg-num", style: { textAlign: "right", color: "#456136", fontWeight: 700 } }, fmt(vat))),
                h("tr", null, h("td", null, zh ? "体积重运费" : "Volume fee"), h("td", { style: { color: "#8a3f3f" } }, zh ? "经常漏算" : "Missed"), h("td", { className: "opg-num", style: { textAlign: "right", color: "#7a5615" } }, p.ogl.volumetric_triggered ? `+${extraKg} kg` : "OK")),
                h("tr", null, h("td", null, zh ? "调价方式" : "Hike"), h("td", { style: { color: "#8a3f3f" } }, zh ? "一次涨价易掉权重" : "1-shot"), h("td", { className: "opg-num", style: { textAlign: "right", color: "#456136", fontWeight: 700 } }, zh ? `分 ${hike?.rounds_needed || 0} 轮调` : `${hike?.rounds_needed || 0}r`)),
              ),
            ),
            h("table", { className: "opg-table" },
              h("tbody", null, quote?.quotes?.length
                ? quote.quotes.map((q) => h("tr", { key: q.moq }, h("td", { className: "opg-num" }, `${q.moq} 个（演示）`), h("td", { className: "opg-num", style: { textAlign: "right" } }, fmt(q.effective_repack_cost_cny)), h("td", { className: "opg-num", style: { textAlign: "right", fontWeight: 700, color: q.net_gain_per_unit_cny >= 0 ? "#456136" : "#8a3f3f" } }, fmt(q.net_gain_per_unit_cny))))
                : h("tr", null, h("td", { colSpan: 3, style: { color: "#67625b" } }, zh ? "当前无需换箱" : "No repack needed")),
              ),
            ),
          ),
        ),
        view === "case25" && realCase && h("div", { className: "opg-card", style: { maxHeight: 300, overflow: "auto" } },
          h("table", { className: "opg-table" },
            h("tbody", null, sortedReal.map((it) => h("tr", {
              key: it.id, style: { cursor: "pointer" },
              onClick: () => setInputs({ sku: it.id, purchase_cny: it.purchase_cny, domestic_cny: 0, sale_price_cny: it.sale_price_cny, commission_pct: it.commission_pct, weight_g: it.weight_g, length_cm: it.length_cm, width_cm: it.width_cm, height_cm: it.height_cm, vat_2027_pct: 22 }),
            },
              h("td", null, it.id),
              h("td", null, zh ? it.label_cn : it.label_en),
              h("td", { className: "opg-num", style: { textAlign: "right" } }, fmt(it.profit_2026_cny)),
              h("td", { className: "opg-num", style: { textAlign: "right", fontWeight: 700, color: it.profit_2027_no_hike_cny < 0 ? "#8a3f3f" : "#456136" } }, fmt(it.profit_2027_no_hike_cny)),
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
