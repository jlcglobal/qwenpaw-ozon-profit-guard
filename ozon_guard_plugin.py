# -*- coding: utf-8 -*-
"""QwenPaw SDK plugin entry for Ozon Profit Guard (7 deterministic local tools, no network)."""
from __future__ import annotations

import importlib.util
import inspect
import json
import os
from typing import Any, Callable

from qwenpaw.plugins import PluginContext
from qwenpaw.plugins.tools import ToolContext, ToolResult, ToolSpec

_PLUGIN_DIR = os.path.dirname(os.path.abspath(__file__))


def _load_tools():
    spec = importlib.util.spec_from_file_location("ozon_guard_tools", os.path.join(_PLUGIN_DIR, "ozon_guard_tools.py"))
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
    ("jlc_quote_flatpack_repack", "Flat-pack carton MOQ 50/200/500 quote and net saving after box cost."),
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


class OzonProfitGuardPlugin:
    """Registers the deterministic pricing tools. They read no credentials and call no network."""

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


plugin = OzonProfitGuardPlugin()
