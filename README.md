# PetApp Project

宠物社区 App MVP，包含 Expo React Native 前端和 Express + Prisma + PostgreSQL 后端。

## 目录

- `app/`：移动端 App，基于 Expo / React Native。
- `server/`：后端 API、WebSocket、Prisma 数据模型和测试。
- `.github/workflows/`：前端和后端 CI。

## 本地开发

### 后端

```bash
cd server
npm install
cp .env.example .env
docker compose up -d
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

健康检查：

```bash
curl http://localhost:3000/health
```

### 前端

```bash
cd app
npm install
cp .env.example .env
npm run start
```

真机预览时，`.env` 中的 API 地址需要改成电脑当前局域网 IP，例如：

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.56:3000/api/v1
EXPO_PUBLIC_SOCKET_URL=http://192.168.1.56:3000
EXPO_PUBLIC_SHARE_BASE_URL=http://192.168.1.56:3000
```

## 检查命令

```bash
cd app && npm run typecheck
cd server && npm run typecheck
cd server && npm test
```

## 注意

- `.env`、APK、上传文件、依赖目录和 CCB 运行日志不会提交到仓库。
- Gemini 当前不作为稳定依赖。
- 本地真机验收时，手机和电脑需要连接同一个 Wi-Fi。
