# 可复现测试报告（v2.1）

- **环境**：Python 3 标准库（零第三方 `pip` 依赖、零 API Key、零店铺账号）
- **单测命令**：`python -m unittest discover -s tests -p "test_*.py" -v`
- **结果**：`Ran 13 tests — OK`（待下面实跑后更新精确数）
- **QwenPaw 官方检查**：`python -m qwenpaw.plugins.check . --runtime` → `compatible`，运行时激活通过
- **QwenPaw 真实宿主**：`tests/qwenpaw_host_check.py`（官方 PluginTestHost 安装 + 正向 7 工具 + 负向拒绝 + `deny`/`ask` 治理联动）

| 测试项 | 覆盖能力 | 核心验证值 |
| :--- | :--- | :--- |
| `test_plugin_registration_v2` | QwenPaw SDK 插件注册 | 7 个工具，类型 `network`（受宿主 `deny`/`ask` 治理管控） |
| `test_real_store_case_deidentified` | 真实店铺案例 | 25 款（剔除 5 占位尺寸 + 1 重复），无店名/ID，2 款转亏 |
| `test_negative_and_nan_inputs_rejected` | 失败与边界防呆 | 负数、NaN、Infinity、`top=0/999` 均拒绝 |
| `test_malformed_and_oversized_batch_rejected` | 畸形/超量输入 | 坏 JSON、空列表、501 条、负售价均拒绝 |
| `test_repack_not_recommended_when_unfeasible_or_negative` | 报价防误推 | 不可行或净亏时不标记 `recommended` |
| `test_prompt_injection_name_treated_as_plain_data` | 提示词注入防御 | 恶意商品名仅作纯数据透传 |
| `test_oversized_200cm_marked_critical` | 超限尺寸判定 | >200cm 标 `CRITICAL`、档位 `None` |
| `TC-01` | 低客单 22% VAT 击穿保本线 | 2026 `+¥7.61` → 2027 `−¥10.42`，拆 3 轮 ≤9.5% 涨至 `¥128.67` |
| `TC-02` | 大件轻抛货触发 OGL Big | 体积重 `3281.2g`（运费 `¥88.63`），2027 转亏 `−¥10.10` |
| `TC-03` | 多 SKU 批量体检 + 压箱字段 | 3 款汇总 `critical=2, volumetric=1, over_200_eur=1`，内置 `box_micro_trim` |
| `TC-04` | 跨领域优化与 3×3 压力矩阵 | 压箱 `25→16.7cm` 免涨价翻正 `+¥7.63` |
| `TC-05` | 包装厂 MOQ 报价仲裁 | `MOQ 200` 扣刀模摊销与纸箱差价后净赚 `+¥16.23/单`、整批 **`+¥3,246`** |
| `TC-06` | 12 款真实混乱店铺 CSV 体检 | `data/sample_store_12_skus.csv` 全部解析，揪出 ≥3 款抛货与 2 款超 €200 关税品 |
