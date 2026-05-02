# APK 预览打包指南

## 1. 项目结构说明

`app/` 是 React Native/Expo 前端，`server/` 是 Express/Prisma 后端。

## 2. 启动 Docker Desktop

先打开 Docker Desktop，确认 Docker Engine 已启动。

## 3. 启动数据库

```powershell
cd server
copy .env.example .env
docker compose up -d
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## 4. 启动后端

```powershell
npm run dev
```

## 5. 查询电脑局域网 IP

在 Windows 终端运行 `ipconfig`，查看 Wi-Fi 适配器下的 IPv4 地址，例如 `192.168.x.x`。

## 6. 配置 app/.env

```powershell
cd ..\app
copy .env.example .env
```

把 `.env` 里的 `192.168.x.x` 改成电脑的局域网 IP。

## 7. 检查 App

```powershell
cd app
npm install
npm run typecheck
```

## 8. 安装 EAS CLI

```powershell
npm install -g eas-cli
eas login
```

## 9. 打测试 APK

```powershell
eas build -p android --profile preview
```

## 10. 下载 APK 并传到手机安装

EAS 构建完成后，在终端或 Expo 控制台打开下载链接，下载 APK，并通过微信、数据线或网盘传到安卓手机安装。

## 11. 未知来源安装提示

如果系统提示“未知来源应用”，按提示允许当前文件管理器或浏览器安装 APK。

## 12. 验收清单

- 游客登录
- 工具页猫狗切换
- 搜索品种
- 筛选
- 品种详情
- 视频流
- 发布图片并绑定品种
- 点赞/收藏/评论/关注
- 我的页面
- 信息/私信基础链路

## 13. 注意事项

手机和电脑必须连接同一个 Wi-Fi。Windows 防火墙需要允许 3000 端口入站。生产环境必须使用 HTTPS。
