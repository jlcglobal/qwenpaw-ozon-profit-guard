# Ozon Profit Guard v2.2.1：带可视化看板的 QwenPaw App 插件

> **一句话听懂（非跨境人 5 秒版）**：这跟「寄一个又大又轻的快递箱被按体积多收运费，加上平台新税按到手价倒扣（`22/122`≈18%），不是按进价加 22%」是一个道理。普通聊天 AI 口算十次错九次，还容易劝卖家一把涨价近三成把链接搞掉绿标。

**v2.2.1 升级为完整交互 QwenPaw App 插件**：自带 **零依赖瑞士金融风离线交互看板**（拖滑块看亏转盈、成本拆解条、普通 AI 对比卡、3×3 穿仓矩阵、本地 CSV 批量体检与报告导出）+ **7 个本地确定性 Python 工具**。模型只负责听懂人话和组织回答，所有金额全由本地代码算出来——**零外网、零密钥、零店铺账号、零写操作**。

## 实机截图

### 1. 拖一下箱子高度滑块，零涨价从亏 `¥-10.10` 翻回赚 `¥7.63`
![压箱前亏损](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/01a-tc02-loss.png)
![压箱后盈利](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/01-dashboard-box-trim.png)

### 2. 25 款脱敏真实店铺商品体检（点击任意一行载入上方计算器）
![25款真实店铺体检](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/02-real-store-25-skus.png)

### 3. 独立纸箱厂对端跨站同意卡演示（网页版）
![跨站同意卡实测](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/03-redblue-cross-site.png)

## 真实店铺案例（已脱敏）

进货价和真实运费来自作者自有 OZON 店铺账本（2026-10-26 至 2026-12-02），售价取 2026-12-02 在售价，包装尺寸和重量从 OZON Seller API 只读拉取。剔除了 5 款默认 `10×10×10 cm` 占位尺寸和 1 款完全重复项，留下 **25 款真实尺寸唯一 SKU**。店名和商品 ID 全部去掉（`data/real_store_case.json`）：

- 平均每件净利（纯自然单，国内贴标按 ¥0 计、未扣广告 DRR）：2026 年 **`¥63.07`** → 2027 新税不动价 **`¥29.22`**
- **2 款** 从赚变亏（`R15` 化妆盒、`R22` 拖把套装），另有 **1 款** 原先就在亏（`R16` 黄油玻璃盒）
- 想保住原利润平均要涨 **`+29.2%`**，**25 款全部** 得分 **3 轮以上** 慢慢涨（12% 佣金公式解恒为 `+27.37%`，20% 佣金为 `+31.15%`）
- 7 款重货运费占落地成本一半以上（平均 **`54.9%`**）；5 款卷纸架触发体积重计费

## 7 个本地工具 + App 看板接口

| 工具 / 路由 | 做什么 |
| :--- | :--- |
| `jlc_calc_ogl_profit` | 单个商品：OGL 6 档运费、抛重检查、2026/2027 净利与 200 欧元门槛 |
| `jlc_audit_sku_batch` | 批量体检（上限 500 SKU），自带压箱省运费测算与安全涨价轮数 |
| `jlc_optimize_and_stress_test` | 压箱临界高度、¥135 / ¥635 运费断崖、3×3 成本×税率压力表 |
| `jlc_quote_flatpack_repack` | 纸箱厂 MOQ 50/200/500 报价仲裁（**演示价目表**，不产生真实下单） |
| `jlc_price_hike_plan` | 每轮不超过 9.5% 的护绿标分步涨价表 |
| `jlc_crossborder_rules` | 新税、绿标、广告 DRR / CTR 止损规则速查 |
| `jlc_real_store_case` | 25 款脱敏真实店铺案例 |
| `PawApp` `/` + `/api/calc` + `/api/case` + `/api/rules` | 零外网离线看板与 Python 单一真源计算接口 |

## 安装

需要 QwenPaw 2.3 及以上（按 SDK 1.2.0 编写，含 `tools` 与 `apps` 能力）。

```bash
pip install "qwenpaw>=2.3"
qwenpaw plugin install ./qwenpaw-ozon-profit-guard
```

## 测试（都是真跑过的）

```bash
# 1. QwenPaw 官方检查器（含运行时激活）
python -m qwenpaw.plugins.check . --runtime
#    结果：compatibility = compatible，runtime_checked = true

# 2. 官方 PluginTestHost（7 正向 + 5 异常拦截 + deny/ask 治理硬拦截）
python tests/qwenpaw_host_check.py
#    结果：status=active，version=2.2.0，RESULT 14/14

# 3. 单元测试（含 PawApp 路由与工具注册校验）
python -m unittest discover -s tests -p "test_*.py" -v
#    结果：13/13 OK
```

## 链接与许可

- 在线网页跨站版（含独立纸箱厂对端站点，联系前弹窗征得同意）：[https://ozon-profit-guard.pages.dev](https://ozon-profit-guard.pages.dev) · [纸箱厂对端](https://carton-supplier-peer.pages.dev)
- 魔搭 AgentHub 智能体：[https://www.modelscope.cn/agents/jlcglobal/ozon-profit-guard](https://www.modelscope.cn/agents/jlcglobal/ozon-profit-guard)
- 源头开源上架项目（122 Stars）：[`jlcglobal/jlc-global-ozon-auto-listing`](https://github.com/jlcglobal/jlc-global-ozon-auto-listing)
- 作者：博乐叔叔（`jlcglobal` / JLC GLOBAL）。GitHub 源码 MIT 许可；AgentScope 插件广场按平台规则以 Apache 2.0 发布。
