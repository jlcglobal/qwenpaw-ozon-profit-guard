# Ozon Profit Guard v2.3.1

**拖动箱高滑块，1 秒看清 22% 新税下亏钱货怎么零涨价翻回赚钱。**

JLCPro 同款「宣纸 · 墨砚 · 朱砂印」配色 + `Georgia` `tnum`/`lnum` 等宽衬线数字极简 **QwenPaw App 插件**（零外网 · 零密钥 · 零写操作）：内置 `①→②→③` 引导低噪声交互看板 + 7 个本地确定性 Python 工具。

![压箱前亏损](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/01a-tc02-loss.png)
![压箱后盈利](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/01-dashboard-box-trim.png)
![25款真实店铺体检](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/02-real-store-25-skus.png)

## 三个核心数字（25 款脱敏真实店铺实测）
- 平均每件净利：**`¥63.07` → `¥29.22`**
- **2 款转亏**（`R15` 化妆盒、`R22` 拖把套装），**1 款原亏**（`R16` 黄油玻璃盒）
- 保利平均需涨 **`+29.2%`**，全部得分 **3 轮以上** 慢慢涨（单轮 ≤9.5% 护绿标）

> 口径：自有 OZON 店铺账本进价/运费 + 接口只读尺寸（剔除 5 款占位尺寸与 1 款重复项；国内贴标 ¥0、不含广告费）。纸箱 MOQ 报价为演示价目表，不产生真实下单。

## 验证
- `python -m qwenpaw.plugins.check . --runtime` → **`compatible`**
- `python tests/qwenpaw_host_check.py` → **`14/14`**（含 `deny`/`ask` 治理硬拦截）
- `python -m unittest discover -s tests -p "test_*.py" -v` → **`13/13`**
- `node --check frontend/dist/index.js` → **`OK`**

## 链接
- [AgentScope 插件广场（App · 已扫描）](https://platform.agentscope.io/plugins/jlc-ozon-profit-guard)
- [网页跨站版（含独立纸箱厂对端站点）](https://ozon-profit-guard.pages.dev)
- [魔搭 AgentHub](https://www.modelscope.cn/agents/jlcglobal/ozon-profit-guard)
- 源头仓库（122 Stars）：[`jlcglobal/jlc-global-ozon-auto-listing`](https://github.com/jlcglobal/jlc-global-ozon-auto-listing)

作者：博乐叔叔（`jlcglobal` / JLC GLOBAL）。GitHub 源码 MIT；AgentScope 插件广场按平台规则采用 Apache 2.0。
