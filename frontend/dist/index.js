// Zero-build QwenPaw Console frontend entry for Ozon Profit Guard v2.3.5
// Full parity with app/dashboard.html: presets (TC-01/02/03), editable inputs drawer,
// empty-input & non-JSON guards, quoted CSV parser + per-row table + template download.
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
  tc03: { sku: "TC-03", purchase_cny: 780, domestic_cny: 10, sale_price_cny: 1800, commission_pct: 12, weight_g: 1800, length_cm: 30, width_cm: 25, height_cm: 15, vat_2027_pct: 22 },
};

const fmt = (v) => `¥${Number(v || 0).toFixed(2)}`;
function parseCsvLine(line) {
  const out = [];
  let cur = "", inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim()); cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}
async function parseJsonSafe(r, zh) {
  const txt = await r.text();
  try { return JSON.parse(txt); }
  catch { throw new Error(`HTTP ${r.status}: ${zh ? "服务未返回有效 JSON" : "Non-JSON response from server"}`); }
}

const CSS = `
.opg-root{--canvas:#f3f2ee;--surface:#fbfbf9;--raised:#fff;--field:#ebe9e4;--line:rgba(31,29,26,.09);--line-strong:rgba(31,29,26,.16);--ink:#1f1d1a;--ink-2:#5f5b55;--ink-3:#67625b;--primary:#c2412a;--ok:#456136;--ok-bg:#e2ecdc;--warn:#7a5615;--warn-bg:#f5ead3;--err:#8a3f3f;--err-bg:#f5e1df;--ease:cubic-bezier(.22,1,.36,1);background:var(--canvas);color:var(--ink);min-height:100%;font-family:"Inter","PingFang SC","Microsoft YaHei",sans-serif;font-size:14px;padding-bottom:48px}
.opg-num{font-family:Georgia,"Songti SC","Noto Serif SC","STSong",serif;font-variant-numeric:tabular-nums;font-feature-settings:"tnum","lnum";letter-spacing:-.015em}
.opg-top{display:flex;justify-content:space-between;align-items:center;padding:16px 32px;background:var(--surface);border-bottom:1px solid var(--line-strong)}
.opg-top h1{margin:0;font-family:Georgia,"Songti SC",serif;font-size:24px;letter-spacing:-.02em}
.opg-pill{font-size:12px;font-weight:600;color:var(--primary);background:#f3d6cf;padding:3px 10px;border-radius:999px}
.opg-wrap{max-width:1120px;margin:0 auto;padding:20px 32px}
.opg-guide{font-size:13.5px;color:var(--ink-2);margin-bottom:18px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.opg-tabs{display:flex;gap:24px;border-bottom:1px solid var(--line-strong);margin-bottom:24px}
.opg-tab{background:none;border:0;padding:0 0 10px;font-size:14px;color:var(--ink-3);cursor:pointer;position:relative;transition:color 180ms var(--ease)}
.opg-tab.active{color:var(--ink);font-weight:600}
.opg-tab::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--primary);transform:scaleX(0);transform-origin:left;transition:transform 260ms var(--ease)}
.opg-tab.active::after{transform:scaleX(1)}
.opg-hero{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:32px;align-items:start}
@media(max-width:860px){.opg-hero{grid-template-columns:1fr}}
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
.opg-btn{background:var(--primary);color:#fff;border:0;border-radius:999px;padding:10px 20px;font-size:13.5px;font-weight:600;cursor:pointer;margin-top:22px;transition:transform 160ms var(--ease)}
.opg-btn:hover{transform:translateY(-1px)}
.opg-ghost{background:var(--raised);color:var(--ink);border:1px solid var(--line-strong);border-radius:999px;padding:6px 14px;font-size:12.5px;cursor:pointer}
.opg-drawer{margin-top:20px;border-top:1px solid var(--line);padding-top:12px}
.opg-drawer summary{cursor:pointer;font-size:12.5px;color:var(--ink-3);list-style:none;display:flex;justify-content:space-between}
.opg-drawer summary:hover{color:var(--ink)}
.opg-fields{margin-top:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}
.opg-fields label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--ink-3);min-width:0}
.opg-fields input{width:100%;min-width:0;padding:7px 10px;border:1px solid var(--line-strong);border-radius:10px;background:var(--field);color:var(--ink);font-family:Georgia,serif;font-variant-numeric:tabular-nums;font-feature-settings:"tnum","lnum";font-size:15px}
.opg-table{width:100%;border-collapse:collapse;font-size:13.5px}
.opg-table th,.opg-table td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:left}
.opg-table th{font-size:12px;color:var(--ink-3)}
.opg-err{margin-top:10px;padding:8px 12px;border-radius:10px;background:var(--err-bg);color:var(--err);font-size:13px}
.opg-foot{margin-top:28px;font-size:12px;color:var(--ink-3);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}
.opg-tag{display:inline-block;font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:999px}
@media (prefers-reduced-motion:reduce){.opg-root *{transition-duration:.01ms!important;animation-duration:.01ms!important}}
`;

function OzonProfitGuardApp() {
  const zh = String(host.host.useLocale?.() || "zh-CN").startsWith("zh");
  const [inputs, setInputs] = useState(PRESETS.tc02);
  const [bundle, setBundle] = useState(null);
  const [realCase, setRealCase] = useState(null);
  const [view, setView] = useState("compare");
  const [errMsg, setErrMsg] = useState("");
  const [csvRes, setCsvRes] = useState(null);
  const [csvErr, setCsvErr] = useState("");

  const runCalc = useCallback(async (next) => {
    const keys = ["purchase_cny", "domestic_cny", "sale_price_cny", "commission_pct", "weight_g", "vat_2027_pct", "length_cm", "width_cm", "height_cm"];
    for (const k of keys) {
      if (next[k] === "" || next[k] === null || next[k] === undefined || !Number.isFinite(Number(next[k]))) return;
    }
    const clean = { ...next };
    for (const k of keys) clean[k] = Number(next[k]);
    setErrMsg("");
    try {
      const r = await host.host.fetch(`${API_PREFIX}/api/calc`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(clean) });
      const d = await parseJsonSafe(r, zh);
      if (!r.ok) throw new Error(d.error || "Invalid input");
      setBundle(d);
    } catch (e) {
      setErrMsg(String(e?.message || e));
    }
  }, [zh]);

  useEffect(() => { void runCalc(inputs); }, [inputs, runCalc]);
  useEffect(() => {
    let alive = true;
    host.host.fetch(`${API_PREFIX}/api/case`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d) setRealCase(d); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const upd = (k, raw) => setInputs((prev) => ({ ...prev, [k]: raw }));

  const dlTemplate = () => {
    const tpl = [
      "sku_id,name,purchase_cny,domestic_cny,sale_price_cny,weight_g,length_cm,width_cm,height_cm,commission_pct",
      'TC-01,"Car Organizer, Small",58,3,100,300,20,20,10,15',
      'TC-02,"Camping Lantern, Big",65,5,240,2200,45,35,25,14',
      'TC-03,"Compact Projector, >200EUR",780,10,1800,1800,30,25,15,12',
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([tpl], { type: "text/csv;charset=utf-8" }));
    a.download = "ozon-sku-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onCsvChange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCsvErr(""); setCsvRes(null);
    try {
      const lines = (await f.text()).replace(/^\uFEFF/, "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (lines.length < 2) throw new Error(zh ? "CSV 至少需要表头和 1 行数据" : "Need header + 1 row");
      const hdr = parseCsvLine(lines[0]).map((s) => s.trim().toLowerCase());
      const col = (...n) => hdr.findIndex((x) => n.includes(x));
      const iP = col("purchase_cny", "purchase", "cost"), iS = col("sale_price_cny", "sale_price", "price");
      if (iP < 0 || iS < 0) throw new Error(zh ? "缺少 purchase_cny 或 sale_price_cny 列" : "Missing purchase_cny / sale_price_cny");
      const skus = [];
      let skipped = 0;
      for (let i = 1; i < Math.min(lines.length, 501); i++) {
        const cols = parseCsvLine(lines[i]);
        const pVal = Number(cols[iP]), sVal = Number(cols[iS]);
        if (!Number.isFinite(pVal) || !Number.isFinite(sVal) || pVal < 0 || sVal <= 0) { skipped++; continue; }
        const g = (...n) => { const k = col(...n); if (k < 0 || cols[k] === undefined || cols[k] === "") return undefined; const nv = Number(cols[k]); return Number.isFinite(nv) ? nv : undefined; };
        skus.push({ sku_id: cols[col("sku_id", "sku", "id")] || `SKU-${i}`, name: cols[col("name", "title")] || `Item ${i}`, purchase_cny: pVal, sale_price_cny: sVal, domestic_cny: g("domestic_cny", "domestic") ?? 0, weight_g: g("weight_g", "weight") ?? 300, length_cm: g("length_cm", "length") ?? 20, width_cm: g("width_cm", "width") ?? 20, height_cm: g("height_cm", "height") ?? 10, commission_pct: g("commission_pct", "commission") ?? 12 });
      }
      if (!skus.length) throw new Error(zh ? `没有有效商品行（跳过 ${skipped} 行异常数据）` : `No valid rows (${skipped} skipped)`);
      const vatNow = Number.isFinite(Number(inputs.vat_2027_pct)) && inputs.vat_2027_pct !== "" ? Number(inputs.vat_2027_pct) : 22;
      const r = await host.host.fetch(`${API_PREFIX}/api/batch`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skus, vat_2027_pct: vatNow }) });
      const d = await parseJsonSafe(r, zh);
      if (!r.ok) throw new Error(d.error || "Batch failed");
      const rawMap = Object.fromEntries(skus.map((s) => [s.sku_id, s]));
      setCsvRes({ ...d, skipped, vatNow, rawMap, sorted: [...(d.items || [])].sort((a, b) => a.profit_2027_no_hike_cny - b.profit_2027_no_hike_cny) });
    } catch (err) {
      setCsvErr(String(err?.message || err));
    } finally {
      e.target.value = "";
    }
  };

  const p = bundle?.profit, opt = bundle?.optimizer, hike = bundle?.hike, quote = bundle?.quote;
  const trim = opt?.box_micro_trim;
  const p27 = p?.vat_2027?.profit_if_no_hike_cny ?? 0;
  const c = p?.costs_2026_cny;
  const vat = p?.vat_2027?.vat_cost_at_current_price_cny ?? 0;
  const fees = c ? c.commission + c.acquiring_and_contract + c.extra + c.elec_service_fee : 0;
  const scale = p && c ? Math.max(1, p.sale_price_cny, c.total + vat) : 1;
  const hNum = Number(inputs.height_cm) || 0;
  const wNum = Number(inputs.weight_g) || 0;
  const extraKg = p ? ((p.ogl.vol_g - wNum) / 1000).toFixed(1) : "0.0";
  const sortedReal = realCase ? [...realCase.items].sort((a, b) => a.profit_2027_no_hike_cny - b.profit_2027_no_hike_cny) : [];

  const fieldDefs = [
    ["purchase_cny", zh ? "进价 ¥" : "Cost ¥", 0.5],
    ["domestic_cny", zh ? "国内段 ¥" : "Domestic ¥", 0.5],
    ["sale_price_cny", zh ? "售价 ¥" : "Retail ¥", 1],
    ["commission_pct", zh ? "佣金 %" : "Comm %", 0.5],
    ["weight_g", zh ? "实重 g" : "Weight g", 10],
    ["vat_2027_pct", zh ? "税率 %" : "VAT %", 1],
    ["length_cm", zh ? "箱长 cm" : "Length cm", 0.5],
    ["width_cm", zh ? "箱宽 cm" : "Width cm", 0.5],
  ];

  return h("div", { className: "opg-root" },
    h("style", null, CSS),
    h("div", { className: "opg-top" },
      h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
        h("h1", null, "Ozon Profit Guard"),
        h("span", { className: "opg-pill" }, zh ? "2027 年 22% 税率" : "22% VAT"),
      ),
      h("span", { style: { fontSize: 12.5, color: "#67625b" } }, zh ? "本地计算 · 博乐叔叔" : "v2.3.5"),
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
          h("div", { style: { fontSize: 12.5, color: "#67625b", marginBottom: 10 } }, zh ? "外箱高度" : "Box height"),
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 } },
            h("div", null, h("span", { className: "opg-num", style: { fontSize: 44, fontWeight: 700 } }, hNum.toFixed(1)), h("span", { style: { marginLeft: 4, color: "#67625b" } }, "cm")),
            p && h("span", { style: { fontSize: 12.5, color: "#67625b" } }, p.ogl.volumetric_triggered ? (zh ? `按体积多算 ${extraKg} kg` : `DIM +${extraKg} kg`) : (zh ? "按实重计费" : "Actual wt")),
          ),
          h("input", { type: "range", min: 8, max: Math.max(40, Math.ceil(hNum + 8)), step: 0.1, value: hNum, onChange: (e) => upd("height_cm", Number(e.target.value)), style: { width: "100%", accentColor: "#c2412a" } }),
          trim
            ? h("button", { className: "opg-btn", onClick: () => upd("height_cm", trim.target_height_cm) }, zh ? `压到 ${trim.target_height_cm} cm，省 ${fmt(trim.freight_saved_cny)} →` : `Trim to ${trim.target_height_cm} cm →`)
            : h("div", { style: { marginTop: 22, fontSize: 13, fontWeight: 600, color: "#456136" } }, zh ? "● 已按实重计费，没有额外体积费" : "● No extra volumetric fee"),
          errMsg && h("div", { className: "opg-err" }, errMsg),
          h("details", { className: "opg-drawer" },
            h("summary", null, h("span", null, zh ? "修改成本和尺寸" : "Edit price & dimensions"), h("span", null, "▾")),
            h("div", { className: "opg-fields" },
              fieldDefs.map(([k, lbl, step]) => h("label", { key: k }, lbl, h("input", { type: "number", step, value: inputs[k], onChange: (e) => upd(k, e.target.value) }))),
            ),
          ),
        ),
        p && h("div", { className: `opg-verdict ${p27 < 0 ? "is-loss" : "is-safe"}` },
          h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#5f5b55" } },
            h("span", null, zh ? "加收 22% 税后单件净利" : "2027 net / unit"),
            h("span", null, p.ogl.volumetric_triggered ? (zh ? "大件，按体积重计费" : "Volumetric") : (zh ? "按实重计费" : "Actual wt")),
          ),
          h("div", { className: "opg-vnum opg-num" }, fmt(p27)),
          h("div", { className: "opg-num", style: { fontSize: 13.5, color: "#5f5b55" } }, zh ? `2026 年 ${fmt(p.profit_2026_cny)} · 扣税 ${fmt(vat)}（含税售价 22/122）` : `2026 ${fmt(p.profit_2026_cny)} → VAT ${fmt(vat)}`),
          c && h("div", { className: "opg-bar" },
            [["#1f1d1a", c.purchase + c.domestic], ["#7a746c", c.freight], ["#c9c4b9", fees + vat], [p27 >= 0 ? "#456136" : "#8a3f3f", Math.abs(p27)]].map(([col, v], i) =>
              h("div", { key: i, className: "opg-seg", style: { width: `${(v / scale * 100).toFixed(2)}%`, background: col } }),
            ),
          ),
          h("div", { className: "opg-micro" },
            h("div", null, h("div", { style: { fontSize: 12, color: "#67625b" } }, zh ? "保本价" : "Breakeven"), h("div", { className: "opg-num", style: { fontSize: 22, fontWeight: 700 } }, fmt(p.vat_2027.breakeven_2027_cny))),
            h("div", null, h("div", { style: { fontSize: 12, color: "#67625b" } }, zh ? "不换箱需涨" : "Hike"), h("div", { className: "opg-num", style: { fontSize: 22, fontWeight: 700 } }, hike?.rounds_needed ? `+${hike.total_hike_pct}% · ${hike.rounds_needed}轮` : "—")),
            h("div", null, h("div", { style: { fontSize: 12, color: "#67625b" } }, zh ? "压箱可省" : "Saved"), h("div", { className: "opg-num", style: { fontSize: 22, fontWeight: 700 } }, trim ? fmt(trim.freight_saved_cny) : "¥0.00")),
          ),
        ),
      ),
      h("div", { style: { marginTop: 32 } },
        h("div", { className: "opg-tabs", style: { marginBottom: 16 } },
          [["compare", zh ? "跟直接问 AI 差在哪" : "Why not chatbots?"], ["case25", zh ? "25 款在售实测" : "25 Real SKUs"], ["csv", zh ? "导入 CSV" : "Upload CSV"]].map(([id, lbl]) =>
            h("button", { key: id, className: `opg-tab${view === id ? " active" : ""}`, onClick: () => setView(id) }, lbl),
          ),
        ),
        view === "compare" && p && h("div", { className: "opg-card" },
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 28 } },
            h("table", { className: "opg-table" },
              h("tbody", null,
                h("tr", null, h("td", null, zh ? "税额口径" : "Tax formula"), h("td", { className: "opg-num", style: { color: "#8a3f3f" } }, fmt((c.purchase + c.domestic) * (Number(inputs.vat_2027_pct) || 22) / 100)), h("td", { className: "opg-num", style: { textAlign: "right", color: "#456136", fontWeight: 700 } }, fmt(vat))),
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
        view === "case25" && realCase && h("div", { className: "opg-card", style: { maxHeight: 320, overflow: "auto" } },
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
        view === "csv" && h("div", { className: "opg-card" },
          h("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 12 } },
            h("input", { type: "file", accept: ".csv,text/csv", onChange: onCsvChange }),
            h("button", { type: "button", className: "opg-ghost", onClick: dlTemplate }, zh ? "下载 CSV 模板" : "CSV Template"),
            h("span", { style: { fontSize: 12.5, color: "#67625b" } }, zh ? "本地计算，不上传数据（最多 500 行，支持含逗号的商品名称）" : "Runs locally · max 500 rows · quoted CSV supported"),
          ),
          csvErr && h("div", { className: "opg-err" }, csvErr),
          csvRes && h("div", null,
            h("div", { style: { display: "flex", gap: 22, flexWrap: "wrap", fontSize: 14, marginBottom: 12 } },
              h("span", null, h("strong", { className: "opg-num" }, csvRes.summary.total), " SKU"),
              h("span", { style: { color: "#8a3f3f" } }, h("strong", { className: "opg-num" }, csvRes.summary.critical), zh ? " 亏损" : " Loss"),
              h("span", { style: { color: "#7a5615" } }, h("strong", { className: "opg-num" }, csvRes.summary.warning), zh ? " 偏薄" : " Warn"),
              h("span", { style: { color: "#456136" } }, h("strong", { className: "opg-num" }, csvRes.summary.safe), zh ? " 安全" : " Safe"),
              csvRes.skipped > 0 && h("span", { style: { fontSize: 12, color: "#67625b" } }, zh ? `已跳过 ${csvRes.skipped} 行无效数据` : `skipped ${csvRes.skipped}`),
            ),
            h("div", { style: { maxHeight: 300, overflow: "auto" } },
              h("table", { className: "opg-table" },
                h("thead", null, h("tr", null, h("th", null, "SKU"), h("th", null, zh ? "商品" : "Item"), h("th", { style: { textAlign: "right" } }, "2026"), h("th", { style: { textAlign: "right" } }, "2027"), h("th", { style: { textAlign: "right" } }, zh ? "目标价" : "Target"), h("th", null, zh ? "状态" : "Status"))),
                h("tbody", null, csvRes.sorted.map((it) => h("tr", {
                  key: it.sku_id, style: { cursor: "pointer" },
                  onClick: () => { const src = csvRes.rawMap[it.sku_id]; if (src) setInputs({ ...src, sku: src.sku_id, vat_2027_pct: csvRes.vatNow }); },
                },
                  h("td", null, it.sku_id),
                  h("td", null, it.name),
                  h("td", { className: "opg-num", style: { textAlign: "right" } }, fmt(it.profit_2026_cny)),
                  h("td", { className: "opg-num", style: { textAlign: "right", fontWeight: 700, color: it.profit_2027_no_hike_cny < 0 ? "#8a3f3f" : "#456136" } }, fmt(it.profit_2027_no_hike_cny)),
                  h("td", { className: "opg-num", style: { textAlign: "right" } }, fmt(it.suggest_price_2027_cny)),
                  h("td", null, h("span", { className: "opg-tag", style: it.risk_level === "CRITICAL" ? { background: "#f5e1df", color: "#8a3f3f" } : it.risk_level === "WARNING" ? { background: "#f5ead3", color: "#7a5615" } : { background: "#e2ecdc", color: "#456136" } }, it.risk_level === "CRITICAL" ? (zh ? "亏损" : "LOSS") : it.risk_level === "WARNING" ? (zh ? "偏薄" : "WARN") : (zh ? "安全" : "SAFE"))),
                ))),
              ),
            ),
          ),
        ),
      ),
      h("footer", { className: "opg-foot" },
        h("span", null, zh ? "* 纸箱起订量报价为演示数据，仅作对比参考，不产生真实下单。25 款商品为自有店铺脱敏数据（国内贴标按 ¥0 计，不含广告费）。" : "* Demo carton rates (not real orders) · 25 de-identified store SKUs"),
        h("span", null, "v2.3.5"),
      ),
    ),
  );
}

if (host.route?.add && host.menu?.add) {
  mod.route = host.route.add(PLUGIN_ID, {
    id: `${PLUGIN_ID}.dashboard`, path: ROUTE_PATH, component: OzonProfitGuardApp,
    meta: { domain: "extensions", title: (l) => (String(l).startsWith("zh") ? "俄语核价工具" : "Ozon Profit Guard"), scope: "global", layout: "workbench", navigation: "rail" },
  });
  mod.menu = host.menu.add(PLUGIN_ID, {
    id: `${PLUGIN_ID}.menu`, location: "primary.agentScoped", order: 80,
    label: () => (String(host.host.useLocale?.() || "zh").startsWith("zh") ? "俄语核价工具" : "Ozon Profit Guard"), route: ROUTE_PATH,
  });
} else if (typeof host.registerRoutes === "function") {
  host.registerRoutes(PLUGIN_ID, [{ path: ROUTE_PATH, component: OzonProfitGuardApp, label: (l) => (String(l).startsWith("zh") ? "俄语核价工具" : "Ozon Profit Guard"), title: "Ozon Profit Guard" }]);
}
