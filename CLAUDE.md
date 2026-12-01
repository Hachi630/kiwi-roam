# Kiwi Roam - 新西兰随机抽选网站

一个全新西兰的地图抽签网站：从没去过的徒步路线、公园、海滩、景点、瀑布里随机抽一个，去过后打卡、评分、写笔记，慢慢集满"图鉴"。中英双语，可切换。全部用免费服务，运行成本 0。

- 完整方案文档：https://claude.ai/artifact/ECZ7sA8wWjzi1gyovhw86N
- 设计画布（MVP 样图 + 各风格稿，**选定风格 E 温馨岛屿**）：https://claude.ai/artifact/WAbHqrC4KRt6UESeaYThUE

---

## 1. 技术栈（已定）

| 部分 | 选择 |
| --- | --- |
| 前端 | Vite + React + TypeScript |
| 地图 | MapLibre GL JS（不用 Google Maps / Mapbox） |
| 默认底图 | OpenFreeMap：`https://tiles.openfreemap.org/styles/liberty`（免 key，不限次数，已实测能放大到街道级别） |
| 地形 / 卫星底图 | LINZ Basemaps（免费，需要 API key，见下） |
| 多语言 | react-i18next，`src/locales/zh.json` + `en.json` |
| 用户数据 | 阶段 1-2：IndexedDB（建议 `idb` 或 Dexie）；阶段 3：Supabase |
| 部署 | Cloudflare Pages（push 自动部署） |
| 数据脚本 | Python（geopandas / pyproj / shapely），放在 `scripts/` |

### LINZ 底图

- 标准 key：打开 https://basemaps.linz.govt.nz 网站自动分配，90 天过期；上线前发邮件到 basemaps@linz.govt.nz 申请开发者 key（不过期，绑定域名）
- 标准额度：1,000 次/分钟，1,000,000 次/月
- key 放在 `.env`：`VITE_LINZ_KEY=...`，**不要提交到仓库**
- 卫星（栅格）：`https://basemaps.linz.govt.nz/v1/tiles/aerial/WebMercatorQuad/{z}/{x}/{y}.webp?api=${KEY}`
- 地形（矢量样式）：`https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=${KEY}`
- 底图地址统一放在 `src/config/basemaps.ts`，方便以后换源（备选：Maptoolkit.org、自托管 Protomaps）

### 导航

不接任何付费 API，直接生成链接：`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

### 署名（必须）

地图角落固定显示：© OpenStreetMap contributors · OpenFreeMap · LINZ（CC BY 4.0）· DOC。

---

## 2. 地点数据

由 `scripts/build_places.py` 离线生成，输出静态 GeoJSON 到 `public/places/`，每季度重跑一次。

**来源**
- DOC Open Spatial Data Portal（https://maps.doc.govt.nz）：Walking and Tramping Experiences（主数据，有时长、难度、官网链接）、Tracks、Huts、Campsites
- OpenStreetMap Overpass API：`natural=beach`、`leisure=park`、`tourism=viewpoint`、`waterway=waterfall`、`tourism=attraction`，范围限定新西兰

**清洗步骤**
1. DOC 数据是 NZTM（EPSG:2193），统一转成 WGS84
2. 步道取起点，海滩和公园取中心点
3. 去掉没有名字的；公园面积小于约 1 公顷的去掉
4. 同名且距离小于 500 米的合并，优先保留 DOC 版本
5. 按大区边界补上 `region` 和 `island`（N / S）
6. 输出：`public/places/<region>.geojson`，外加 `public/places/index.geojson`（全国概要，首屏聚合用）
7. id 必须稳定（例如 `doc-<id>`、`osm-<type>-<id>`），重跑脚本不能变，否则用户打卡记录会对不上

**第一步先只做 Auckland 和 Canterbury 两个大区**，跑通后再扩到全国。

---

## 3. 数据模型

```ts
type PlaceType = 'hike' | 'beach' | 'park' | 'sight' | 'falls';

type Place = {
  id: string;
  name: string;              // 保留英文 / 毛利语原名，不翻译
  type: PlaceType;
  lat: number;
  lng: number;
  region: string;
  island: 'N' | 'S';
  durationMin?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  summary?: string;
  source: 'doc' | 'osm' | 'council';
  sourceUrl?: string;
};

type UserPlace = {
  placeId: string;
  status: 'want' | 'visited' | 'skip';
  rating?: 1 | 2 | 3 | 4 | 5;
  visitedOn?: string;        // YYYY-MM-DD
  note?: string;
  updatedAt: string;         // ISO，同步时按时间合并
};

type DrawLog = { placeId: string; drawnAt: string };
```

---

## 4. 抽选算法

1. **筛选**：类型、地区、时长区间（时长为空算符合）、距离（浏览器定位算直线距离；定位被拒就让用户选出发城市）
2. **排除**：`skip` 永远排除；开启"只抽没去过的"时排除 `visited`；最近 7 天抽过的排除
3. **加权**：普通 1；`want` 3；开启"近的优先"时乘以随距离递减的系数
4. **抽取**：加权随机，约 0.6 秒跳动动画，地图 flyTo 到结果（zoom 13-14）
5. **没结果**：提示放宽哪个条件最有效

写成纯函数 `src/lib/draw.ts`，配单元测试（Vitest）。

---

## 5. 界面：风格 E「温馨岛屿」

原创的温馨游戏风，**不使用任何任天堂 / 动森的角色、图标、Logo**。交互核心是卡片滑动（左滑跳过、右滑想去、上滑或按钮出发）。参考画布里的 `cozy/CozyDesk.dc.html` 和 `cozy/CozyPhone.dc.html`。

### 设计 token

```ts
export const colors = {
  bg: '#BFE6DA',          // 薄荷绿底，配 #A9DCCB 点阵（radial-gradient，间距 22px）
  panel: '#FFF8E7',       // 奶油色面板
  panelLip: '#E3D3B0',    // 面板 / 白色按钮的底部"唇边"阴影
  ink: '#5A4632',         // 主文字（深棕）
  inkSoft: '#7A6248',     // 次要文字
  primary: '#5CC48A',     // 出发 / 当前导航
  primaryLip: '#3E9E68',
  want: '#FFD66B',        // 想去
  wantLip: '#E0B444',
  sticker: '#FF9AA2',     // "抽中啦!" 贴纸
  stickerLip: '#E07882',
  sea: '#7FD3E0',
  sand: '#F7E3A6',
  land: '#8ED081',
  landEdge: '#6DBE6A',
  cardBack1: '#FBE8C4',
  cardBack2: '#F5D9A8',
};

export const typeColors = {
  hike: '#3E9E68', beach: '#3F8FD0', park: '#E77FA0', sight: '#E9A23B', falls: '#8C6FD6',
};
```

- 字体：Baloo 2（拉丁，500/700/800）+ Noto Sans SC（中文，500/700/900），Google Fonts
- 圆角：面板 24-36px，按钮全圆角（pill）
- "糖果唇边"：按钮和卡片用 `box-shadow: 0 5px 0 <lip色>`，按下时 `translateY(4px)` 并缩小阴影
- 卡片堆：后面两张分别旋转 +6° / -4°，颜色 cardBack2 / cardBack1；前卡旋转 -1°，白色 4px 描边
- "抽中啦!" 贴纸：右上角，旋转 8°
- 地图标记：白色圆形徽章（26px）+ 类型色小图标；抽中的放大到 34px、底色 `#FFE38A`；去过的底色 `#F1E6CC`、图标变灰棕；想去的加 3px 金色外圈
- 地图图标 path（16×16 viewBox）：
  - hike `M8 2 L14 13 H2 Z`
  - beach `M1 10 Q4 6 7 10 T13 10 T15 10 V13 H1 Z`
  - park `M8 3 a3 3 0 1 1 0 6 a3 3 0 1 1 0 -6 M7 9 h2 v5 h-2 z`
  - sight `M8 1.5 L10 6 L15 6.5 L11.2 9.6 L12.4 14.5 L8 11.8 L3.6 14.5 L4.8 9.6 L1 6.5 L6 6 Z`
  - falls `M8 2 C11 7 13 9 13 11 a5 5 0 0 1 -10 0 C3 9 5 7 8 2 Z`
- 吉祥物：原创奇异鸟 "Kiwi 向导"（棕色圆身体 + 长弯喙 + 粉腮红），用对话气泡给推荐；SVG 见画布文件
- MapLibre 样式：在 OpenFreeMap liberty 基础上改色（水 sea、陆地 land、海岸线 sand），做出岛屿感

### 布局

- **桌面**：顶部奶油色胶囊导航（Logo / 抽签 / 岛屿地图 / 我的图鉴 / 中·EN）；左栏 Kiwi 气泡 + 卡片堆 + 三个按钮（跳过 / 出发! / 想去）；右侧大地图，左上图例，右下"我的图鉴 3/14"
- **手机**：顶部 Logo + 语言切换；Kiwi 气泡；卡片堆；三个按钮；底部胶囊导航（抽签 / 岛屿地图 / 图鉴）
- 键盘：← 跳过 · → 想去 · ↑ 出发

### 已知待改

- 绿底白字、粉底白字对比度偏低：上线前把 primary / sticker 稍微加深到 4.5:1，保持整体观感

---

## 6. 多语言

- 首次打开按 `navigator.language` 选，之后记在 localStorage
- 所有界面文字走 i18n key，新增文字时 zh / en 一起写
- 地点名不翻译；简介两种语言都显示原文（以后再考虑中文简介）
- 验收：切到英文后界面没有残留中文

---

## 7. 分阶段计划

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| 0 数据 | DOC + Overpass → 清洗 → GeoJSON（先 Auckland、Canterbury） | 每个大区有文件；抽查 20 个地点位置和名称正确 |
| 1 MVP | 地图 + 聚合 + 底图切换 + 筛选 + 卡片抽签 + 结果卡 + 本地打卡评分 + 中英切换，部署 Cloudflare Pages | 手机上能抽、能导航、能打卡；刷新后记录还在；英文模式无中文残留 |
| 2 好用 | PWA、按距离抽、图鉴 / 统计页、JSON 导入导出备份 | 没信号能打开看自己的记录；备份能还原 |
| 3 同步 | Supabase 登录 + 同步（RLS：每人只能读写自己的） | 手机打卡，电脑刷新可见 |
| 4 加分 | 照片、天气（Open-Meteo）、共享清单、季节推荐、徽章 | 逐项定 |

### 阶段 1 开工清单

- [ ] 拿 LINZ 标准 key，测试地形和卫星底图
- [ ] 初始化 Vite + React + TS + MapLibre + react-i18next + Vitest
- [ ] 跑通数据脚本（Auckland、Canterbury）
- [ ] 接 Cloudflare Pages
- [ ] 定域名（先用 pages.dev）

---

## 8. 建议目录结构

```
/
├─ CLAUDE.md
├─ scripts/
│  └─ build_places.py
├─ public/
│  └─ places/            # 生成的 GeoJSON
├─ src/
│  ├─ config/basemaps.ts
│  ├─ lib/draw.ts        # 抽签纯函数 + 测试
│  ├─ lib/db.ts          # IndexedDB
│  ├─ locales/zh.json
│  ├─ locales/en.json
│  ├─ theme/tokens.ts
│  ├─ components/        # Map, CardDeck, PlaceCard, KiwiBubble, Filters, Dex...
│  └─ App.tsx
└─ .env.example          # VITE_LINZ_KEY=
```

## 9. 约定

- 不提交任何 key；`.env` 进 `.gitignore`
- 写注释和 commit message 用英文，界面文案中英双语
- 文案里用普通连字符 "-"，不用长破折号
