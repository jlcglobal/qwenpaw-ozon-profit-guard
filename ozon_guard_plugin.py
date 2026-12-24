# -*- coding: utf-8 -*-
"""QwenPaw SDK plugin + PawApp entry for Ozon Profit Guard v2.3.5 (7 local tools + interactive dashboard, zero network)."""
from __future__ import annotations

import importlib.util
import inspect
import json
import os
from typing import Any, Callable

from qwenpaw.plugins import PluginContext
from qwenpaw.plugins.apps import HttpRequest, HttpResponse, PawApp
from qwenpaw.plugins.tools import ToolContext, ToolResult, ToolSpec

_PLUGIN_DIR = os.path.dirname(os.path.abspath(__file__))
_APP_ID = "jlc-ozon-profit-guard"
_DASHBOARD_PATH = os.path.join(_PLUGIN_DIR, "app", "dashboard.html")
_REAL_CASE_PATH = os.path.join(_PLUGIN_DIR, "data", "real_store_case.json")


def _load_tools():
    spec = importlib.util.spec_from_file_location(
        "ozon_guard_tools",
        os.path.join(_PLUGIN_DIR, "ozon_guard_tools.py"),
    )
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


_JSON_TYPES = {"float": "number", "int": "integer", "str": "string", "bool": "boolean"}


def _schema_for(func: Callable[..., Any], descriptions: dict[str, str]) -> dict[str, Any]:
    """Build the JSON input schema from the tool function's own signature."""
    props: dict[str, Any] = {}
    required: list[str] = []
    for name, param in inspect.signature(func).parameters.items():
        ann = param.annotation if isinstance(param.annotation, str) else getattr(param.annotation, "__name__", "float")
        prop: dict[str, Any] = {"type": _JSON_TYPES.get(ann.split("|")[0].strip(), "number")}
        if name in descriptions:
            prop["description"] = descriptions[name]
        if param.default is inspect.Parameter.empty:
            required.append(name)
        elif param.default is not None:
            prop["default"] = param.default
        props[name] = prop
    return {"type": "object", "properties": props, "required": required, "additionalProperties": True}


_ARG_HELP = {
    "purchase_cny": "Purchase cost per unit, CNY",
    "domestic_cny": "Domestic shipping to the OGL warehouse, CNY",
    "sale_price_cny": "Current selling price, CNY",
    "weight_g": "Packed weight, grams",
    "length_cm": "Package length, cm",
    "width_cm": "Package width, cm",
    "height_cm": "Package height, cm",
    "commission_pct": "Category commission, percent",
    "skus_json": "JSON array of SKUs, each with purchase_cny, sale_price_cny, weight_g, length_cm, width_cm, height_cm",
    "topic": "all | vat_2027 | green_badge | ads | ogl",
    "current_price": "Current price, CNY",
    "target_price": "Target price, CNY",
    "current_height_cm": "Current carton height, cm",
    "target_height_cm": "Compressed carton height, cm",
    "freight_saved_cny": "Freight saved per unit by the lower carton, CNY",
    "top": "How many worst-hit SKUs to list",
}

_TOOLS = (
    ("jlc_calc_ogl_profit", "OZON OGL 6-tier freight, volumetric check, 2026 margin, 2027 22% VAT breakeven and EUR 200 status for one SKU."),
    ("jlc_price_hike_plan", "Green-badge safe price-hike ladder, at most 9.5% per round."),
    ("jlc_audit_sku_batch", "Batch audit SKUs for 2027 22% VAT risk, carton trim savings and safe hike rounds."),
    ("jlc_crossborder_rules", "OZON/WB guardrails: 2027 VAT, green badge, ad DRR/CTR stop-loss, OGL limits."),
    ("jlc_optimize_and_stress_test", "Carton trim savings, OGL freight-cliff alerts and a 3x3 cost/VAT stress matrix for one SKU."),
    ("jlc_quote_flatpack_repack", "Flat-pack carton MOQ 50/200/500 quote and net saving after box cost (demo price list)."),
    ("jlc_real_store_case", "De-identified real store case: 25 unique verified live SKUs from a 12-store OZON seller, 2026 vs 2027 net profit under 22% VAT."),
)


def _handler(func: Callable[..., str]) -> Callable[[ToolContext, dict[str, Any]], ToolResult]:
    allowed = set(inspect.signature(func).parameters.keys())

    def run(context: ToolContext, arguments: dict[str, Any]) -> ToolResult:
        try:
            # Accept only declared tool parameters so minor extra synonym keys from LLMs don't break the turn.
            clean = {k: v for k, v in (arguments or {}).items() if k in allowed}
            return ToolResult.text(func(**clean))
        except (KeyError, TypeError, ValueError) as exc:
            return ToolResult.text(json.dumps({"error": str(exc)}, ensure_ascii=False), is_error=True)

    return run


def _build_calc_bundle(tools: Any, payload: dict[str, Any]) -> dict[str, Any]:
    """Single-source-of-truth Python bundle consumed by the interactive App dashboard."""
    p = float(payload.get("purchase_cny", 65))
    d = float(payload.get("domestic_cny", 5))
    s = float(payload.get("sale_price_cny", 240))
    w = float(payload.get("weight_g", 2200))
    length_cm = float(payload.get("length_cm", 45))
    width_cm = float(payload.get("width_cm", 35))
    height_cm = float(payload.get("height_cm", 25))
    comm = float(payload.get("commission_pct", 14))
    fx = float(payload.get("fx_rub_per_cny", 12.32))
    vat = float(payload.get("vat_2027_pct", 22))
    eur = float(payload.get("eur_to_cny", 7.85))

    profit = json.loads(
        tools.jlc_calc_ogl_profit(
            purchase_cny=p,
            domestic_cny=d,
            sale_price_cny=s,
            weight_g=w,
            length_cm=length_cm,
            width_cm=width_cm,
            height_cm=height_cm,
            commission_pct=comm,
            fx_rub_per_cny=fx,
            vat_2027_pct=vat,
            eur_to_cny=eur,
        ),
    )
    opt = json.loads(
        tools.jlc_optimize_and_stress_test(
            purchase_cny=p,
            domestic_cny=d,
            sale_price_cny=s,
            weight_g=w,
            length_cm=length_cm,
            width_cm=width_cm,
            height_cm=height_cm,
            commission_pct=comm,
            fx_rub_per_cny=fx,
            vat_2027_pct=vat,
        ),
    )
    target = profit["vat_2027"]["suggest_price_keep_profit_cny"]
    hike = json.loads(
        tools.jlc_price_hike_plan(
            current_price=max(0.01, profit["sale_price_cny"]),
            target_price=target,
            max_step_pct=9.5,
        ),
    )
    trim = opt.get("box_micro_trim")
    if trim:
        quote = json.loads(
            tools.jlc_quote_flatpack_repack(
                current_height_cm=trim["current_height_cm"],
                target_height_cm=trim["target_height_cm"],
                length_cm=length_cm,
                width_cm=width_cm,
                freight_saved_cny=max(0.0, trim["freight_saved_cny"]),
            ),
        )
    else:
        quote = {"supplier": "Yiwu Flat-Pack Carton Peer (Demo)", "feasible": False, "quotes": []}

    return {"profit": profit, "optimizer": opt, "hike": hike, "quote": quote}


def create_app(tools: Any) -> PawApp:
    app = PawApp("Ozon Profit Guard", app_id=_APP_ID)

    @app.route("/health")
    async def health(_context, _request: HttpRequest):
        return HttpResponse({"ok": True, "plugin_id": _APP_ID, "version": "2.3.5", "network": False})

    @app.route("/")
    @app.route("/index.html")
    async def dashboard(_context, _request: HttpRequest):
        with open(_DASHBOARD_PATH, "r", encoding="utf-8") as fh:
            html = fh.read()
        return HttpResponse(
            html,
            headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"},
            media_type="text/html; charset=utf-8",
        )

    @app.route("/api/case")
    async def real_case(_context, _request: HttpRequest):
        with open(_REAL_CASE_PATH, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        return HttpResponse(data, headers={"X-Content-Type-Options": "nosniff"})

    @app.route("/api/rules")
    async def rules(_context, _request: HttpRequest):
        return HttpResponse(tools.CROSSBORDER_RULES, headers={"X-Content-Type-Options": "nosniff"})

    @app.route("/api/calc", methods=("POST",), max_body_bytes=32 * 1024)
    async def calc(_context, request: HttpRequest):
        try:
            payload = request.json()
            if not isinstance(payload, dict):
                raise ValueError("JSON body must be an object")
            bundle = _build_calc_bundle(tools, payload)
            return HttpResponse(bundle, headers={"X-Content-Type-Options": "nosniff"})
        except (ValueError, TypeError, KeyError, json.JSONDecodeError) as exc:
            return HttpResponse({"error": str(exc)}, status=422, headers={"X-Content-Type-Options": "nosniff"})

    @app.route("/api/batch", methods=("POST",), max_body_bytes=256 * 1024)
    async def batch(_context, request: HttpRequest):
        try:
            payload = request.json()
            if not isinstance(payload, dict) or not isinstance(payload.get("skus"), list):
                raise ValueError("JSON body must contain a 'skus' array")
            fx = float(payload.get("fx_rub_per_cny", 12.32))
            vat = float(payload.get("vat_2027_pct", 22.0))
            eur = float(payload.get("eur_to_cny", 7.85))
            result = json.loads(
                tools.jlc_audit_sku_batch(
                    skus_json=json.dumps(payload["skus"], ensure_ascii=False),
                    fx_rub_per_cny=fx,
                    vat_2027_pct=vat,
                    eur_to_cny=eur,
                ),
            )
            return HttpResponse(result, headers={"X-Content-Type-Options": "nosniff"})
        except (ValueError, TypeError, KeyError, json.JSONDecodeError) as exc:
            return HttpResponse({"error": str(exc)}, status=422, headers={"X-Content-Type-Options": "nosniff"})

    return app


class OzonProfitGuardPlugin:
    """Registers 7 deterministic pricing tools + 1 interactive local PawApp dashboard."""

    def register(self, context: PluginContext) -> None:
        tools = _load_tools()
        for name, description in _TOOLS:
            func = getattr(tools, name)
            context.register_tool(
                ToolSpec(
                    name=name,
                    description=description,
                    handler=_handler(func),
                    input_schema=_schema_for(func, _ARG_HELP),
                    enabled=True,
                    # Use "network" (QwenPaw SDK default for plugins) so host deny/ask governance rules apply.
                    tool_type="network",
                ),
            )
        create_app(tools).register(context)


plugin = OzonProfitGuardPlugin()
