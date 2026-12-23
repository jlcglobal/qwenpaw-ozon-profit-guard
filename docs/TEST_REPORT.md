# Test Report — Ozon Profit Guard v2.3.4 (QwenPaw App Plugin)

- Date: 2026-12-23
- Author: 博乐叔叔 (JLC GLOBAL)
- Package: `jlc-ozon-profit-guard` `v2.3.4` (`type: "app"`, SDK `1.2.0`, `tools` + `apps`)
- External dependencies: none (Python 3 stdlib + zero-build ES module React frontend)

## Executed Results

1. **Portability & preset parity**:
   - `tests/qwenpaw_host_check.py`: `Path(__file__).resolve().parent.parent` (zero hardcoded local paths).
   - `TC-03` unified across `app/dashboard.html`, `frontend/dist/index.js`, `tests/test_reproducible_cases.py`, and web `script.js` (`780/10/1800/12%/1800g/30×25×15cm`).
   - `frontend/dist/index.js` Console React UI brought to parity with `app/dashboard.html` (editable inputs drawer, local CSV batch tab, footer disclaimer).
2. **Official `PluginTestHost` (`python tests/qwenpaw_host_check.py`)**:
   - `INSTALL jlc-ozon-profit-guard True active 2.3.4`
   - 7/7 positive tool calls passed
   - 5/5 negative/boundary rejection calls passed
   - 2/2 governance checks passed (`gov:deny_blocks_tool`, `gov:ask_denial_blocks_tool` with `approval_seen=True`)
   - Verdict: **`RESULT 14/14`**
3. **Unit tests (`python -m unittest discover -s tests -p "test_*.py" -v`)**:
   - **`13/13 OK`** (including `PawApp` route registration for `/`, `/health`, `/api/calc`, `/api/batch`, `/api/case`, `/api/rules` and `tool_type="network"` check)
4. **Frontend JS syntax check (`node --check frontend/dist/index.js`)**:
   - Passed
5. **Chinese prose audit (`check_prose.py`)**:
   - `README.md` & community article copy: **0 hits**
6. **QwenPaw official checker (`python -m qwenpaw.plugins.check . --runtime`)**:
   - Executed directly on `v2.3.4` (`compatible`, `load:passed`, `activation:passed`, `cleanup:passed`).
7. **Interactive UI & Demo GIF**:
   - Recorded `docs/images/demo-box-trim.gif` directly from the live plugin dashboard (`TC-02` `25.0 cm` `¥-10.10` → dragged smoothly to `16.7 cm` `¥7.63` → `25 款在售实测` tab).
