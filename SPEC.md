# SPEC.md — FocusTown 风格 3D 治愈系多人专注自习室（Web 端）

## 1. 项目概述与核心目标

### 1.1 产品定位
构建一款对标 **FocusTown** 的 3D 治愈系多人实时虚拟自习室与番茄钟 Web 应用。采用类似《动物森友会》的低多边形（Low-Poly）/ 粘土微缩箱庭美术风格，主打**低压力同频陪伴、可拉近观赏的 3D Q 版角色养成、番茄钟/阅读计时、装扮经济与白噪音氛围**。

### 1.2 核心体验原则（AI 编码必须遵守）
1. **3D 镜头自由且顺滑（核心体验）**：支持从“箱庭全景”无缝平滑拉近至“单个角色/桌面特写”，玩家可近距离欣赏自己的 3D 角色装扮、桌搭细节和好友动作。
2. **2D HUD 极简克制**：3D 画布始终占满 `100vw × 100vh`，UI 面板采用半透明毛玻璃浮层（可一键收起进入纯净挂机模式），绝不遮挡画面中心人物。
3. **无打扰轻社交与合规**：公共房间禁止自由文字聊天，全部采用**预设状态标签 + 预设表情气泡互动**（如送冰美式、拍一拍），彻底规避 UGC 内容审核风险与社交打扰。
4. **资产渐进增强**：MVP 阶段使用 Three.js 程序化低多边形几何体构建高颜值 Q 版角色与场景，但架构必须预留 `.glb` / `.gltf` 模型替换接口。

---

## 2. 技术栈与系统架构

### 2.1 推荐技术栈（严格锁定，禁止随意替换）
| 层级 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| **前端框架** | Next.js 14+ (App Router) + TypeScript | 现代 React 生态，便于部署与扩展 |
| **3D 渲染引擎** | Three.js + `@react-three/fiber` (R3F) + `@react-three/drei` | 声明式 3D 组件，极利于 AI 维护与拆分 |
| **镜头控制** | `@react-three/drei` 中的 `<CameraControls />` (基于 `camera-controls`) | 支持平滑过渡 `setLookAt()`、缩放限制与视角锁定 |
| **状态管理** | `zustand` | 彻底解耦 3D Canvas 高频渲染与 2D HUD 状态 |
| **样式与动效** | Tailwind CSS + `lucide-react` + `framer-motion` | 治愈系毛玻璃 UI 与轻量弹窗过渡 |
| **图表统计** | `recharts` | 专注时长趋势图、每日分布与阅读统计 |
| **实时联机与数据** | Supabase (Auth + PostgreSQL + Realtime Presence) | 零自建 WebSocket 运维成本，MVP 阶段支持 LocalStorage + Mock Bot 降级运行 |
| **音频系统** | Web Audio API（程序化白噪音）+ `<audio>`（Lo-Fi 曲目播放） | 支持多轨独立音量混音 |

### 2.2 系统架构图

```mermaid
graph TD
    subgraph Client ["前端应用 (Next.js + TypeScript)"]
        UI["2D 悬浮 HUD 层 (Tailwind + Framer Motion)"]
        Store["Zustand 全局状态中心 (Room / Timer / Avatar / Economy / Audio)"]
        Canvas3D["3D 箱庭画布 (React Three Fiber)"]
        CamCtrl["三态智能镜头控制器 (全景 / 座位特写 / 换装近景)"]
        AudioEng["多轨音频引擎 (Lo-Fi + 雨声/咖啡馆/键盘白噪音)"]
    end

    subgraph Realtime ["联机与数据层 (Supabase / Local Mock)"]
        Presence["Realtime Presence (实时座位/状态/专注倒计时同步)"]
        Broadcast["Realtime Broadcast (轻互动气泡/好友连线)"]
        DB[("PostgreSQL (用户档案/装扮背包/专注日志/书架)")]
    end

    UI <--> Store
    Canvas3D <--> Store
    CamCtrl --> Canvas3D
    AudioEng <--> Store
    Store <--> Presence
    Store <--> Broadcast
    Store <--> DB
```

---

## 3. 3D 场景、人物与相机交互规范（重点模块）

### 3.1 三态相机控制系统（满足“人物可拉近”核心诉求）
使用 `<CameraControls makeDefault />` 实现以下 3 种相机模式与自由缩放：

| 相机模式 (`cameraMode`) | 触发条件 | 镜头行为与参数规范 |
| :--- | :--- | :--- |
| **1. 全景箱庭模式 (`overview`)** | 默认进入 / 点击右上角「全景」按钮 | 俯视 45° 等距视角，完整展示整个房间与所有座位。<br>`position: [10, 9, 10]`, `target: [0, 0.8, 0]`。<br>**允许用户自由滚轮拉近**：`minDistance={2.2}`, `maxDistance={22}`, `maxPolarAngle={Math.PI / 2.15}`（防止穿地）。 |
| **2. 人物特写跟随模式 (`focus_character`)** | 点击「拉近看我」按钮 / 双击任意已落座的 3D 角色 / 点击右下角视角切换 | 相机平滑插值 (`enableTransition = true`) 移动到目标角色的斜前方 35° 近景。<br>计算公式：`target = [seat.x, seat.y + 0.9, seat.z]`，`position = [seat.x + dirX * 2.8, seat.y + 1.8, seat.z + dirZ * 2.8]`。<br>用户仍可在特写视角下围绕该人物 360° 旋转和继续拉近至 `1.8` 单位观察面部与桌面道具。 |
| **3. 换装间近景模式 (`wardrobe`)** | 打开右侧「衣橱/装扮」面板 | 相机平滑拉近至用户角色正前方偏右（目标点稍微向左偏移 `0.5` 单位，为右侧换装抽屉留出视觉空间），`distance ≈ 2.4`，实时预览帽子、眼镜、衣服、桌宠的 3D 穿戴效果，支持鼠标拖动旋转角色查看背面。 |

### 3.2 3D Q 版角色规范（Modular Low-Poly Avatar）
角色采用模块化组件 `<Avatar3D config={avatarConfig} state={userState} />`，确保拉近后依然精致可爱：
- **身体结构**：圆润低多边形头部（带腮红、眨眼动画眼睛）、躯干（可换上衣配色/卫衣/毛衣）、可动双臂（打字/翻书/托腮微动画）、双腿。
- **可穿戴插槽（Slots）**：
  - `hairStyle`: 短发 / 丸子头 / 波波头 / 卷发 + 发色
  - `headwear`: 无 / 贝雷帽 / 头戴式耳机 / 小熊耳发箍 / 渔夫帽
  - `eyewear`: 无 / 圆框眼镜 / 墨镜
  - `outfit`: 卫衣 / 针织开衫 / 衬衫 + 主题色
  - `deskProp`: 桌面专属摆件（热美式 / 招财猫 / 多肉绿植 / 复古台灯 / 睡觉的小橘猫）
- **状态驱动微动画**：
  - `idle`（空闲）：轻微呼吸起伏 + 偶尔眨眼。
  - `focusing`（专注中）：身体微前倾，双手敲击桌面笔记本或翻书，桌面台灯亮起暖光点光源，头顶浮现极简「专注中 + 剩余时间」标签（可隐藏）。
  - `break`（休息中）：向后靠背伸懒腰，头顶浮现咖啡杯图标。
  - `reacting`（收到互动）：收到好友“送美式/加油”时，角色 Q 弹跳跃一次并冒出 3D 飘浮爱心/星星粒子。

### 3.3 主题场景列表（MVP 首发 2 套，架构支持无限扩展）
1. **雨夜 24H 便利店（`rainy_cafe`）**：暖木色吧台与 8 个靠窗/卡座，窗外深蓝夜色 + 3D 飘落雨丝 + 暖黄路灯 + 发光“24H”霓虹灯牌 + 零食货架/冷饮柜。
2. **深夜亮灯书房（`night_study`）**：原木大长桌与 8 个座位、落地书架、绿植、地毯上微微起伏睡觉的 3D 猫咪、窗外微光星空。
3. **（预留扩展）海边慢车（`coastal_train`） / 森林图书馆（`forest_lib`）**：作为商店可解锁的高级场景。

---

## 4. 核心功能模块详细规格（FocusTown 核心对标）

### 4.1 多人实时自习室与好友组队
- **选座落座**：房间内设 8~12 个交互座位。空位显示柔和呼吸光环，点击空位即可落座（带下落弹性动画），再次点击其他空位可丝滑换座。
- **同频状态展示**：每个在座角色头顶通过 `@react-three/drei` 的 `<Html>` 显示轻量铭牌：昵称、状态标签（如「写代码」「考研」「看书」「摸鱼恢复中」）、地区/国旗标识（可选）。支持一键隐藏铭牌以获得纯净画面。
- **好友密码房 & 彩色连线（FocusTown 标志性功能）**：
  - 支持「创建私密房间（生成 6 位房间码 + 分享链接）」与「加入房间」。
  - 当房内有好友组队专注时，在两位角色的 3D 坐标之间渲染一条**发光的柔和弧形贝塞尔连线（`<QuadraticBezierLine />`）**，象征同频陪伴，且组队专注享受 **1.5x ~ 2x 咖啡豆加成**。
- **无打扰轻互动**：点击任意其他角色，弹出迷你悬浮菜单：
  - `☕ 送一杯冰美式` / `✨ 拍一拍加油` / `🔍 拉近看看`
  - 触发后通过 Realtime Broadcast 同步，对方角色头顶飘起气泡并弹跳。
- **冷启动防空房机制（Ambient Bots）**：当真实在线人数 `< 5` 时，本地/服务端自动补充 4~6 名带真实感番茄钟周期的虚拟陪伴角色（可由用户在设置中关闭），确保任何时间进房都有温暖氛围。

### 4.2 专注计时器与阅读模式
- **双模式计时**：
  1. **番茄钟模式（Pomodoro）**：支持预设（25/5、45/10、50/10）与自定义专注/休息时长；状态极佳时支持**「跳过休息，直接下一轮」**；支持正计时（心流模式）。
  2. **阅读模式（Reading Mode）**：可关联个人虚拟书架中的某本书籍，专注结束时弹窗记录「本次读至第 X 页」或「读完打卡」，自动更新阅读进度条。
- **温和防分心提醒（Web 端适配）**：
  - 监听 `document.visibilitychange`。若用户开启「严格专注模式」，切出标签页超过 15 秒后，切回时给出温和提示并在本次记录中标记分心次数（不暴力清零时长，保留 FocusTown 的低压力容错体验）。
- **任务目标与轻量复盘**：开始前可选填本轮一句话目标；专注完成时弹出**结算卡片（支持导出精美热敏小票/明信片 PNG）**，发放咖啡豆奖励。

### 4.3 游戏化经济与装扮商店（Coffee Beans Economy）
- **货币获取规则**：
  - 专注每满 1 分钟获得 `2 咖啡豆`。
  - 单次连续专注满 `25 分钟` 以上，额外获得 `+20 咖啡豆` 完整周期奖励。
  - 好友连线组队专注，全程奖励 `× 1.5`。
- **3D 装扮商店 & 衣橱（Shop & Wardrobe）**：
  - 分类：`发型`、`头饰`、`眼镜`、`服饰`、`桌面摆件`、`房间主题`。
  - 商店内点击任意未购买物品，可直接在 3D 换装视角下**实时试穿预览**，确认后消耗咖啡豆解锁并永久存入背包。

### 4.4 音频与环境白噪音混音器
- 内置独立音频控制浮窗，支持**音乐 + 多轨环境音同时混音**：
  - **背景音乐**：Lo-Fi Hip-Hop / 轻爵士 / 治愈钢琴（切歌、暂停、总音量）。
  - **环境白噪音（支持多轨叠加滑块）**：窗外雨声、咖啡馆微弱人声、机械键盘敲击声、壁炉柴火声（使用 Web Audio API 实时合成或无缝循环音频）。

### 4.5 数据统计与虚拟书架
- **数据面板（Stats Modal）**：
  - 今日总专注时长、连续打卡天数（Streak）、历史累计咖啡豆。
  - 周/月专注时长柱状图（Recharts），按状态标签分类的饼图。
- **个人书架（Bookshelf Modal）**：
  - 添加书名、总页数、封面色；展示「在读」与「已读完」书单及每本书累计投入的阅读时长。

---

## 5. 核心数据结构与数据库 Schema

### 5.1 TypeScript 核心类型定义 (`src/types/index.ts`)

```typescript
export type CameraMode = 'overview' | 'focus_character' | 'wardrobe';
export type TimerMode = 'pomodoro' | 'stopwatch' | 'reading';
export type UserFocusState = 'idle' | 'focusing' | 'break';

export interface AvatarConfig {
  skinColor: string;
  hairStyle: 'short' | 'bun' | 'bob' | 'curly';
  hairColor: string;
  headwear: 'none' | 'beret' | 'headphones' | 'bear_ears' | 'bucket_hat';
  eyewear: 'none' | 'round_glasses' | 'sunglasses';
  outfit: 'hoodie' | 'cardigan' | 'shirt';
  outfitColor: string;
  deskProp: 'coffee' | 'cat_figurine' | 'succulent' | 'orange_cat' | 'lamp';
}

export interface RoomOccupant {
  userId: string;
  nickname: string;
  seatIndex: number;           // 0 ~ 7
  statusTag: string;           // 预设标签，如 "写代码中" / "阅读中"
  focusState: UserFocusState;
  timerEndsAt: number | null;  // Unix timestamp (ms)
  avatar: AvatarConfig;
  teamGroupId?: string | null; // 相同 ID 的好友渲染 3D 彩色连线
  isBot?: boolean;
}

export interface FocusSessionRecord {
  id: string;
  userId: string;
  mode: TimerMode;
  statusTag: string;
  taskNote?: string;
  bookId?: string;
  durationMinutes: number;
  beansEarned: number;
  roomTheme: string;
  completedAt: string;         // ISO Date
}

export interface BookItem {
  id: string;
  title: string;
  author?: string;
  totalPages: number;
  currentPage: number;
  coverColor: string;
  totalFocusMinutes: number;
  status: 'reading' | 'finished';
}
```

### 5.2 Supabase PostgreSQL Schema（供后端持久化阶段使用）

```sql
-- 用户档案与经济系统
create table profiles (
  id uuid references auth.users primary key,
  nickname text not null default '深夜旅人',
  beans integer not null default 100,
  avatar_config jsonb not null,
  unlocked_items text[] not null default array['short', 'none', 'hoodie', 'coffee', 'rainy_cafe'],
  created_at timestamptz default now()
);

-- 专注历史记录
create table focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  mode text not null,
  status_tag text not null,
  task_note text,
  book_id uuid,
  duration_minutes integer not null,
  beans_earned integer not null,
  room_theme text not null,
  completed_at timestamptz default now()
);

-- 虚拟书架
create table books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  title text not null,
  author text,
  total_pages integer not null default 200,
  current_page integer not null default 0,
  cover_color text not null default '#D97706',
  total_focus_minutes integer not null default 0,
  status text not null default 'reading',
  updated_at timestamptz default now()
);
```

---

## 6. 项目目录结构与状态管理

```text
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  # 主入口：挂载 3D Canvas + 2D HUD
│   └── room/[roomId]/page.tsx    # 好友私密房间路由
├── components/
│   ├── scene/                    # 所有 R3F 3D 组件
│   │   ├── StudyCanvas.tsx       # <Canvas> 配置、灯光、阴影、DPR 限制
│   │   ├── CameraRig.tsx         # 三态智能镜头控制器 (核心)
│   │   ├── Avatar3D.tsx          # 模块化低多边形 3D 角色与动画
│   │   ├── FriendTether.tsx      # 好友同频 3D 彩色弧形连线
│   │   ├── SeatSlot.tsx          # 座位光环、点击落座与铭牌
│   │   └── themes/
│   │       ├── RainyCafeRoom.tsx # 场景1：雨夜 24H 便利店
│   │       └── NightStudyRoom.tsx# 场景2：深夜亮灯书房
│   ├── hud/                      # 所有 2D 毛玻璃 UI 浮层
│   │   ├── TopBar.tsx            # 房间切换、人数、咖啡豆余额、视角快捷按钮
│   │   ├── TimerDock.tsx         # 底部/左侧专注计时控制条（可折叠）
│   │   ├── WardrobeDrawer.tsx    # 右侧 3D 换装与商店抽屉
│   │   ├── AudioMixerPopover.tsx # 白噪音与 Lo-Fi 混音面板
│   │   ├── StatsModal.tsx        # 专注统计与虚拟书架弹窗
│   │   ├── ReceiptModal.tsx      # 专注结束热敏小票结算 & PNG 导出
│   │   └── OccupantMenu.tsx      # 点击陌生人/好友的轻互动气泡菜单
├── stores/
│   ├── useRoomStore.ts           # 房间主题、座位列表、相机模式、聚焦目标 ID
│   ├── useTimerStore.ts          # 番茄钟/阅读计时状态、剩余秒数、任务目标
│   ├── useUserStore.ts           # 用户信息、AvatarConfig、咖啡豆、已解锁物品、书架
│   └── useAudioStore.ts          # 音频开关、各轨道音量
├── lib/
│   ├── audioEngine.ts            # Web Audio API 实时白噪音合成器
│   ├── botSimulator.ts           # 冷启动虚拟陪伴角色生成器
│   └── supabase.ts               # Supabase Realtime Presence & DB 封装
└── constants/
    ├── seats.ts                  # 每个场景的 8 个座位精确 3D 坐标与朝向
    └── shopItems.ts              # 所有装扮、摆件与场景的定价配置
```

---

## 7. 性能与体验底线（Guardrails）

1. **渲染性能**：`<Canvas dpr={[1, 2]} shadows="percentage" />`，限制最高 DPR 为 2；雨滴、星星等粒子必须使用 `THREE.InstancedMesh` 渲染，严禁为每个粒子创建独立 Mesh，确保普通笔记本核显稳定 60 FPS。
2. **相机防穿模**：所有 `CameraControls.setLookAt()` 过渡必须带有阻尼平滑（`smoothTime={0.6}`），并限制最小俯仰角与最大缩放距离，避免视角穿透墙体或地板。
3. **响应式布局**：优先保证桌面端（≥1024px）副屏挂机体验，同时在移动端自动将左侧控制栏折叠为底部抽屉。
4. **本地优先持久化**：未登录状态下，用户装扮、咖啡豆余额、专注历史、书架数据全部自动持久化到 `localStorage`，刷新页面不丢失。

---

## 8. AI 结对开发分阶段执行指南（Phased Milestones）

> **使用方式**：将本 `SPEC.md` 放入项目根目录后，按以下顺序逐阶段向 Cursor / Trae 下达指令，每个阶段运行验证无误后再进入下一阶段。

- **Phase 1：3D 箱庭骨架与三态拉近镜头**
  - 指令：*“阅读 `SPEC.md`，完成项目初始化，实现 `StudyCanvas`、`RainyCafeRoom`、`Avatar3D`、`SeatSlot` 和 `CameraRig`。重点确保：1) 默认全景可自由滚轮拉近到人物面部；2) 点击空位可落座；3) 双击任意角色或点击顶部按钮可平滑拉近至 `focus_character` 特写视角；4) 注入 4 名模拟在线搭子。”*
- **Phase 2：专注计时器、白噪音与结算小票**
  - 指令：*“按照 `SPEC.md` 实现 `TimerDock`（番茄钟/正计时/5秒演示模式）、`AudioMixerPopover`（Web Audio API 实时雨声/咖啡馆声混音）以及 `ReceiptModal`（结算发放咖啡豆 + Canvas 导出 PNG 热敏小票），并与 3D 角色专注动画、台灯点亮联动。”*
- **Phase 3：3D 换装间、商店经济与双场景切换**
  - 指令：*“按照 `SPEC.md` 实现 `WardrobeDrawer` 与 `shopItems.ts`。打开抽屉时相机自动平滑切换至 `wardrobe` 近景视角，支持实时试穿头发/头饰/眼镜/衣服/桌面摆件，并消耗咖啡豆购买解锁；同时完成第二个 3D 场景 `NightStudyRoom` 的无缝切换。”*
- **Phase 4：统计图表、阅读书架与 Supabase 实时联机**
  - 指令：*“按照 `SPEC.md` 实现 `StatsModal`（Recharts 统计 + 虚拟书架）、好友密码房（`FriendTether` 彩色连线）、轻互动气泡，并接入 Supabase Realtime Presence 实现真实多人跨设备同步。”*