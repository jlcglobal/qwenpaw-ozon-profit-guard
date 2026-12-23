// Zero-build QwenPaw Console frontend entry for Ozon Profit Guard v2.2.1
// Full parity with app/dashboard.html: live box-trim slider, cost bar, chatbot-vs-arbiter,
// MOQ demo carton quote, <=9.5% hike ladder, 3x3 stress matrix, 25 real SKUs, and CSV batch audit.
const host = globalThis.window?.QwenPaw;
if (!host) {
  throw new Error("QwenPaw host is unavailable");
}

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

function parseCsvRows(text) {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error("CSV needs a header row plus at least 1 data row");
  if (lines.length > 501) throw new Error("Max 500 SKU rows per batch");
  const headers = lines[0].split(",").map((s) => s.trim().toLowerCase());
  const col = (...names) => headers.findIndex((hd) => names.includes(hd));
  const iId = col("sku_id", "sku", "id");
  const iName = col("name", "title");
  const iP = col("purchase_cny", "purchase", "cost");
  const iD = col("domestic_cny", "domestic");
  const iS = col("sale_price_cny", "sale_price", "price");
  const iW = col("weight_g", "weight");
  const iL = col("length_cm", "length");
  const iWi = col("width_cm", "width");
  const iH = col("height_cm", "height");
  const iC = col("commission_pct", "commission");
  if (iP < 0 || iS < 0) throw new Error("CSV must include purchase_cny and sale_price_cny columns");
  return lines.slice(1).map((line, idx) => {
    const c = line.split(",").map((s) => s.trim());
    return {
      sku_id: iId >= 0 && c[iId] ? c[iId] : `SKU-${idx + 1}`,
      name: iName >= 0 && c[iName] ? c[iName] : `Item ${idx + 1}`,
      purchase_cny: Number(c[iP]),
      domestic_cny: iD >= 0 && c[iD] !== "" ? Number(c[iD]) : 0,
      sale_price_cny: Number(c[iS]),
      weight_g: iW >= 0 && c[iW] !== "" ? Number(c[iW]) : 300,
      length_cm: iL >= 0 && c[iL] !== "" ? Number(c[iL]) : 20,
      width_cm: iWi >= 0 && c[iWi] !== "" ? Number(c[iWi]) : 20,
      height_cm: iH >= 0 && c[iH] !== "" ? Number(c[iH]) : 10,
      commission_pct: iC >= 0 && c[iC] !== "" ? Number(c[iC]) : 12,
    };
  });
}

function OzonProfitGuardApp() {
  const locale = host.host.useLocale?.() || "zh-CN";
  const zh = String(locale).startsWith("zh");
  const [inputs, setInputs] = useState(PRESETS.tc02);
  const [bundle, setBundle] = useState(null);
  const [realCase, setRealCase] = useState(null);
  const [batchRes, setBatchRes] = useState(null);
  const [batchErr, setBatchErr] = useState("");
  const [error, setError] = useState("");

  const runCalc = useCallback(async (nextInputs) => {
    setError("");
    try {
      const resp = await host.host.fetch(`${API_PREFIX}/api/calc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextInputs),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setBundle(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void runCalc(inputs);
  }, [inputs, runCalc]);

  useEffect(() => {
    let active = true;
    host.host.fetch(`${API_PREFIX}/api/case`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (active && data) setRealCase(data); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const handleCsvFile = async (evt) => {
    const file = evt.target.files?.[0];
    if (!file) return;
    setBatchErr("");
    setBatchRes(null);
    try {
      const skus = parseCsvRows(await file.text());
      const resp = await host.host.fetch(`${API_PREFIX}/api/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skus, vat_2027_pct: inputs.vat_2027_pct }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setBatchRes(data);
    } catch (err) {
      setBatchErr(err instanceof Error ? err.message : String(err));
    }
  };

  const update = (key, value) => setInputs((prev) => ({ ...prev, [key]: Number(value) }));
  const p = bundle?.profit;
  const opt = bundle?.optimizer;
  const hike = bundle?.hike;
  const quote = bundle?.quote;
  const trim = opt?.box_micro_trim;
  const p27 = p?.vat_2027?.profit_if_no_hike_cny ?? 0;
  const c = p?.costs_2026_cny;
  const vatCost = p?.vat_2027?.vat_cost_at_current_price_cny ?? 0;
  const fees = c ? (c.commission + c.acquiring_and_contract + c.extra + c.elec_service_fee) : 0;
  const totalScale = p && c ? Math.max(1, p.sale_price_cny, c.total + vatCost) : 1;
  const naiveVat = c ? (c.purchase + c.domestic) * (inputs.vat_2027_pct / 100) : 0;

  const box = { background: "#F8F7F4", color: "#141413", minHeight: "100%", padding: "20px 24px 40px", fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif" };
  const card = { background: "#FFFFFF", border: "1px solid #DCDAD3", padding: "14px 16px" };
  const btn = (active) => ({ padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", border: "1px solid #141413", background: active ? "#141413" : "#FFFFFF", color: active ? "#F8F7F4" : "#141413" });
  const num = { fontVariantNumeric: "tabular-nums" };
  const badge = (fg, bg, txt) => h("span", { style: { display: "inline-block", fontSize: 10, fontWeight: 700, padding: "1px 6px", color: fg, background: bg, border: `1px solid ${fg}` } }, txt);

  const sortedReal = realCase ? [...realCase.items].sort((a, b) => a.profit_2027_no_hike_cny - b.profit_2027_no_hike_cny) : [];

  return h("div", { style: box },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "1.5px solid #141413", paddingBottom: 10, flexWrap: "wrap", gap: 8 } },
      h("div", null,
        h("strong", { style: { fontSize: 20 } }, "Ozon Profit Guard v2.2.1"),
        h("span", { style: { marginLeft: 10, fontSize: 12, color: "#62615B" } }, zh ? "俄语跨境 22% 增值税与压箱看板" : "22% VAT & Volumetric Repack Arbiter"),
      ),
      h("span", { style: { fontSize: 12, color: "#1F5F3A" } }, zh ? "● 零外网 · 零密钥 · Python 本地算账" : "● Zero Network · Local Python"),
    ),
    h("div", { style: { margin: "12px 0 14px", padding: "10px 14px", background: "#FFFFFF", border: "1px solid #DCDAD3", borderLeft: "3px solid #141413", fontSize: 13 } },
      zh ? "一句话听懂：跟寄大轻箱按体积多收钱、平台新税按到手价倒扣 22/122 一个道理。往左拖左边箱子高度滑块，立刻看亏钱货怎么零涨价翻回赚钱。"
         : "Think of oversized parcel billing plus 22/122 inclusive VAT. Drag the height slider left to flip a losing SKU back to profit with zero price hike.",
    ),
    h("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 } },
      h("button", { style: btn(inputs.sku === "TC-02"), onClick: () => setInputs(PRESETS.tc02) }, zh ? "TC-02 抛重露营灯" : "TC-02 Volumetric"),
      h("button", { style: btn(inputs.sku === "TC-01"), onClick: () => setInputs(PRESETS.tc01) }, zh ? "TC-01 轻量标品" : "TC-01 Light"),
      h("button", { style: btn(inputs.sku === "TC-03"), onClick: () => setInputs(PRESETS.tc03) }, zh ? "TC-03 200 欧元门槛" : "TC-03 Over €200"),
    ),
    error && h("div", { role: "alert", style: { marginBottom: 12, padding: 10, background: "#FDF2F1", color: "#B42318", border: "1px solid #B42318" } }, error),
    h("div", { style: { display: "grid", gridTemplateColumns: "330px 1fr", gap: 16, alignItems: "start" } },
      h("div", { style: card },
        h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B", borderBottom: "1px solid #DCDAD3", paddingBottom: 6, marginBottom: 10 } }, `${zh ? "参数" : "INPUTS"} · ${inputs.sku}`),
        h("div", { style: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8 } },
          [
            ["purchase_cny", zh ? "进价 (¥)" : "Purchase"],
            ["domestic_cny", zh ? "国内 (¥)" : "Domestic"],
            ["sale_price_cny", zh ? "售价 (¥)" : "Price"],
            ["commission_pct", zh ? "佣金 (%)" : "Comm %"],
            ["weight_g", zh ? "实重 (g)" : "Weight g"],
            ["vat_2027_pct", zh ? "税率 (%)" : "VAT %"],
            ["length_cm", zh ? "箱长 (cm)" : "Length"],
            ["width_cm", zh ? "箱宽 (cm)" : "Width"],
          ].map(([key, label]) =>
            h("label", { key, style: { display: "flex", flexDirection: "column", fontSize: 11, color: "#62615B", gap: 2, minWidth: 0 } },
              label,
              h("input", {
                type: "number",
                value: inputs[key],
                onChange: (e) => update(key, e.target.value),
                style: { padding: "5px 7px", border: "1px solid #DCDAD3", background: "#F8F7F4", color: "#141413", width: "100%", minWidth: 0, boxSizing: "border-box", ...num },
              }),
            ),
          ),
        ),
        h("div", { style: { marginTop: 12, padding: 10, border: "1px solid #141413", background: "#F8F7F4" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
            h("span", { style: { fontSize: 12, fontWeight: 600 } }, zh ? "外箱高度（拖我压箱）" : "Box Height"),
            h("strong", { style: { fontSize: 18, ...num } }, `${Number(inputs.height_cm).toFixed(1)} cm`),
          ),
          h("input", {
            type: "range", min: 6, max: Math.max(45, Math.ceil(inputs.height_cm + 5)), step: 0.1,
            value: inputs.height_cm,
            onChange: (e) => update("height_cm", e.target.value),
            style: { width: "100%", accentColor: "#141413" },
          }),
          trim && h("button", {
            onClick: () => update("height_cm", trim.target_height_cm),
            style: { ...btn(false), width: "100%", marginTop: 6 },
          }, zh ? `一键压到 ${trim.target_height_cm} cm（省 ${fmt(trim.freight_saved_cny)}）` : `Trim to ${trim.target_height_cm} cm (save ${fmt(trim.freight_saved_cny)})`),
        ),
      ),
      h("div", null,
        p && h("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", border: "1px solid #DCDAD3", background: "#FFFFFF", marginBottom: 14 } },
          h("div", { style: { padding: 12, borderRight: "1px solid #DCDAD3" } },
            h("div", { style: { fontSize: 11, color: "#62615B" } }, zh ? "2026 旧税净利" : "2026 Net"),
            h("div", { style: { fontSize: 24, fontWeight: 700, ...num } }, fmt(p.profit_2026_cny)),
          ),
          h("div", { style: { padding: 12, borderRight: "1px solid #DCDAD3", background: p27 < 0 ? "#FDF2F1" : "#EEF6F1" } },
            h("div", { style: { fontSize: 11, color: "#62615B" } }, zh ? "2027 新税净利" : "2027 Net"),
            h("div", { style: { fontSize: 24, fontWeight: 700, color: p27 < 0 ? "#B42318" : "#1F5F3A", ...num } }, fmt(p27)),
          ),
          h("div", { style: { padding: 12, borderRight: "1px solid #DCDAD3" } },
            h("div", { style: { fontSize: 11, color: "#62615B" } }, zh ? "新税保本价" : "Breakeven"),
            h("div", { style: { fontSize: 24, fontWeight: 700, ...num } }, fmt(p.vat_2027.breakeven_2027_cny)),
          ),
          h("div", { style: { padding: 12 } },
            h("div", { style: { fontSize: 11, color: "#62615B" } }, zh ? "保利目标价" : "Target"),
            h("div", { style: { fontSize: 24, fontWeight: 700, ...num } }, fmt(p.vat_2027.suggest_price_keep_profit_cny)),
            h("div", { style: { fontSize: 11, color: "#62615B" } }, `${hike?.rounds_needed || 0} ${zh ? "轮 · ≤9.5%" : "rounds"}`),
          ),
        ),
        p && c && h("div", { style: { ...card, marginBottom: 14 } },
          h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11, color: "#62615B", marginBottom: 6 } },
            h("strong", null, zh ? "每卖 1 件的钱去哪了" : "UNIT COST BREAKDOWN"),
            h("span", { style: { fontFamily: "monospace" } }, `${p.ogl.tier || "OVER"} · ${p.ogl.volumetric_triggered ? `DIM ${p.ogl.vol_g}g` : "Actual wt"}`),
          ),
          h("div", { style: { display: "flex", height: 20, width: "100%", border: "1px solid #141413", overflow: "hidden" } },
            [
              ["#141413", c.purchase + c.domestic],
              ["#5C5B55", c.freight],
              ["#9C9A91", fees],
              ["#C89B3C", vatCost],
              [p27 >= 0 ? "#1F5F3A" : "#B42318", Math.abs(p27)],
            ].map(([color, val], i) => h("div", { key: i, style: { width: `${(val / totalScale * 100).toFixed(2)}%`, background: color, height: "100%" } })),
          ),
        ),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 } },
          p && h("div", { style: card },
            h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B", marginBottom: 8 } }, zh ? "普通 AI 口算 vs 本地代码仲裁" : "CHATBOT VS ARBITER"),
            h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 12 } },
              h("tbody", null,
                h("tr", { style: { borderBottom: "1px solid #DCDAD3" } }, h("td", { style: { padding: "5px 4px" } }, zh ? "新税口径" : "VAT base"), h("td", null, badge("#B42318", "#FDF2F1", `×${inputs.vat_2027_pct}% (${fmt(naiveVat)})`)), h("td", null, badge("#1F5F3A", "#EEF6F1", `${inputs.vat_2027_pct}/${100 + inputs.vat_2027_pct} (${fmt(vatCost)})`))),
                h("tr", { style: { borderBottom: "1px solid #DCDAD3" } }, h("td", { style: { padding: "5px 4px" } }, zh ? "抛重计费" : "DIM check"), h("td", null, badge("#B42318", "#FDF2F1", zh ? "漏算" : "Missed")), h("td", null, p.ogl.volumetric_triggered ? badge("#8A5A00", "#FCF6E8", `÷12 (${p.ogl.vol_g}g)`) : badge("#1F5F3A", "#EEF6F1", zh ? "安全" : "OK"))),
                h("tr", null, h("td", { style: { padding: "5px 4px" } }, zh ? "涨价建议" : "Hike plan"), h("td", null, badge("#B42318", "#FDF2F1", zh ? "一把涨丢绿标" : "1-shot risk")), h("td", null, badge("#1F5F3A", "#EEF6F1", `${hike?.rounds_needed || 0}r ≤9.5%`))),
              ),
            ),
          ),
          h("div", { style: card },
            h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B", marginBottom: 8 } }, zh ? "纸箱厂 MOQ 报价（演示价目表）" : "Carton MOQ Quote (Demo)"),
            quote?.quotes?.length
              ? h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 12 } },
                h("tbody", null, quote.quotes.map((q) =>
                  h("tr", { key: q.moq, style: { borderBottom: "1px solid #DCDAD3" } },
                    h("td", { style: { padding: "5px 4px" } }, h("b", null, `MOQ ${q.moq}`), q.recommended ? (zh ? " · 推荐" : " · BEST") : ""),
                    h("td", { style: { padding: "5px 4px", textAlign: "right", ...num, color: q.net_gain_per_unit_cny >= 0 ? "#1F5F3A" : "#B42318" } }, `${fmt(q.net_gain_per_unit_cny)}/件`),
                  ),
                )),
              )
              : h("div", { style: { fontSize: 12, color: "#62615B" } }, zh ? "当前高度未触发抛重，暂无需压箱。" : "No volumetric surcharge."),
          ),
        ),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 } },
          h("div", { style: card },
            h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B", marginBottom: 8 } }, zh ? "护绿标阶梯涨价（每轮 ≤9.5%）" : "Safe Hike Steps"),
            hike?.steps?.length
              ? h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 12 } },
                h("tbody", null, hike.steps.map((s) =>
                  h("tr", { key: s.round, style: { borderBottom: "1px solid #DCDAD3" } },
                    h("td", { style: { padding: "5px 4px" } }, `R${s.round}`),
                    h("td", { style: { padding: "5px 4px", textAlign: "right", ...num } }, `${fmt(s.from_price)} → ${fmt(s.to_price)} (+${s.step_pct}%)`),
                  ),
                )),
              )
              : h("div", { style: { fontSize: 12, color: "#62615B" } }, zh ? "无需涨价。" : "No hike needed."),
          ),
          opt?.stress_matrix && h("div", { style: card },
            h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B", marginBottom: 8 } }, zh ? "3×3 进价 × 税率穿仓矩阵" : "3×3 COST × VAT MATRIX"),
            h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 11, textAlign: "center" } },
              h("thead", null, h("tr", null, h("th", null, ""), h("th", null, "0%"), h("th", null, "15%"), h("th", null, "22%"))),
              h("tbody", null, opt.stress_matrix.map((row) =>
                h("tr", { key: row.scenario },
                  h("th", { style: { textAlign: "left", padding: "4px 6px", border: "1px solid #DCDAD3" } }, row.scenario),
                  row.cells.map((cell) => h("td", {
                    key: cell.vat_pct,
                    style: {
                      padding: "4px 6px", border: "1px solid #DCDAD3", fontWeight: 600, ...num,
                      background: cell.status === "BREACH" ? "#FDF2F1" : cell.status === "WARN" ? "#FCF6E8" : "#EEF6F1",
                      color: cell.status === "BREACH" ? "#B42318" : cell.status === "WARN" ? "#8A5A00" : "#1F5F3A",
                    },
                  }, fmt(cell.profit_cny))),
                ),
              )),
            ),
          ),
        ),
      ),
    ),
    h("div", { style: { ...card, marginTop: 16 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 } },
        h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B" } }, zh ? "本地 CSV 批量体检（最多 500 款，零上传外网）" : "LOCAL CSV BATCH AUDIT (MAX 500 SKUS)"),
        h("input", { type: "file", accept: ".csv,text/csv", onChange: handleCsvFile, style: { fontSize: 12 } }),
      ),
      batchErr && h("div", { role: "alert", style: { color: "#B42318", fontSize: 12 } }, batchErr),
      batchRes && h("div", { style: { fontSize: 12 } },
        h("div", { style: { marginBottom: 6 } }, `Total ${batchRes.summary.total} · Critical ${batchRes.summary.critical} · Warning ${batchRes.summary.warning} · Safe ${batchRes.summary.safe} · Volumetric ${batchRes.summary.volumetric_alerts}`),
      ),
    ),
    realCase && h("div", { style: { ...card, marginTop: 16 } },
      h("div", { style: { fontSize: 11, fontWeight: 700, color: "#62615B", marginBottom: 8 } },
        zh ? `25 款脱敏真实店铺体检（平均净利 ${fmt(realCase.summary.avg_profit_2026)} → ${fmt(realCase.summary.avg_profit_2027_no_hike)}，${realCase.summary.flip_to_loss} 款转亏）· 点击载入`
           : `25 Real De-identified SKUs (avg ${fmt(realCase.summary.avg_profit_2026)} → ${fmt(realCase.summary.avg_profit_2027_no_hike)}) · Click to inspect`,
      ),
      h("div", { style: { maxHeight: 280, overflow: "auto", border: "1px solid #DCDAD3" } },
        h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 12 } },
          h("tbody", null, sortedReal.map((it) =>
            h("tr", {
              key: it.id,
              onClick: () => setInputs({
                sku: it.id, purchase_cny: it.purchase_cny, domestic_cny: 0,
                sale_price_cny: it.sale_price_cny, commission_pct: it.commission_pct,
                weight_g: it.weight_g, length_cm: it.length_cm, width_cm: it.width_cm,
                height_cm: it.height_cm, vat_2027_pct: 22,
              }),
              style: { cursor: "pointer", borderBottom: "1px solid #DCDAD3" },
            },
              h("td", { style: { padding: "6px 8px", fontFamily: "monospace" } }, it.id),
              h("td", { style: { padding: "6px 8px" } }, zh ? it.label_cn : it.label_en),
              h("td", { style: { padding: "6px 8px", textAlign: "right", ...num } }, fmt(it.profit_2026_cny)),
              h("td", { style: { padding: "6px 8px", textAlign: "right", fontWeight: 700, color: it.profit_2027_no_hike_cny < 0 ? "#B42318" : "#1F5F3A", ...num } }, fmt(it.profit_2027_no_hike_cny)),
              h("td", { style: { padding: "6px 8px", textAlign: "right", ...num } }, `+${it.required_hike_pct}%`),
            ),
          )),
        ),
      ),
    ),
  );
}

if (host.route?.add && host.menu?.add) {
  mod.route = host.route.add(PLUGIN_ID, {
    id: `${PLUGIN_ID}.dashboard`,
    path: ROUTE_PATH,
    component: OzonProfitGuardApp,
    meta: {
      domain: "extensions",
      title: (locale) => (String(locale).startsWith("zh") ? "俄语核价看板" : "Ozon Profit Guard"),
      scope: "global",
      layout: "workbench",
      navigation: "rail",
    },
  });
  mod.menu = host.menu.add(PLUGIN_ID, {
    id: `${PLUGIN_ID}.menu`,
    location: "primary.agentScoped",
    order: 80,
    label: () => (String(host.host.useLocale?.() || "zh").startsWith("zh") ? "俄语核价看板" : "Ozon Profit Guard"),
    route: ROUTE_PATH,
  });
} else if (typeof host.registerRoutes === "function") {
  host.registerRoutes(PLUGIN_ID, [{
    path: ROUTE_PATH,
    component: OzonProfitGuardApp,
    label: (locale) => (String(locale).startsWith("zh") ? "俄语核价看板" : "Ozon Profit Guard"),
    title: "Ozon Profit Guard v2.2.1",
  }]);
}
