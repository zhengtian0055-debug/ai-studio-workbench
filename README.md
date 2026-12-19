# AI Studio · 本地 AI 视频制作工作台

一个跑在自己电脑上的短视频制作工作台。把照片和视频拖进去，让 AI 看懂素材、排出分镜，再用 Remotion 做动画、用 FFmpeg 合成，一路做到成片、字幕、音轨和交付包。界面是剪辑软件式的布局：上方是素材库、播放器和属性面板，下方是可拖动的时间线，全部在浏览器里操作。

> 在线介绍页与 7 步教程视频：<https://ai-studio-workbench.pages.dev>（静态展示页，不能在线运行工作台；使用请按下方「安装与启动」在本机运行）

整个工作台只监听本机 `127.0.0.1`，没有账号系统，素材和成片都留在自己的硬盘上。只有你点"分析"或"生成"的时候，才会把素材的缩略图、视频抽帧和提示词发给你配置的视觉模型接口。

## 功能一览

按界面左侧的八个阶段：

1. **素材导入**：拖拽或点选导入图片和视频（JPG、PNG、WebP、GIF、BMP、TIFF、HEIC/HEIF，MP4、MOV、M4V、WebM、MKV、AVI、MTS 等）。导入时自动生成缩略图和预览图、读取分辨率、帧率和时长，重复文件按内容哈希跳过。实况照片的 HEIC 静态图和 MOV 视频会自动配对。可以收藏、标为待选或排除。原始文件只复制进项目目录，不会被修改。
2. **AI 素材分析**：把勾选的素材交给视觉模型，返回场景、主体、画面质量、精彩片段、评分和推荐用途。图片发整图或预览图，视频抽 1 到 4 帧。模型没给出的字段会明确标注，不会编造。
3. **智能分镜**：用已分析且勾选"用于分镜"的素材，让模型排出一版分镜，也可以完全手动从零排。这一步是一个剪辑软件式的界面：左上是素材库，中间是播放器，右上是选中镜头的属性（起止时间、画面描述、动画、转场、字幕），下方是时间线。时间线上可以拖动镜头排序、拖动镜头两端裁剪入点和出点、在播放头处分割、删除、撤销重做，也可以把素材库里的素材直接拖到时间线上。视频镜头的片段上显示胶片缩略图，整条时间线可以连续播放预览。不喜欢的素材可以随时换掉。
4. **动画制作**：内置 34 个 Remotion 动画组件（透明底动效、文字动效、转场、图形动效、数据图表、字幕、氛围背景等），在页面里用 `@remotion/player` 实时预览，可以拖时间轴逐帧看、变速、换底色，给关键帧打标记（存进项目）。选中的组件可以在"视频合成"里叠加到画面上。右侧可以写一段描述让模型生成新的动画组件（1 到 15 秒，竖屏、横屏或方形），生成的代码要先通过安全校验才会入库。
5. **视频合成**：FFmpeg 流水线，分六步执行并实时显示进度：准备时间线、裁剪拼接与统一比例帧率、字幕生成与烧录（SRT/ASS）、Remotion 动画渲染与叠加（透明底动画从片头开始叠加，可调不透明度）、音频混音与独立音轨、合成最终视频。
6. **音频控制**：素材原声按镜头自动进入时间线，可以静音、调音量、改起止时间、设淡入淡出；可以另加背景音乐和音效。先试听混音预览，再导出与时间线对齐的独立音轨。
7. **最终交付**：一键打包到项目的 `deliver/` 目录：成片、字幕文件、独立音轨、音轨清单、工程文件和交付清单。
8. **宣传片工坊**：给成片写宣传片脚本、口播稿和发布文案（标题、描述、标签、置顶评论）。这个阶段的渲染脚本不在本仓库里，详见下文"仓库里不包含什么"。

另外有一个可选的"抖音数据"面板：如果你本机装有 `douyin_creator` MCP（Codex 版），工作台会只读它的本地数据库，显示账号概览；没有装就不会显示任何内容。

## 工作流程

1. 新建项目，选好画幅（9:16、16:9 或 1:1）和帧率（24 到 60）。
2. 导入素材，等工作台把缩略图和元信息处理完。
3. 进入"AI 素材分析"，点"分析全部未分析"，或者单张分析。看完结果后，把要用的素材勾选为"用于分镜"。
4. 进入"智能分镜"，点"AI 生成分镜"，然后在时间线上按自己的判断调整：拖动排序、拖两端裁剪、换素材、改字幕，再按空格连续播放看效果。也可以不点 AI，直接把素材拖到时间线上自己排。
5. 进入"动画制作"，给需要的镜头挑一个动画，或者用 AI 生成一个新组件。
6. 进入"视频合成"，点"开始制作渲染"，等六步跑完。
7. 进入"音频控制"，试听混音，按需加音乐、音效，导出独立音轨。
8. 进入"最终交付"，重新打包，核对分辨率、时长、字幕和音轨，下载或打开文件夹。

## 环境要求

- **Node.js 22.13 以上**（作者在 Node 24 上运行）。服务用到了内置的 `node:sqlite` 模块，22.13 之前的版本需要加 `--experimental-sqlite` 参数才能启动。
- **FFmpeg**（含 `ffprobe`），需要在 PATH 里。导入视频、字幕烧录、混音、合成都靠它。
- **Python 3**，安装 `pillow` 和 `pillow-heif`。生成缩略图、预览图和读取 HEIC 都靠它。工作台会依次找：环境变量 `IMAGE_PYTHON` 指定的解释器、仓库同级的 `.venv/Scripts/python.exe`、PATH 里的 `python`。
- **Remotion**（动画项目）：Node 自带的 npm 即可。第一次渲染时 Remotion 会下载一个浏览器内核，需要联网。

## 安装与启动

```bash
# 1. 安装动画项目的依赖（Remotion 4、React 18、TypeScript）
cd motion
npm install
cd ..

# 2. 准备密钥配置
cp .env.example .env
#   编辑 .env，填上 VISION_API_KEY；接口地址和模型名一般不用改

# 3. 安装图像处理依赖
pip install pillow pillow-heif

# 4. 启动
node server.mjs
```

然后打开 <http://127.0.0.1:5177>。想换端口，在 `.env` 里设置 `PORT`。

启动后先看顶部的状态条，确认 FFmpeg 就绪；进入"AI 素材分析"时，页面会提示视觉模型是否已配置。动画预览包会在第一次进入"动画制作"时自动构建，需要先完成 `npm install`。

## .env 配置

| 变量 | 必需 | 说明 |
| --- | --- | --- |
| `VISION_API_BASE` | 是 | OpenAI 兼容接口的地址，不带 `/chat/completions`。默认值是阿里云百炼的兼容地址。 |
| `VISION_API_KEY` | 是 | 接口密钥。 |
| `VISION_MODEL` | 是 | 模型名。作者用的是 `qwen3-vl-plus`，其他能看图、能输出 JSON 的视觉模型理论上也可以，没有逐一测试。 |
| `MAX_UPLOAD_MB` | 否 | 单个文件上传上限，默认 2048。 |
| `IMAGE_PYTHON` | 否 | 图像处理用的 Python 解释器路径。 |
| `JIANYING_MCP_CONFIG` | 否 | 本机剪映连接（jianying-mcp）的 `local.config.json` 路径，只用来在状态面板里显示是否已连接。 |
| `PORT` | 否 | 服务端口，默认 5177。 |

密钥只由本机服务读取，用于服务端向模型接口发请求。浏览器拿不到密钥：`/api/meta` 只返回"是否已配置"和模型名。

## 数据存放与隐私

- 每个项目一个文件夹：`projects/<项目 id>/`，里面是原始素材、缩略图、分析结果、分镜、字幕、渲染中间文件、音轨、成片和 `project.json`。删掉这个文件夹就是删掉这个项目。
- 运行日志直接打印在终端，不写文件。
- 工作台只监听 `127.0.0.1`，局域网里的其他机器访问不到。
- 对外网络请求只有两类：你点"分析""生成分镜""生成动画"时，素材的缩略图、视频抽帧（Base64 编码）和提示词会发到你配置的模型接口；Remotion 第一次渲染时下载浏览器内核。其他事情都在本机完成。
- 生成的动画组件代码会先经过一道校验（只允许从 `react` 和 `remotion` 导入，禁止网络请求、文件访问、`eval` 等），但它仍然是模型写的代码，只在 Remotion 渲染进程里运行，建议过一眼再用。

## 目录结构

```
server.mjs        本地服务，Node 内置模块，无第三方依赖
public/           前端页面，原生 HTML / CSS / JS
tools/            辅助脚本：动画预览包构建、生成代码校验、图片处理
motion/           Remotion 工程：动画组件源码和配置
landing/          静态介绍页（教程截图）
projects/         运行后自动生成，存放每个项目的数据
.env              自己从 .env.example 复制出来
```

## 已知限制

- 只在 Windows 上开发和测试过。"打开文件夹"等操作做了跨平台处理，但没有在 macOS / Linux 上验证。
- 是单人单机工具，没有登录、权限和多用户。
- 只接了一种模型接口（OpenAI 兼容的 chat completions），没有做模型切换。
- 动画组件是 1080×1920、1920×1080、1080×1080 三种尺寸，30 fps。
- "宣传片工坊"只能编辑脚本和文案，不能渲染（见下）。
- 内置的几个示例短片组件引用了作者自己的图片、音频和视频，这些媒体文件不在仓库里，预览时对应画面会是空的。你可以把自己的文件放到 `motion/public/` 下，或者直接删掉这些示例组件。

## 仓库里不包含什么

- `landing/media/` 里的宣传片视频（文件太大），介绍页里的播放器会显示不了视频，截图还在。
- `tools/promo/`：宣传片渲染脚本，和某一条具体的宣传片绑死，没有通用性，所以没有放进来。受此影响，"宣传片工坊"里点"重新渲染成片"会提示脚本不存在。
- 作者自己的项目素材、成片、AI 生成的动画组件清单（`motion-generated.json`）、运行日志和所有密钥。
- `node_modules/` 和渲染输出，请按上面的步骤自己安装。

## 许可证

许可证还没有定。在确定之前，这个仓库的代码默认保留所有权利，请不要直接转载或商用。

## English summary

AI Studio is a local-first video workbench for short-video creators. It runs as a zero-dependency Node.js server on `127.0.0.1:5177` with a vanilla web front end, and uses FFmpeg for all media processing and Remotion (React) for motion graphics.

Workflow, in eight stages: import photos and videos, let a vision model analyse every asset (scene, subject, quality, highlights), generate and edit a storyboard, pick or AI-generate Remotion animation components (generated code passes a safety check before it is stored), render the film with FFmpeg (trim, concat, subtitle burn-in, animation overlay, audio mix), control audio tracks and export stems, package everything into a delivery folder, and draft promo copy.

Requirements: Node.js 22.13+ (the server uses the built-in `node:sqlite` module), FFmpeg and ffprobe on the PATH, Python 3 with `pillow` and `pillow-heif`, and `npm install` inside `motion/` for the Remotion project. Copy `.env.example` to `.env` and fill in `VISION_API_BASE`, `VISION_API_KEY` and `VISION_MODEL` (any OpenAI-compatible chat-completions endpoint that accepts images; the author uses Alibaba Cloud Bailian with `qwen3-vl-plus`). The key is read only by the local server and never sent to the browser. All project data stays in `projects/` on your machine; the only outbound requests are the model API calls you trigger and Remotion's one-time browser download.

Not included in this repository: the promo video under `landing/media/`, the `tools/promo/` render scripts, the author's own footage, renders, logs and keys, and `node_modules/`. The license has not been chosen yet; all rights reserved until it is.
