# -*- coding: utf-8 -*-
"""Ozon Profit Guard v2.0 deterministic tools (Python 3 stdlib only, zero external deps)."""
from __future__ import annotations

import json
import math
import os
import sys
from typing import Any

_DIR = os.path.dirname(os.path.abspath(__file__))
if _DIR not in sys.path:
    sys.path.insert(0, _DIR)

from jlc_calc import calculate_hike_plan, calculate_profit, compute_ogl  # noqa: E402

CROSSBORDER_RULES: dict[str, dict[str, Any]] = {
    "vat_2027": {
        "title": "2027 俄罗斯 22% 增值税与 200 欧元门槛",
        "rules": [
            "2027 年 1 月 1 日起俄罗斯跨境订单面临 22% 增值税，200 欧元以下订单按买家付款日汇率判定。",
            "按含税售价折算，22% 增值税约占售价的 18.03%（22 / 122），切勿误算为成本×22%。",
            "全店多 SKU 自动体检体验地址：https://jlcpro.cn/#/tax-radar（免登录可测前 5 爆款）。",
        ],
    },
    "green_badge": {
        "title": "OZON 涨价与绿标保护红线",
        "rules": [
            "严禁一次性大幅涨价，极易掉绿标并导致自然曝光骤降。",
            "单轮涨价建议控制在 10% 以内（推荐 9.5% 阶梯护栏），每轮间隔 2-3 天并锁死促销底价。",
        ],
    },
    "ads_sop": {
        "title": "OZON 广告测品与止损 SOP",
        "rules": [
            "自动广告测品预算建议给足 2,000 卢布，连续跑满 2-3 天再看数据。",
            "跑满 3 天若 DRR > 20% 或 CTR < 5%，建议直接关掉原计划重开。",
            "若 DRR < 10% 且持续出单，每次加预算不超过 10% 阶梯放量。",
        ],
    },
    "ogl_volumetric": {
        "title": "OGL 体积重与尺寸红线",
        "rules": [
            "OGL 体积重公式：长(cm) x 宽(cm) x 高(cm) / 12（克）。",
            "Big 与 Premium Big 档位按实重与体积重较大值计费；三边之和超过 200cm 将超限。",
        ],
    },
}

SUPPLIER_MOQ_TIERS = (
    {"moq": 50, "die_fee_cny": 120.0, "unit_delta_cny": 1.80, "lead_days": 5},
    {"moq": 200, "die_fee_cny": 120.0, "unit_delta_cny": 0.90, "lead_days": 6},
    {"moq": 500, "die_fee_cny": 0.0, "unit_delta_cny": 0.45, "lead_days": 7},
)


def _compute_box_trim(
    purchase_cny: float,
    domestic_cny: float,
    sale_price_cny: float,
    weight_g: float,
    length_cm: float,
    width_cm: float,
    height_cm: float,
    commission_pct: float,
    fx_rub_per_cny: float,
    vat_2027_pct: float,
    base_res: dict[str, Any],
) -> dict[str, Any] | None:
    if not base_res["ogl"].get("volumetric_triggered") or length_cm <= 0 or width_cm <= 0:
        return None
    target_h = max(1.0, math.floor((weight_g * 12.0 / (length_cm * width_cm)) * 10.0) / 10.0)
    trimmed = calculate_profit(
        purchase_cny=purchase_cny,
        domestic_cny=domestic_cny,
        sale_price_cny=sale_price_cny,
        weight_g=weight_g,
        length_cm=length_cm,
        width_cm=width_cm,
        height_cm=target_h,
        commission_pct=commission_pct,
        fx_rub_per_cny=fx_rub_per_cny,
        vat_2027_pct=vat_2027_pct,
    )
    saved = round(base_res["costs_2026_cny"]["freight"] - trimmed["costs_2026_cny"]["freight"], 2)
    return {
        "current_height_cm": height_cm,
        "target_height_cm": target_h,
        "freight_saved_cny": saved,
        "new_profit_2027_cny": trimmed["vat_2027"]["profit_if_no_hike_cny"],
        "turns_profitable_without_hike": trimmed["vat_2027"]["profit_if_no_hike_cny"] > 0,
    }


def _finite_float(val: Any, name: str, *, lo: float = 0.0, hi: float = 1e7) -> float:
    try:
        n = float(val)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{name} must be a number") from exc
    if not math.isfinite(n) or n < lo or n > hi:
        raise ValueError(f"{name} must be between {lo} and {hi}")
    return n


def jlc_calc_ogl_profit(
    purchase_cny: float,
    domestic_cny: float = 3.0,
    sale_price_cny: float = 100.0,
    target_cost_margin_pct: float | None = None,
    weight_g: float = 300.0,
    length_cm: float = 20.0,
    width_cm: float = 20.0,
    height_cm: float = 10.0,
    commission_pct: float = 12.0,
    fx_rub_per_cny: float = 12.32,
    vat_2027_pct: float = 22.0,
    eur_to_cny: float = 7.85,
) -> str:
    """计算 OZON OGL 6 档精确运费、抛货预警、2026 毛利与 2027 22% 增值税保本底价。"""
    result = calculate_profit(
        purchase_cny=_finite_float(purchase_cny, "purchase_cny", lo=0.0, hi=1e6),
        domestic_cny=_finite_float(domestic_cny, "domestic_cny", lo=0.0, hi=1e5),
        sale_price_cny=_finite_float(sale_price_cny, "sale_price_cny", lo=0.0, hi=1e7),
        target_cost_margin_pct=_finite_float(target_cost_margin_pct, "target_cost_margin_pct", lo=0.0, hi=1000.0) if target_cost_margin_pct is not None else None,
        weight_g=_finite_float(weight_g, "weight_g", lo=0.0, hi=1e6),
        length_cm=_finite_float(length_cm, "length_cm", lo=0.0, hi=1000.0),
        width_cm=_finite_float(width_cm, "width_cm", lo=0.0, hi=1000.0),
        height_cm=_finite_float(height_cm, "height_cm", lo=0.0, hi=1000.0),
        commission_pct=_finite_float(commission_pct, "commission_pct", lo=0.0, hi=80.0),
        fx_rub_per_cny=_finite_float(fx_rub_per_cny, "fx_rub_per_cny", lo=0.01, hi=1000.0),
        vat_2027_pct=_finite_float(vat_2027_pct, "vat_2027_pct", lo=0.0, hi=100.0),
        eur_to_cny=_finite_float(eur_to_cny, "eur_to_cny", lo=0.01, hi=1000.0),
    )
    return json.dumps(result, ensure_ascii=False, indent=2)


def jlc_price_hike_plan(
    current_price: float,
    target_price: float,
    max_step_pct: float = 9.5,
) -> str:
    """生成单轮涨幅不超过 9.5% 的护绿标分步阶梯涨价方案。"""
    result = calculate_hike_plan(
        current_price=_finite_float(current_price, "current_price", lo=0.01, hi=1e7),
        target_price=_finite_float(target_price, "target_price", lo=0.0, hi=1e7),
        max_step_pct=_finite_float(max_step_pct, "max_step_pct", lo=1.0, hi=9.9),
    )
    return json.dumps(result, ensure_ascii=False, indent=2)


def jlc_audit_sku_batch(
    skus_json: str,
    fx_rub_per_cny: float = 12.32,
    vat_2027_pct: float = 22.0,
    eur_to_cny: float = 7.85,
) -> str:
    """批量对多款 SKU 执行 2027 22% 税改盈亏体检、抛货压箱省钱反推与护绿标调价规划。"""
    fx = _finite_float(fx_rub_per_cny, "fx_rub_per_cny", lo=0.01, hi=1000.0)
    vat = _finite_float(vat_2027_pct, "vat_2027_pct", lo=0.0, hi=100.0)
    eur_cny = _finite_float(eur_to_cny, "eur_to_cny", lo=0.01, hi=1000.0)
    raw_skus = json.loads(skus_json) if isinstance(skus_json, str) else list(skus_json)
    if not isinstance(raw_skus, list):
        raise ValueError("skus_json must be a JSON array")
    if len(raw_skus) > 500:
        raise ValueError("skus_json exceeds max batch size of 500 SKUs")
    if not raw_skus:
        raise ValueError("skus_json must contain at least 1 SKU")
    skus = raw_skus
    items: list[dict[str, Any]] = []
    summary = {"total": 0, "critical": 0, "warning": 0, "safe": 0, "volumetric_alerts": 0, "over_200_eur": 0}

    for idx, sku in enumerate(skus, start=1):
        if not isinstance(sku, dict):
            raise ValueError(f"SKU item #{idx} must be an object")
        p_cny = _finite_float(sku["purchase_cny"], f"sku[{idx}].purchase_cny", lo=0.0, hi=1e6)
        d_cny = _finite_float(sku.get("domestic_cny", 3.0), f"sku[{idx}].domestic_cny", lo=0.0, hi=1e5)
        s_cny = _finite_float(sku["sale_price_cny"], f"sku[{idx}].sale_price_cny", lo=0.01, hi=1e7)
        w_g = _finite_float(sku.get("weight_g", 300.0), f"sku[{idx}].weight_g", lo=0.0, hi=1e6)
        l_cm = _finite_float(sku.get("length_cm", 20.0), f"sku[{idx}].length_cm", lo=0.0, hi=1000.0)
        wi_cm = _finite_float(sku.get("width_cm", 20.0), f"sku[{idx}].width_cm", lo=0.0, hi=1000.0)
        h_cm = _finite_float(sku.get("height_cm", 10.0), f"sku[{idx}].height_cm", lo=0.0, hi=1000.0)
        comm = _finite_float(sku.get("commission_pct", 12.0), f"sku[{idx}].commission_pct", lo=0.0, hi=80.0)

        res = calculate_profit(
            purchase_cny=p_cny,
            domestic_cny=d_cny,
            sale_price_cny=s_cny,
            weight_g=w_g,
            length_cm=l_cm,
            width_cm=wi_cm,
            height_cm=h_cm,
            commission_pct=comm,
            fx_rub_per_cny=fx,
            vat_2027_pct=vat,
            eur_to_cny=eur_cny,
        )
        p2027 = res["vat_2027"]["profit_if_no_hike_cny"]
        sale_cny = res["sale_price_cny"]
        margin_2027_pct = round((p2027 / sale_cny * 100.0) if sale_cny > 0 else 0.0, 2)

        unshippable = bool(res["ogl"].get("size_over") or not res["ogl"].get("tier"))
        if unshippable or p2027 < 0:
            risk = "CRITICAL"
            summary["critical"] += 1
        elif margin_2027_pct < 10.0:
            risk = "WARNING"
            summary["warning"] += 1
        else:
            risk = "SAFE"
            summary["safe"] += 1

        vol_triggered = bool(res["ogl"].get("volumetric_triggered"))
        if vol_triggered:
            summary["volumetric_alerts"] += 1
        if res["eur_200_threshold_status"] == "over_200_eur_duty_applies":
            summary["over_200_eur"] += 1
        summary["total"] += 1

        box_trim = _compute_box_trim(p_cny, d_cny, s_cny, w_g, l_cm, wi_cm, h_cm, comm, float(fx_rub_per_cny), float(vat_2027_pct), res)
        target_p = res["vat_2027"]["suggest_price_keep_profit_cny"]
        hike = calculate_hike_plan(current_price=sale_cny, target_price=target_p, max_step_pct=9.5)

        items.append(
            {
                "sku_id": sku.get("sku_id", f"SKU-{idx:02d}"),
                "name": sku.get("name", f"Item {idx}"),
                "risk_level": risk,
                "ogl_tier": res["ogl"]["tier"],
                "freight_cny": res["costs_2026_cny"]["freight"],
                "volumetric_triggered": vol_triggered,
                "box_micro_trim": box_trim,
                "eur_value": res["eur_value"],
                "eur_200_threshold_status": res["eur_200_threshold_status"],
                "profit_2026_cny": res["profit_2026_cny"],
                "profit_2027_no_hike_cny": p2027,
                "breakeven_2027_cny": res["vat_2027"]["breakeven_2027_cny"],
                "suggest_price_2027_cny": target_p,
                "hike_rounds_needed": hike["rounds_needed"],
                "hike_steps": hike["steps"],
            }
        )

    return json.dumps(
        {
            "summary": summary,
            "items": items,
            "ads_guardrail": CROSSBORDER_RULES["ads_sop"]["rules"],
            "ecosystem_reference": "https://github.com/jlcglobal/jlc-global-ozon-auto-listing",
        },
        ensure_ascii=False,
        indent=2,
    )


def jlc_crossborder_rules(topic: str = "all") -> str:
    """速查俄语跨境（OZON/WB）实战风控红线。"""
    key = str(topic or "all").strip().lower()
    out = CROSSBORDER_RULES if key == "all" else CROSSBORDER_RULES.get(key, CROSSBORDER_RULES)
    return json.dumps(out, ensure_ascii=False, indent=2)


def jlc_optimize_and_stress_test(
    purchase_cny: float,
    domestic_cny: float = 3.0,
    sale_price_cny: float = 100.0,
    weight_g: float = 300.0,
    length_cm: float = 20.0,
    width_cm: float = 20.0,
    height_cm: float = 10.0,
    commission_pct: float = 12.0,
    fx_rub_per_cny: float = 12.32,
    vat_2027_pct: float = 22.0,
) -> str:
    """跨领域确定性优化：抛重压箱省钱反推 + OGL 运费跳档悬崖检测 + 3x3 成本/税率穿仓压力矩阵。"""
    p_cny = _finite_float(purchase_cny, "purchase_cny", lo=0.0, hi=1e6)
    d_cny = _finite_float(domestic_cny, "domestic_cny", lo=0.0, hi=1e5)
    s_cny = _finite_float(sale_price_cny, "sale_price_cny", lo=0.01, hi=1e7)
    w_g = _finite_float(weight_g, "weight_g", lo=0.0, hi=1e6)
    l_cm = _finite_float(length_cm, "length_cm", lo=0.0, hi=1000.0)
    wi_cm = _finite_float(width_cm, "width_cm", lo=0.0, hi=1000.0)
    h_cm = _finite_float(height_cm, "height_cm", lo=0.0, hi=1000.0)
    comm = _finite_float(commission_pct, "commission_pct", lo=0.0, hi=80.0)
    fx = _finite_float(fx_rub_per_cny, "fx_rub_per_cny", lo=0.01, hi=1000.0)
    vat_pct = _finite_float(vat_2027_pct, "vat_2027_pct", lo=0.0, hi=100.0)

    base = calculate_profit(
        purchase_cny=p_cny, domestic_cny=d_cny, sale_price_cny=s_cny, weight_g=w_g,
        length_cm=l_cm, width_cm=wi_cm, height_cm=h_cm, commission_pct=comm,
        fx_rub_per_cny=fx, vat_2027_pct=vat_pct,
    )
    hike = calculate_hike_plan(current_price=base["sale_price_cny"], target_price=base["vat_2027"]["suggest_price_keep_profit_cny"], max_step_pct=9.5)
    box_trim = _compute_box_trim(p_cny, d_cny, s_cny, w_g, l_cm, wi_cm, h_cm, comm, fx, vat_pct, base)

    price_cliff = None
    cur_p, tgt_p = base["sale_price_cny"], base["vat_2027"]["suggest_price_keep_profit_cny"]
    for cliff in (135.0, 635.0):
        if cur_p <= cliff < tgt_p:
            below = compute_ogl(cliff, w_g, l_cm, wi_cm, h_cm)
            above = compute_ogl(cliff + 1.0, w_g, l_cm, wi_cm, h_cm)
            if below["freight_cny"] is not None and above["freight_cny"] is not None:
                jump = round(above["freight_cny"] - below["freight_cny"], 2)
                if jump > 0:
                    price_cliff = {"cliff_cny": cliff, "freight_jump_cny": jump, "safe_ceiling_cny": cliff}
                    break

    stress_matrix = []
    for label, factor in (("Cost -10%", 0.9), ("Base Cost", 1.0), ("Cost +10%", 1.1)):
        row_cells = []
        for vat in (0.0, 15.0, 22.0):
            r = calculate_profit(
                purchase_cny=round(p_cny * factor, 2), domestic_cny=d_cny, sale_price_cny=s_cny,
                weight_g=w_g, length_cm=l_cm, width_cm=wi_cm, height_cm=h_cm,
                commission_pct=comm, fx_rub_per_cny=fx, vat_2027_pct=vat,
            )
            p = r["vat_2027"]["profit_if_no_hike_cny"]
            status = "BREACH" if p < 0 else ("WARN" if p / max(1.0, r["sale_price_cny"]) < 0.08 else "SAFE")
            row_cells.append({"vat_pct": vat, "profit_cny": p, "status": status})
        stress_matrix.append({"scenario": label, "cells": row_cells})

    return json.dumps(
        {
            "box_micro_trim": box_trim,
            "price_cliff_warning": price_cliff,
            "min_lead_days_before_deadline": hike["rounds_needed"] * 3,
            "rounds_needed": hike["rounds_needed"],
            "stress_matrix": stress_matrix,
        },
        ensure_ascii=False,
        indent=2,
    )


def jlc_quote_flatpack_repack(
    current_height_cm: float,
    target_height_cm: float,
    length_cm: float = 45.0,
    width_cm: float = 35.0,
    freight_saved_cny: float = 17.73,
) -> str:
    """包装厂对端 MOQ 50/200/500 扁平纸箱压箱报价仲裁（扣除刀模与纸箱差价后净省金额）。"""
    cur_h = _finite_float(current_height_cm, "current_height_cm", lo=0.1, hi=200.0)
    tgt_h = _finite_float(target_height_cm, "target_height_cm", lo=0.1, hi=200.0)
    l_cm = _finite_float(length_cm, "length_cm", lo=0.1, hi=200.0)
    w_cm = _finite_float(width_cm, "width_cm", lo=0.1, hi=200.0)
    saved = _finite_float(freight_saved_cny, "freight_saved_cny", lo=0.0, hi=5000.0)
    feasible = 6.0 <= tgt_h < cur_h and l_cm <= 80.0 and w_cm <= 60.0
    quotes = []
    for t in SUPPLIER_MOQ_TIERS:
        amortized_die = round(t["die_fee_cny"] / t["moq"], 2)
        eff_cost = round(t["unit_delta_cny"] + amortized_die, 2)
        net_unit = round(saved - eff_cost, 2)
        quotes.append(
            {
                "moq": t["moq"],
                "lead_days": t["lead_days"],
                "unit_delta_cny": t["unit_delta_cny"],
                "amortized_die_cny": amortized_die,
                "effective_repack_cost_cny": eff_cost,
                "net_gain_per_unit_cny": net_unit,
                "total_batch_gain_cny": round(net_unit * t["moq"]),
                "recommended": feasible and t["moq"] == 200 and net_unit > 0,
            }
        )
    return json.dumps(
        {
            "supplier": "Yiwu Flat-Pack Carton Peer (Demo)",
            "feasible": feasible,
            "dimension_spec": f"{l_cm:g}x{w_cm:g}x{tgt_h:g}cm",
            "quotes": quotes,
        },
        ensure_ascii=False,
        indent=2,
    )


_REAL_CASE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "real_store_case.json")


def jlc_real_store_case(top: int = 5) -> str:
    """脱敏真实店铺案例：25 款真实尺寸唯一在售 SKU 的 2026 / 2027（22% 增值税、不涨价）净利对比。"""
    n_top = int(_finite_float(top, "top", lo=1.0, hi=25.0))
    with open(_REAL_CASE_PATH, "r", encoding="utf-8") as f:
        case = json.load(f)
    worst = sorted(case["items"], key=lambda x: x["profit_2027_no_hike_cny"])[:n_top]
    keep = ("id", "label_en", "label_cn", "sale_price_cny", "profit_2026_cny", "profit_2027_no_hike_cny", "breakeven_2027_cny", "required_hike_pct", "safe_steps")
    return json.dumps(
        {
            "source": case["source"],
            "method": case["method"],
            "hike_math_note": case.get("hike_math_note", ""),
            "summary": case["summary"],
            "worst": [{k: x[k] for k in keep} for x in worst],
        },
        ensure_ascii=False,
        indent=2,
    )
