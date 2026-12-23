# Ozon Profit Guard：QwenPaw 插件（俄罗斯跨境 22% 增值税核价）

给做 OZON / Wildberries 的跨境卖家用。新税 2027 年 1 月 1 日起生效：22% 增值税从含税售价里扣（22/122，约占售价 18%），不是按成本乘 22%。再加上 OGL 运费按档位和体积重跳价、单次涨价超过约 10% 会掉绿标，很多 12 月还赚钱的商品 1 月就开始亏。

这个插件让 QwenPaw 的模型只负责理解问题和组织回答，所有金额都由本地 Python 代码算出来。不联网、不要店铺账号、不要 API Key。

## 真实店铺案例（已脱敏）

我们用自己 OZON 店里的在售商品跑了一遍：进货价和真实运费来自记账本，售价是 2026-12-02 的在售价，包装尺寸和重量从 OZON Seller API 只读拉取。剔除了 5 款默认 `10×10×10 cm` 占位尺寸和 1 款完全重复项，留下 **25 款真实尺寸唯一 SKU**。店名和商品 ID 全部去掉，只留品类和金额（`data/real_store_case.json`）。

- 平均每件净利（纯自然单，国内贴标按 ¥0 计、未扣广告 DRR）：2026 年 ¥63.07，价格不动的话新税后只剩 ¥29.22
- 2 款从赚钱变亏钱（化妆盒、拖把套装），另有 1 款原本就在亏（黄油玻璃盒）
- 想保住原来的利润，平均要涨 29.2%，25 款全部需要分 3 轮以上慢慢涨（12% 佣金下公式解恒为 +27.37%，20% 佣金下为 +31.15%）
- 7 款重货的运费占到落地成本一半以上（平均 54.9%）

在 QwenPaw 里直接问"看一下真实店铺案例"，会调用 `jlc_real_store_case`。

## 7 个本地工具

| 工具 | 做什么 |
| :--- | :--- |
| `jlc_calc_ogl_profit` | 单个商品：OGL 运费、是否按体积重计费、2026 净利、2027 新税保本价、200 欧元门槛 |
| `jlc_audit_sku_batch` | 批量体检，自带压箱省运费测算和安全涨价轮数 |
| `jlc_optimize_and_stress_test` | 压箱临界高度、¥135 / ¥635 运费断崖、3×3 成本与税率压力表 |
| `jlc_quote_flatpack_repack` | 纸箱厂 MOQ 50 / 200 / 500 报价，扣掉箱子成本后每件净省多少（演示价目表） |
| `jlc_price_hike_plan` | 每轮不超过 9.5% 的分步涨价表 |
| `jlc_crossborder_rules` | 新税、绿标、广告 DRR / CTR 止损等规则速查 |
| `jlc_real_store_case` | 上面那份 25 款脱敏真实案例 |

## 安装

需要 QwenPaw 2.3 及以上（插件按 SDK 1.2.0 写）。

```bash
pip install "qwenpaw>=2.3"
qwenpaw plugin install ./qwenpaw-ozon-profit-guard
```

## 测试（都是真跑过的）

```bash
# 1. QwenPaw 官方检查器，含运行时激活
python -m qwenpaw.plugins.check . --runtime
#    结果：compatibility = compatible，runtime_checked = true

# 2. 用 QwenPaw 官方 PluginTestHost 真实安装并逐个调用 7 个工具
python tests/qwenpaw_host_check.py
#    结果：status=active，7 个工具全部注册，7/7 通过

# 3. 计算逻辑单测（不装 QwenPaw 也能跑）
python -m unittest discover -s tests -p "test_*.py" -v
#    结果：8 个测试通过（没装 QwenPaw 时跳过插件注册那 1 个）
```

同一套计算逻辑也在网页版 Ozon Profit Guard（[https://ozon-profit-guard.pages.dev](https://ozon-profit-guard.pages.dev) · [源码](https://github.com/jlcglobal/ozon-profit-guard) · [纸箱厂对端](https://carton-supplier-peer.pages.dev)）里用 JavaScript 实现了一遍，25 款真实商品两边结果完全一致（最大误差 ¥0.00）。

## 文件

- `plugin.json`、`ozon_guard_plugin.py`：插件入口（SDK 1.2.0，工具类型 `internal`）
- `ozon_guard_tools.py`、`jlc_calc.py`：计算逻辑，只用 Python 标准库
- `SKILL.md`、`AGENTS.md`、`agent.json`、`agent-card.json`：Agent 说明与卡片
- `data/`：12 款样例店铺 CSV、31 款脱敏真实案例
- `tests/`、`docs/TEST_REPORT.md`：测试与报告

源头项目：[`jlcglobal/jlc-global-ozon-auto-listing`](https://github.com/jlcglobal/jlc-global-ozon-auto-listing)。MIT 许可。
