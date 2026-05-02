# Auth Roadmap

## 当前 MVP 阶段

MVP 使用「邀请码 + 密码」注册。新用户提交手机号、邀请码和密码，后端校验数据库中的 `InviteCode` 后创建账号，成本最低，不产生短信费用。

## 公测阶段

公测阶段计划接入腾讯云短信验证码，配置 `SMS_PROVIDER=tencent` 后再扩展真实发送逻辑。上线前需要配置 `TENCENT_SECRET_ID`、`TENCENT_SECRET_KEY`、短信应用 ID、签名和模板 ID 等腾讯云参数。

## 后续阶段

手机号一键登录依赖运营商取号 SDK，需要单独接入客户端 SDK、服务端校验流程和合规授权页，不与当前短信验证码实现混在一起。

## 邀请码配置

测试邀请码可以通过 `INVITE_CODES` 环境变量配置，格式示例：

```env
INVITE_CODES=test123,test456
```

也可以通过 `server/prisma/seed.ts` 写入数据库。当前 seed 会写入 `welcome1`、`welcome2`、`welcome3`，并合并 `INVITE_CODES` 中的额外码。

## Mock 短信模式

`SMS_PROVIDER=mock` 时，验证码只写入 `sms_verifications` 表，并打印到后端日志，不调用真实短信服务。
