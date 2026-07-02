# 心语 AI 心理助手

基于 Vue 3 的 AI 心理陪伴前端，包含 **用户端（H5）** 与 **管理端（PC 后台）**，可对接开源后端 [emotional_chat](https://github.com/congde/emotional_chat)。仓库内置 **开发联调后端**（`server/dev_server.py`），无需完整大模型环境即可体验核心流程。

> **免责声明**：本服务由 AI 提供情感支持与陪伴，**不能替代专业心理咨询或医疗诊断**。如遇危机请拨打 **12356** 或 **120**。

## 功能特性

### 用户端

- AI 对话：普通聊天 / Agent 智能模式、SSE 流式输出、Markdown 渲染
- 深度思考模式、会话历史、消息反馈（有帮助 / 需改进）
- 情绪报告（ECharts 趋势 / 分布，优先后端数据）
- 情绪日记、心理练习、危机求助弹窗
- 上下文透明展示（历史条数、会话摘要、RAG 引用）

### 管理端

- 数据概览 Dashboard（ECharts）
- 会话管理、危机预警、用户管理
- RAG 知识库状态与检索测试
- 系统监控（health、Agent 工具）

## 技术栈

- **框架**：Vue 3、TypeScript、Vite 5、Pinia、Vue Router
- **UI**：Vant 4（用户端）、Element Plus（管理端）
- **图表**：ECharts 5
- **网络**：Axios（REST）、fetch + SSE（流式聊天）
- **本地存储**：Dexie（IndexedDB）、sessionStorage
- **安全渲染**：markdown-it、DOMPurify
- **开发后端**：FastAPI、Uvicorn（Python）

## 架构概览

```text
┌─────────────────────────────────────────────────────────┐
│                    Vue 3 前端（本仓库）                   │
│   用户端 Vant H5          │        管理端 Element Plus    │
├───────────────────────────┴─────────────────────────────┤
│  Pinia（chat / user / wellness / admin）                  │
│  api（REST）  +  stream.ts（SSE 流式）                   │
├───────────────────────────┬─────────────────────────────┤
│  服务端（优先后端 API）      │  浏览器本地                  │
│  会话 / 消息 / 反馈 / Memory │  IndexedDB：用户、日记、危机  │
│  情绪报告 / RAG / Agent     │  sessionStorage：登录态      │
└───────────────────────────┴─────────────────────────────┘
                              │
                    /api-backend → :8000
                              │
              ┌───────────────┴───────────────┐
              │  dev_server.py（内置）         │
              │  或 emotional_chat（完整版）   │
              └───────────────────────────────┘
```

## 环境要求

- **Node.js** 18+
- **Python** 3.10+（仅运行内置开发后端时需要）
- 可选：[emotional_chat](https://github.com/congde/emotional_chat) 完整后端 + LLM API Key

## 快速开始

### 1. 克隆并安装依赖

```bash
git clone <your-repo-url>
cd ai-psychology
npm install
```

Windows 若 `npm` 无法运行，可尝试 `npm.cmd install` 或使用 Node 安装目录下的完整路径。

### 2. 配置环境变量

```bash
# Linux / macOS
cp .env.example .env.development

# Windows PowerShell
Copy-Item .env.example .env.development
```

默认 `VITE_API_BASE_URL=/api-backend`，开发环境由 Vite 代理到 `http://localhost:8000`。

### 3. 启动开发后端

**方式 A：内置 Dev API（推荐，开箱即用）**

```bash
# 安装 Python 依赖
pip install -r server/requirements.txt

# 跨平台
npm run dev:backend

# 或手动
python server/dev_server.py
```

Windows PowerShell 也可：

```powershell
.\scripts\start-backend.ps1 -Dev
```

Linux / macOS：

```bash
chmod +x scripts/start-backend.sh
./scripts/start-backend.sh dev
```

启动后访问 API 文档：http://localhost:8000/docs

**方式 B：emotional_chat 完整后端（可选）**

```bash
# 将 emotional_chat 克隆到与本项目同级目录，或设置环境变量
export EMOTIONAL_CHAT_ROOT=/path/to/emotional_chat   # Linux/macOS
# $env:EMOTIONAL_CHAT_ROOT = "D:\path\to\emotional_chat"   # Windows

cd emotional_chat
cp config.env.example config.env
# 编辑 config.env，填入 LLM_API_KEY
pip install -r requirements.txt
python run_backend.py
```

Windows：

```powershell
.\scripts\start-backend.ps1 -Full
```

### 4. 启动前端

```bash
npm run dev
```

浏览器访问：http://localhost:5173

### 5. 入口与账号

| 入口 | 路径 | 说明 |
|------|------|------|
| 用户端欢迎页 | `/#/user/welcome` | 注册 / 登录后开始对话 |
| 管理后台 | `/#/admin/login` | 演示账号：`admin` / `admin123` |

**说明**：

- 用户账号存储在浏览器 **IndexedDB**（Demo 级本地鉴权，非生产方案）
- 管理端账号为 **演示硬编码**，仅供本地体验

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_API_BASE_URL` | 前端 API 前缀 | `/api-backend` |
| `EMOTIONAL_CHAT_ROOT` | emotional_chat 仓库路径（脚本 / 后端读取配置用） | 项目同级 `emotional_chat` |

生产构建时将 `VITE_API_BASE_URL` 设为实际后端地址。

## 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动前端开发服务器 |
| `npm run dev:backend` | 启动内置 Python 开发后端 |
| `npm run build` | TypeScript 检查 + 生产构建 |
| `npm run preview` | 预览构建结果 |
| `npm run lint` | ESLint 检查 |
| `npm run test` | 运行单元测试 |
| `npm run typecheck` | 仅 TypeScript 类型检查 |

## 数据存储说明

| 数据 | 存储位置 |
|------|----------|
| 聊天会话 / 消息（优先） | 后端 API |
| 用户账号 / 密码 hash | IndexedDB |
| 情绪日记、危机记录 | IndexedDB |
| 当前登录用户 ID | sessionStorage |
| 旧版 localStorage 聊天数据 | 自动合并为 legacy 兜底 |

## 验证安装

按顺序确认：

- [ ] http://localhost:8000/health 返回正常
- [ ] 用户端可注册、登录
- [ ] 发送消息后出现流式 AI 回复
- [ ] 管理端 `admin` / `admin123` 可登录并打开 Dashboard

## 已知限制

- 用户鉴权为浏览器本地 Demo，不支持多设备同步与安全生产部署
- 危机记录仅存本地 IndexedDB，未同步服务端
- `draft` 会话在刷新后若后端未创建，可能丢失消息
- Agent 模式依赖后端能力，失败时会自动降级为普通聊天

## 常见问题

**Q：`npm run dev` 无反应？**  
Windows 上可能存在 `npm` 命令被占位程序覆盖，请使用 `npm.cmd run dev` 或 Node 安装目录下的 `npm.cmd`。

**Q：前端报网络错误？**  
确认开发后端已在 `8000` 端口运行，且 `.env.development` 中 `VITE_API_BASE_URL=/api-backend`。

**Q：如何配置真实大模型？**  
使用 emotional_chat 完整后端，在 `config.env` 中配置 `LLM_API_KEY`；Dev API 在未配置密钥时使用规则回复，仍可联调 UI。

## License

[MIT](./LICENSE)

## 致谢

- 后端协议兼容 [emotional_chat](https://github.com/congde/emotional_chat)
