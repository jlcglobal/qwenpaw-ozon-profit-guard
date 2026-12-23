# OZON 22% 增值税核价与压箱工具（Ozon Profit Guard v2.3.2）

把箱子压矮几厘米，看看明年收 22% 增值税后能不能不涨价就赚回来。

这是一个本地运行的 QwenPaw 插件，用来帮做俄罗斯 OZON 和 WB 跨境的卖家算清税后利润。所有金额都交给内置的 7 个 Python 函数计算，不靠大模型口算，也不需要联网或填店铺密钥。

![压箱前亏损](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/01a-tc02-loss.png)
![压箱后盈利](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/01-dashboard-box-trim.png)
![25款在售商品实测](https://raw.githubusercontent.com/jlcglobal/qwenpaw-ozon-profit-guard/main/docs/images/02-real-store-25-skus.png)

## 25 款在售商品实测结果

拿自有店铺 25 款脱敏商品跑了一遍（进价和运费取自账本，尺寸重量从接口只读拉取；剔除了 5 款占位尺寸和 1 款重复项；国内贴标按 ¥0 算，不含广告费）。

- 平均单件净利从 **`¥63.07`** 降到 **`¥29.22`**
- **2 款**由赚转亏（`R15` 化妆盒、`R22` 拖把套装），**1 款**原本亏损（`R16` 黄油玻璃盒）
- 想保住原来的利润，平均要涨 **`+29.2%`**；单轮涨幅控制在 9.5% 以内，25 款都得拆成 **3 轮以上**慢慢涨

> 纸箱起订量报价（50 / 200 / 500 个）为演示价目表，仅作对比参考，不产生真实下单。

## 装上怎么试

打开插件页，拖一下左侧箱高滑块就行。也可以直接问助手下面这句。

> 帮我查一下那 25 款在售商品，明年收 22% 税后哪几款会转亏？

## 验证记录

- `python -m qwenpaw.plugins.check . --runtime` → **`compatible`**
- `python tests/qwenpaw_host_check.py` → **`14/14`**（含 `deny`/`ask` 权限拦截）
- `python -m unittest discover -s tests -p "test_*.py" -v` → **`13/13`**
- `node --check frontend/dist/index.js` → **`OK`**

## 相关链接

- [AgentScope 插件广场（App · 已通过安全校验）](https://platform.agentscope.io/plugins/jlc-ozon-profit-guard)
- [网页版（含独立纸箱厂演示站）](https://ozon-profit-guard.pages.dev)
- [魔搭 AgentHub](https://www.modelscope.cn/agents/jlcglobal/ozon-profit-guard)
- 源头开源仓库（122 Stars） [`jlcglobal/jlc-global-ozon-auto-listing`](https://github.com/jlcglobal/jlc-global-ozon-auto-listing)

作者为博乐叔叔（`jlcglobal` / JLC GLOBAL）。GitHub 源码采用 MIT 协议；AgentScope 插件广场按平台规则采用 Apache 2.0。
