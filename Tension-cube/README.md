# Resonance Dock

`Resonance Dock《共振泊点》` 是一个基于 `p5.js` 的桌面端网页独立小游戏原型。

玩家通过鼠标控制一个“存在场”，靠近自主游走的信号体建立共振，再将双方的中点稳定拖入目标泊点完成对接，在 90 秒的高压短局中追求更高分数与更长连击。

详细玩法说明见 [GAME_INTRO.md](./GAME_INTRO.md)。

## 特性
- 90 秒短局 arcade 结构
- 鼠标移动 + `Space` 聚焦的低门槛操作
- 3D 张力立方体的变形反馈
- 共振、对接、失误、过载等多层视觉与音频提示
- 本地最高分记录
- 适合静态站点部署

## 技术栈
- `p5.js`
- `p5.sound`
- 原生 JavaScript
- 静态 HTML + 多脚本文件组织

运行时的 `p5` 与 `p5.sound` 目前通过 CDN 引入。

## 本地开发
项目不依赖额外 npm 包，构建脚本只使用 Node 内置模块。

### 直接预览源文件
这是一个静态项目，理论上可以直接打开 `index.html`。
但更推荐使用本地静态服务器进行预览。

### 本地构建
```bash
npm run build
```

构建输出目录：
```bash
dist/
```

### 本地预览构建产物
```bash
npm run serve
```

默认会在本地 `8080` 端口启动一个静态服务，服务目录为 `dist/`。

## Netlify 部署
项目已包含 Netlify 所需的最小配置文件：

- `netlify.toml`
- `package.json`
- `scripts/build.mjs`

### 方式一：连接 Git 仓库
如果你把项目放进 Git 仓库并导入 Netlify：

- Build command: `npm run build`
- Publish directory: `dist`

仓库根目录中的 `netlify.toml` 已经写好了这两个配置，通常无需手动再填。

### 方式二：手动拖拽上传
如果你使用 Netlify 的手动上传：

1. 先执行：
```bash
npm run package:netlify
```
2. 然后上传这个目录：
```bash
/private/tmp/resonance-dock-netlify
```

这样做的原因是当前工作目录位于外置磁盘环境，系统可能生成 `._*` 元数据文件。
手动上传时，推荐使用 `/private/tmp/resonance-dock-netlify` 这个干净输出目录，避免把无关文件一起上传。

## 项目结构
```text
.
├── index.html
├── src
│   ├── config.js
│   ├── state.js
│   ├── game.js
│   ├── meeting.js
│   ├── sim.js
│   ├── physics.js
│   ├── render.js
│   ├── audio.js
│   ├── anchors.js
│   └── sketch.js
├── scripts
│   └── build.mjs
├── GAME_INTRO.md
├── README.md
└── netlify.toml
```

## 核心模块
- `src/game.js`：游戏状态机、计分、连击、HUD、标题页、结算页
- `src/meeting.js`：共振值计算与持续判定
- `src/sim.js`：游体运动与难度提升逻辑
- `src/physics.js`：张力立方体的粒子与连线形变
- `src/render.js`：3D 场景、泊点、信号体、空间提示渲染
- `src/audio.js`：环境音、对接、失误、倒计时和结束音效
- `src/sketch.js`：p5 生命周期与输入调度

## 当前玩法规则
- 单局时长 90 秒
- 靠近游体建立共振
- 把中点拖入当前发光泊点并维持稳定完成对接
- 成功对接后得分、加时、减压并切换下一目标
- 共振断开、错过时限、时间耗尽或张力过载都会让局面恶化或结束

## 已完成的发布准备
- 已加入 Netlify 构建配置
- 已加入静态构建脚本
- 已验证 `npm run build` 可成功产出 `dist/`
- 已提供适合手动上传的干净打包命令 `npm run package:netlify`

## 后续可扩展方向
- 引入本地化的 `p5` 资源，减少对外部 CDN 的依赖
- 增加新手教程浮层
- 加入更细的对接评级
- 增加每日挑战、种子局和排行榜
- 提供更完整的移动端适配
