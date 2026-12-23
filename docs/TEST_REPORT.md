# Test Report — Ozon Profit Guard v2.2.0 (QwenPaw App Plugin)

- Date: 2026-12-23
- Author: 博乐叔叔 (JLC GLOBAL)
- Package: `jlc-ozon-profit-guard` `v2.2.0` (`type: "app"`, SDK `1.2.0`, `tools` + `apps`)
- External dependencies: none (Python 3 stdlib + zero-build ES module React frontend)

## Executed Results

1. **QwenPaw official checker (`python -m qwenpaw.plugins.check . --runtime`)**:
   - `runtime_checked`: `true`
   - `compatibility`: `compatible`
   - Lifecycle: `load:passed`, `activation:passed`, `cleanup:passed`
2. **Official `PluginTestHost` (`python tests/qwenpaw_host_check.py`)**:
   - `INSTALL jlc-ozon-profit-guard True active 2.2.0`
   - 7/7 positive tool calls passed
   - 5/5 negative/boundary rejection calls passed
   - 2/2 governance checks passed (`gov:deny_blocks_tool`, `gov:ask_denial_blocks_tool` with `approval_seen=True`)
   - Verdict: **`RESULT 14/14`**
3. **Unit tests (`python -m unittest discover -s tests -p "test_*.py" -v`)**:
   - **`13/13 OK`** (including `PawApp` route registration verification for `/`, `/health`, `/api/calc`, `/api/case`, `/api/rules` and `tool_type="network"` check)
4. **Interactive UI QA (`app/dashboard.html` backed by Python `_build_calc_bundle`)**:
   - Initial `TC-02` (`25.0 cm`): `2026 ¥33.18` / `2027 ¥-10.10` / `BE ¥255.81` / `Target ¥307.74`
   - After trim (`16.7 cm`): `2027 ¥7.63` (red → green, `cardCls="kpi is-gain"`)
   - `25` real de-identified SKUs sorted worst-first (`R16 ¥-25.53`, `R15 ¥-11.27`, `R22 ¥-10.04`), `undefined/NaN`: `false`
   - Negative input (`purchase_cny=-10`): inline HTTP `422` error shown cleanly
   - Visual inspection completed on `docs/images/01a-tc02-loss.png`, `docs/images/01-dashboard-box-trim.png`, `docs/images/02-real-store-25-skus.png`
