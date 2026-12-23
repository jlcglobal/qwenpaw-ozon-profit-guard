# -*- coding: utf-8 -*-
"""Full QwenPaw PluginTestHost verification:
1) Real install + 7 positive tool calls
2) Failure/boundary rejection tests (is_error=True)
3) Governance linkage: tool_policy deny blocks execution; ask waits for approval.
"""
import asyncio
import json
import sys
import tempfile
from pathlib import Path

from qwenpaw.plugins.testing import PluginTestHost

PLUGIN = Path(r"D:\GEMINI\projects\qwenpaw-ozon-profit-guard")
POSITIVE = [
    ("jlc_calc_ogl_profit", {"purchase_cny": 58, "domestic_cny": 3, "sale_price_cny": 100, "weight_g": 300, "length_cm": 20, "width_cm": 20, "height_cm": 10, "commission_pct": 15},
     lambda d: d["profit_2026_cny"] > 0 and d["vat_2027"]["profit_if_no_hike_cny"] < 0),
    ("jlc_optimize_and_stress_test", {"purchase_cny": 65, "domestic_cny": 5, "sale_price_cny": 240, "weight_g": 2200, "length_cm": 45, "width_cm": 35, "height_cm": 25, "commission_pct": 14},
     lambda d: d["box_micro_trim"]["turns_profitable_without_hike"] is True),
    ("jlc_price_hike_plan", {"current_price": 100, "target_price": 128},
     lambda d: all(s.get("step_pct", 0) <= 9.5 for s in d.get("steps", [])) and len(d.get("steps", [])) >= 3),
    ("jlc_quote_flatpack_repack", {"current_height_cm": 25, "target_height_cm": 16.7},
     lambda d: d["quotes"][1]["net_gain_per_unit_cny"] == 16.23 and d["quotes"][1]["recommended"] is True),
    ("jlc_crossborder_rules", {"topic": "vat_2027"}, lambda d: bool(d)),
    ("jlc_audit_sku_batch", {"skus_json": json.dumps([{"purchase_cny": 58, "sale_price_cny": 129, "weight_g": 480, "length_cm": 22, "width_cm": 16, "height_cm": 9, "commission_pct": 15}])},
     lambda d: d["summary"]["total"] == 1),
    ("jlc_real_store_case", {"top": 3}, lambda d: d["summary"]["skus"] == 25 and len(d["worst"]) == 3),
]
NEGATIVE = [
    ("jlc_calc_ogl_profit", {"purchase_cny": -10, "sale_price_cny": 100}),
    ("jlc_audit_sku_batch", {"skus_json": "{bad-json"}),
    ("jlc_audit_sku_batch", {"skus_json": "[]"}),
    ("jlc_quote_flatpack_repack", {"current_height_cm": 25, "target_height_cm": -1}),
    ("jlc_real_store_case", {"top": 999}),
]


async def main() -> int:
    ok = 0
    total = len(POSITIVE) + len(NEGATIVE) + 2

    # 1. Positive + negative calls in default host
    with tempfile.TemporaryDirectory() as root:
        async with PluginTestHost(Path(root)) as host:
            res = await host.install(PLUGIN)
            print("INSTALL", res.plugin_id, res.ok, res.status, res.version)
            tools = sorted(t for t in await host.available_tools() if t.startswith("jlc_"))
            print("TOOLS", len(tools), tools)
            for name, args, check in POSITIVE:
                r = await host.call_tool(name, args)
                text = "".join(getattr(b, "text", "") or "" for b in r.content)
                try:
                    good = (not r.is_error) and bool(check(json.loads(text)))
                except Exception as exc:  # noqa: BLE001
                    good, text = False, str(exc)
                ok += good
                print("PASS" if good else "FAIL", f"pos:{name}", "" if good else text[:200])

            for name, args in NEGATIVE:
                r = await host.call_tool(name, args)
                text = "".join(getattr(b, "text", "") or "" for b in r.content)
                good = bool(r.is_error) or ("error" in text.lower())
                ok += good
                print("PASS" if good else "FAIL", f"neg:{name}", "" if good else f"expected error, got: {text[:160]}")

    # 2. Governance linkage: deny policy blocks tool execution
    with tempfile.TemporaryDirectory() as root:
        async with PluginTestHost(Path(root), tool_policy={"jlc_calc_ogl_profit": "deny"}) as host:
            await host.install(PLUGIN)
            try:
                r = await host.call_tool("jlc_calc_ogl_profit", {"purchase_cny": 58, "sale_price_cny": 100})
                text = "".join(getattr(b, "text", "") or "" for b in r.content)
                good = bool(r.is_error) or ("denied" in text.lower()) or ("policy" in text.lower())
            except Exception as exc:  # noqa: BLE001 — QwenPaw raises SDKError when governance denies
                text = str(exc)
                good = "denied" in text.lower() or "policy" in text.lower()
            ok += good
            print("PASS" if good else "FAIL", "gov:deny_blocks_tool", text[:160])

    # 3. Governance linkage: ask policy requires explicit approval, denying stops it
    with tempfile.TemporaryDirectory() as root:
        async with PluginTestHost(Path(root), tool_policy={"jlc_real_store_case": "ask"}) as host:
            await host.install(PLUGIN)
            task = asyncio.create_task(host.call_tool("jlc_real_store_case", {"top": 2}))
            seen = False
            for _ in range(40):
                reqs = await host.approval_requests()
                if reqs:
                    seen = True
                    rid = getattr(reqs[0], "request_id", None) or getattr(reqs[0], "id", None)
                    await host.resolve_approval(rid, approved=False)
                    break
                await asyncio.sleep(0.05)
            try:
                r = await asyncio.wait_for(task, timeout=10)
                text = "".join(getattr(b, "text", "") or "" for b in r.content)
                denied = bool(r.is_error or "denied" in text.lower())
            except Exception as exc:  # noqa: BLE001
                text = str(exc)
                denied = "denied" in text.lower() or "reject" in text.lower() or "declin" in text.lower()
            good = seen and denied
            ok += good
            print("PASS" if good else "FAIL", "gov:ask_denial_blocks_tool", f"approval_seen={seen} msg={text[:120]}")

    print(f"RESULT {ok}/{total}")
    return 0 if ok == total else 1


sys.exit(asyncio.run(main()))
