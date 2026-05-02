import { Router } from "express";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { prisma } from "../db";
import { env } from "../env";
import { authRequired } from "../middleware/auth";
import { asyncHandler, HttpError, requireAuthUser } from "../utils/http";
import { signJwt } from "../utils/jwt";
import { hashPassword, verifyPassword } from "../utils/password";

const router = Router();
const phonePattern = /^1[3-9]\d{9}$/;
const smsTtlMs = 5 * 60 * 1000;
const smsRateLimitMs = 60 * 1000;

const guestLoginSchema = z.object({
  device_id: z.string().min(1),
});

const phoneSchema = z.object({
  phone: z.string().regex(phonePattern),
});

const smsVerifySchema = phoneSchema.extend({
  code: z.string().regex(/^\d{6}$/),
});

const passwordSchema = z.string().min(6).max(64);

const passwordLoginSchema = phoneSchema.extend({
  password: passwordSchema,
});

const inviteRegisterSchema = passwordLoginSchema.extend({
  inviteCode: z.string().trim().min(1).max(64),
});

const passwordResetSchema = smsVerifySchema.extend({
  password: passwordSchema,
});

const authUserSelect = {
  id: true,
  deviceId: true,
  phone: true,
  nickname: true,
  avatarUrl: true,
  bio: true,
  authProvider: true,
} as const;

function generateSmsCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

async function consumeSmsCode(phone: string, code: string) {
  const verification = await prisma.smsVerification.findFirst({
    where: {
      phone,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!verification) {
    throw new HttpError(400, "验证码无效或已过期", "INVALID_SMS_CODE");
  }

  await prisma.smsVerification.update({
    where: { id: verification.id },
    data: { used: true },
  });
}

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const parsed = inviteRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号、邀请码或密码格式不正确", "VALIDATION_ERROR");
    }

    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const inviteCode = await tx.inviteCode.findUnique({
        where: { code: parsed.data.inviteCode },
      });

      if (
        !inviteCode ||
        inviteCode.usedCount >= inviteCode.maxUses ||
        (inviteCode.expiresAt && inviteCode.expiresAt <= now)
      ) {
        throw new HttpError(400, "邀请码无效或已过期", "INVALID_INVITE_CODE");
      }

      const existingUser = await tx.user.findUnique({
        where: { phone: parsed.data.phone },
        select: { id: true },
      });
      if (existingUser) {
        throw new HttpError(409, "该手机号已注册", "PHONE_ALREADY_REGISTERED");
      }

      const consumed = await tx.inviteCode.updateMany({
        where: {
          id: inviteCode.id,
          usedCount: { lt: inviteCode.maxUses },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        data: { usedCount: { increment: 1 } },
      });
      if (consumed.count !== 1) {
        throw new HttpError(400, "邀请码无效或已过期", "INVALID_INVITE_CODE");
      }

      const user = await tx.user.create({
        data: {
          phone: parsed.data.phone,
          passwordHash: await hashPassword(parsed.data.password),
          nickname: `宠物用户${parsed.data.phone.slice(-4)}`,
          authProvider: "invite",
        },
        select: authUserSelect,
      });

      return {
        token: signJwt(user.id),
        user,
      };
    });

    res.status(201).json(result);
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const parsed = passwordLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号或密码格式不正确", "VALIDATION_ERROR");
    }

    const user = await prisma.user.findUnique({
      where: { phone: parsed.data.phone },
      select: { ...authUserSelect, passwordHash: true },
    });

    if (!user?.passwordHash) {
      throw new HttpError(401, "手机号或密码错误", "INVALID_CREDENTIALS");
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, "手机号或密码错误", "INVALID_CREDENTIALS");
    }

    const { passwordHash: _passwordHash, ...safeUser } = user;
    res.json({
      token: signJwt(user.id),
      user: safeUser,
    });
  }),
);

router.post(
  "/guest",
  asyncHandler(async (req, res) => {
    const parsed = guestLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "device_id is required", "VALIDATION_ERROR");
    }

    const user = await prisma.user.upsert({
      where: { deviceId: parsed.data.device_id },
      update: {},
      create: {
        deviceId: parsed.data.device_id,
        nickname: `游客${parsed.data.device_id.slice(-6)}`,
        authProvider: "guest",
      },
      select: authUserSelect,
    });

    res.json({
      token: signJwt(user.id),
      user,
    });
  }),
);

router.post(
  "/sms/send",
  asyncHandler(async (req, res) => {
    const parsed = phoneSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号格式不正确", "VALIDATION_ERROR");
    }

    const recentCode = await prisma.smsVerification.findFirst({
      where: {
        phone: parsed.data.phone,
        createdAt: { gt: new Date(Date.now() - smsRateLimitMs) },
      },
      orderBy: { createdAt: "desc" },
    });

    if (recentCode) {
      throw new HttpError(429, "验证码发送过于频繁，请稍后再试", "SMS_RATE_LIMITED");
    }

    if (env.smsProvider !== "mock") {
      throw new HttpError(501, "短信服务暂未接入", "SMS_PROVIDER_NOT_IMPLEMENTED");
    }

    const code = generateSmsCode();
    await prisma.smsVerification.create({
      data: {
        phone: parsed.data.phone,
        code,
        expiresAt: new Date(Date.now() + smsTtlMs),
      },
    });

    console.log(`[sms] ${parsed.data.phone}: ${code}`);
    res.json({ success: true });
  }),
);

router.post(
  "/sms/verify",
  asyncHandler(async (req, res) => {
    const parsed = smsVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号或验证码格式不正确", "VALIDATION_ERROR");
    }

    await consumeSmsCode(parsed.data.phone, parsed.data.code);

    let user = await prisma.user.findUnique({
      where: { phone: parsed.data.phone },
      select: authUserSelect,
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          phone: parsed.data.phone,
          nickname: `宠物用户${parsed.data.phone.slice(-4)}`,
          authProvider: "phone",
        },
        select: authUserSelect,
      });
    }

    res.json({
      token: signJwt(user.id),
      user,
    });
  }),
);

router.post(
  "/bind-phone",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = smsVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号或验证码格式不正确", "VALIDATION_ERROR");
    }

    await consumeSmsCode(parsed.data.phone, parsed.data.code);

    const owner = await prisma.user.findUnique({
      where: { phone: parsed.data.phone },
      select: { id: true },
    });
    if (owner && owner.id !== currentUser.id) {
      throw new HttpError(409, "该手机号已被绑定", "PHONE_ALREADY_BOUND");
    }

    const user = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        phone: parsed.data.phone,
        authProvider: "phone",
      },
      select: authUserSelect,
    });

    res.json({ user });
  }),
);

router.post(
  "/set-password",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = passwordResetSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号、验证码或密码格式不正确", "VALIDATION_ERROR");
    }

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
      select: {
        id: true,
        phone: true,
        authProvider: true,
      },
    });
    if (!user) {
      throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    }

    await consumeSmsCode(parsed.data.phone, parsed.data.code);

    if (user.phone !== parsed.data.phone) {
      throw new HttpError(403, "不能为其他手机号设置密码", "FORBIDDEN");
    }

    if (user.authProvider !== "phone") {
      throw new HttpError(403, "当前账号未绑定手机号", "FORBIDDEN");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(parsed.data.password) },
      select: { id: true },
    });

    res.json({ success: true });
  }),
);

router.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const parsed = passwordResetSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "手机号、验证码或密码格式不正确", "VALIDATION_ERROR");
    }

    await consumeSmsCode(parsed.data.phone, parsed.data.code);

    const existingUser = await prisma.user.findUnique({
      where: { phone: parsed.data.phone },
      select: { id: true },
    });
    if (!existingUser) {
      throw new HttpError(404, "用户不存在", "USER_NOT_FOUND");
    }

    const user = await prisma.user.update({
      where: { id: existingUser.id },
      data: { passwordHash: await hashPassword(parsed.data.password) },
      select: authUserSelect,
    });

    res.json({
      token: signJwt(user.id),
      user,
    });
  }),
);

router.post(
  "/logout",
  authRequired,
  asyncHandler(async (_req, res) => {
    res.json({ success: true });
  }),
);

router.post(
  "/refresh",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    res.json({ token: signJwt(currentUser.id) });
  }),
);

export default router;
