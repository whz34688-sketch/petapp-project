import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

type RawBreed = {
  id: string;
  type: "cat" | "dog";
  nameZh: string;
  nameEn: string;
  aliases?: string[];
  popularityLevel: string;
  priceMin: number;
  priceMax: number;
  priceCurrency?: string;
  priceNote?: string;
  size: string;
  colors?: string[];
  filterColors?: string[];
  traits?: string[];
  exerciseLevel: string;
  affectionLevel: string;
  goodForBeginner: boolean;
  intro: string;
  careHair: string;
  careShedding: string;
  careGrooming: string;
  careExercise: string;
  careCharacter: string;
  careHealth: string;
  suitableFor?: string[];
  recommendReason: string;
  sourceNotes?: string;
  verifyLevel: string;
  manualReviewNeeded: boolean;
};

const prisma = new PrismaClient();
const DATA_FILE = path.join(__dirname, "pet-breeds-app-v1.json");
const IMAGE_BASE = process.env.PET_SEED_IMAGE_BASE?.trim().replace(/\/$/, "");

if (!IMAGE_BASE) {
  throw new Error("PET_SEED_IMAGE_BASE is required to seed breed image URLs.");
}

const DEMO_USERS = [
  {
    id: "demo-user-1",
    deviceId: "demo-device-1",
    nickname: "猫咪爱好者",
    bio: "家有两只布偶，喜欢分享猫咪日常和养护经验。",
  },
  {
    id: "demo-user-2",
    deviceId: "demo-device-2",
    nickname: "汪星人粉丝",
    bio: "每天研究遛狗路线，偏爱活泼亲人的狗狗。",
  },
  {
    id: "demo-user-3",
    deviceId: "demo-device-3",
    nickname: "宠物达人",
    bio: "关注品种知识、喂养技巧和新手避坑。",
  },
];

const DEFAULT_INVITE_CODES = ["welcome1", "welcome2", "welcome3"];
const envInviteCodes = (process.env.INVITE_CODES ?? "")
  .split(",")
  .map((code) => code.trim())
  .filter(Boolean);
const INVITE_CODES = Array.from(new Set([...DEFAULT_INVITE_CODES, ...envInviteCodes]));

function coverFor(breed: RawBreed) {
  const folder = breed.type === "cat" ? "cats" : "dogs";
  return `${IMAGE_BASE}/${folder}/${breed.id}/01.jpg`;
}

function galleryFor(breed: RawBreed) {
  const folder = breed.type === "cat" ? "cats" : "dogs";
  return [1, 2].map(
    (index) => `${IMAGE_BASE}/${folder}/${breed.id}/0${index}.jpg`,
  );
}

async function main() {
  const raw = fs.readFileSync(DATA_FILE, "utf8").replace(/^\uFEFF/, "");
  const breeds = JSON.parse(raw) as RawBreed[];

  for (const code of INVITE_CODES) {
    await prisma.inviteCode.upsert({
      where: { code },
      update: {
        maxUses: 10,
      },
      create: {
        code,
        maxUses: 10,
      },
    });
  }

  console.log(`Seeded invite codes: ${INVITE_CODES.length}.`);

  for (const breed of breeds) {
    await prisma.breed.upsert({
      where: { id: breed.id },
      update: {
        type: breed.type,
        nameZh: breed.nameZh,
        nameEn: breed.nameEn,
        aliases: breed.aliases ?? [],
        popularityLevel: breed.popularityLevel,
        priceMin: breed.priceMin,
        priceMax: breed.priceMax,
        priceCurrency: breed.priceCurrency ?? "CNY",
        priceNote: breed.priceNote ?? "",
        size: breed.size,
        colors: breed.colors ?? [],
        filterColors: breed.filterColors ?? [],
        traits: breed.traits ?? [],
        exerciseLevel: breed.exerciseLevel,
        affectionLevel: breed.affectionLevel,
        goodForBeginner: breed.goodForBeginner,
        intro: breed.intro,
        careHair: breed.careHair,
        careShedding: breed.careShedding,
        careGrooming: breed.careGrooming,
        careExercise: breed.careExercise,
        careCharacter: breed.careCharacter,
        careHealth: breed.careHealth,
        suitableFor: breed.suitableFor ?? [],
        recommendReason: breed.recommendReason,
        sourceNotes: breed.sourceNotes ?? "",
        verifyLevel: breed.verifyLevel,
        manualReviewNeeded: breed.manualReviewNeeded,
        coverUrl: coverFor(breed),
        galleryUrls: galleryFor(breed),
      },
      create: {
        id: breed.id,
        type: breed.type,
        nameZh: breed.nameZh,
        nameEn: breed.nameEn,
        aliases: breed.aliases ?? [],
        popularityLevel: breed.popularityLevel,
        priceMin: breed.priceMin,
        priceMax: breed.priceMax,
        priceCurrency: breed.priceCurrency ?? "CNY",
        priceNote: breed.priceNote ?? "",
        size: breed.size,
        colors: breed.colors ?? [],
        filterColors: breed.filterColors ?? [],
        traits: breed.traits ?? [],
        exerciseLevel: breed.exerciseLevel,
        affectionLevel: breed.affectionLevel,
        goodForBeginner: breed.goodForBeginner,
        intro: breed.intro,
        careHair: breed.careHair,
        careShedding: breed.careShedding,
        careGrooming: breed.careGrooming,
        careExercise: breed.careExercise,
        careCharacter: breed.careCharacter,
        careHealth: breed.careHealth,
        suitableFor: breed.suitableFor ?? [],
        recommendReason: breed.recommendReason,
        sourceNotes: breed.sourceNotes ?? "",
        verifyLevel: breed.verifyLevel,
        manualReviewNeeded: breed.manualReviewNeeded,
        coverUrl: coverFor(breed),
        galleryUrls: galleryFor(breed),
      },
    });
  }

  console.log(`Seeded ${breeds.length} breeds.`);

  const existingDemoUsers = await prisma.user.findMany({
    where: { id: { in: DEMO_USERS.map((user) => user.id) } },
    select: { id: true },
  });
  const existingDemoUserIds = new Set(existingDemoUsers.map((user) => user.id));

  for (const user of DEMO_USERS) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        deviceId: user.deviceId,
        nickname: user.nickname,
        bio: user.bio,
        authProvider: "guest",
      },
      create: {
        id: user.id,
        deviceId: user.deviceId,
        nickname: user.nickname,
        bio: user.bio,
        authProvider: "guest",
      },
    });
  }

  const demoBreeds = [
    ...breeds.filter((breed) => breed.type === "cat").slice(0, 4),
    ...breeds.filter((breed) => breed.type === "dog").slice(0, 4),
  ];

  const demoNow = new Date();
  const demoPosts = demoBreeds.map((breed, index) => {
    const author = DEMO_USERS[index % DEMO_USERS.length];
    const mediaUrls = galleryFor(breed);

    return {
      id: `demo-post-${index + 1}`,
      userId: author.id,
      breedId: breed.id,
      mediaType: "image",
      mediaUrls,
      coverUrl: mediaUrls[0],
      description: `我家的${breed.nameZh}超可爱！`,
      createdAt: demoNow,
      updatedAt: demoNow,
    };
  });

  const createdPosts = await prisma.post.createMany({
    data: demoPosts,
    skipDuplicates: true,
  });

  for (const post of demoPosts) {
    await prisma.post.update({
      where: { id: post.id },
      data: {
        userId: post.userId,
        breedId: post.breedId,
        mediaType: post.mediaType,
        mediaUrls: post.mediaUrls,
        coverUrl: post.coverUrl,
        description: post.description,
        updatedAt: demoNow,
      },
    });
  }

  const demoComments = demoPosts.flatMap((post, postIndex) =>
    DEMO_USERS.map((user, userIndex) => ({
      id: `demo-comment-${postIndex + 1}-${userIndex + 1}`,
      postId: post.id,
      userId: user.id,
      content: [
        "这个品种真的很有魅力！",
        "照片太治愈了，想了解更多日常。",
        "收藏了，后面选宠物时参考。",
      ][(postIndex + userIndex) % 3],
      createdAt: demoNow,
    })),
  );

  const createdComments = await prisma.comment.createMany({
    data: demoComments,
    skipDuplicates: true,
  });

  const demoLikes = DEMO_USERS.flatMap((user, userIndex) =>
    demoPosts
      .filter((_, postIndex) => (postIndex + userIndex) % 2 === 0)
      .slice(0, 4)
      .map((post) => ({
        userId: user.id,
        postId: post.id,
        createdAt: demoNow,
      })),
  );

  const createdLikes = await prisma.like.createMany({
    data: demoLikes,
    skipDuplicates: true,
  });

  const demoFavorites = DEMO_USERS.flatMap((user, userIndex) =>
    [0, 2, 5].map((offset) => {
      const post = demoPosts[(userIndex + offset) % demoPosts.length];
      return {
        userId: user.id,
        postId: post.id,
        createdAt: demoNow,
      };
    }),
  );

  const createdFavorites = await prisma.favorite.createMany({
    data: demoFavorites,
    skipDuplicates: true,
  });

  const demoFollows = DEMO_USERS.flatMap((follower) =>
    DEMO_USERS.filter((following) => following.id !== follower.id).map((following) => ({
      followerId: follower.id,
      followingId: following.id,
      createdAt: demoNow,
    })),
  );

  const createdFollows = await prisma.follow.createMany({
    data: demoFollows,
    skipDuplicates: true,
  });

  console.log(
    [
      `Seeded demo users: ${DEMO_USERS.length - existingDemoUserIds.size}`,
      `posts: ${createdPosts.count}`,
      `comments: ${createdComments.count}`,
      `likes: ${createdLikes.count}`,
      `favorites: ${createdFavorites.count}`,
      `follows: ${createdFollows.count}`,
    ].join(", "),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
