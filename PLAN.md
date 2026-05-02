# 云端部署准备与生产环境改造 — 执行计划

## Acceptance Criteria
1. 服务端可通过 `docker build && docker run` 启动，无需本地安装 Node/Prisma
2. `docker-compose.yml` 包含完整服务栈（server + postgres），一键启动
3. 所有硬编码 IP/URL/密钥已替换为环境变量驱动，`.env.example` 文档完整
4. CORS 限制为可配置的域名白名单，不再 `origin: "*"`
5. 前端配置集中到单一 config 模块，EAS production profile 可用
6. `.env` 文件从 git 追踪中移除，secrets 不再入库

## Shared Notes
- 两个 agent 均不可修改 `prisma/schema.prisma` 的模型定义
- COS bucket URL 应通过 `env.ts` 的 `publicFileBaseUrl` 驱动，不再硬编码
- `usesCleartextTraffic` 仅在 development 构建中启用
