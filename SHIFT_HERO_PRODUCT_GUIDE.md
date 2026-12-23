# SHIFT 首页与商品上新操作卡

## 首页 → SHIFT hero

1. Scene mode 选择 Interactive room。Morning、Afternoon、Evening 可分别上传照片，留空恢复对应的内置图。建议同一机位、相同物件位置、3:2 横图，更新 Image alternative text。默认打开傍晚。原图支持微风，自定义照片隐藏微风。台灯保留在照片里，没有开关。
2. 只想放一张图时选择 Static photo 并上传静态图。未上传时回到互动公寓。切换模式保留已有配置。
3. 点击 Product hotspot 选择商品。标题、价格、链接跟随商品，清空选择即隐藏。Optional note 留空时跟随商品的 Everyday use，换品时检查手填内容。Story hotspot 填标题和故事，可加链接与按钮文字，清空标题隐藏。
4. 两种热点合计最多四个，建议保留一至两个。左右、上下滑杆以照片左上角为原点，三个时段共用位置。检查手机和电脑，避开圆角和其他热点。底栏附近会自动向上避让。

## 商品 → 选择商品 → 元字段

以下字段已在 Dev 定义，命名空间均为 custom。只填核实过的内容。产品描述仍在 Shopify 原生描述框维护。

| 后台名称（带 SHIFT 前缀） | 键 | 类型 | 展示位置 |
|---|---|---|---|
| Short product description | space_fit | 单行文本 | 商品卡和标题上方，留空时使用商品类型 |
| Everyday use | use_case | 多行文本 | 商品故事、未另填说明的首页商品热点 |
| Dimensions | dimensions | 单行文本 | 价格下方和 Good to know，含单位 |
| Material | material | 单行文本 | 价格下方和 Good to know |
| Best for | best_for | 多行文本 | Good to know |
| Setup and care | setup_and_care | 多行文本 | Good to know |
| Why I chose it | founder_reason | 多行文本 | 商品故事中的个人选品理由 |
| Lifestyle photo | scene_image | 单文件，限图片 | 故事优先图，单图商品卡的辅助图 |

商品故事有文无图时使用第二张媒体预览，只有主图则排为纯文字。只有场景图时保留图与标题。用途、选品理由和场景图都未填时整段隐藏。旧的演示文案和概念图不再按商品网址自动填入。

迁移时在正式店按同一命名空间、键和类型建立定义，另行上传图片并录入真实资料。主题 ZIP 不包含这些店铺数据。
