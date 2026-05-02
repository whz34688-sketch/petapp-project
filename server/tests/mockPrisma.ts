import breedsJson from "../prisma/pet-breeds-app-v1.json";

type Row = Record<string, any>;

const IMAGE_BASE =
  "https://pet-selector-images-1408376180.cos.ap-guangzhou.myqcloud.com/breeds";

function now() {
  return new Date();
}

function createId(prefix: string, counters: Record<string, number>) {
  counters[prefix] = (counters[prefix] ?? 0) + 1;
  return `${prefix}_${counters[prefix]}`;
}

function applySelect(row: Row | null, select?: Row) {
  if (!row || !select) return row;
  return Object.fromEntries(
    Object.entries(select)
      .filter(([, enabled]) => enabled)
      .map(([key]) => [key, row[key]]),
  );
}

function applyOrder(rows: Row[], orderBy?: Row | Row[]) {
  const rules = Array.isArray(orderBy) ? orderBy : orderBy ? [orderBy] : [];
  const copy = [...rows];

  for (const rule of [...rules].reverse()) {
    const [field, direction] = Object.entries(rule)[0] ?? [];
    if (!field) continue;
    copy.sort((a, b) => {
      const aValue = a[field] instanceof Date ? a[field].getTime() : a[field] ?? "";
      const bValue = b[field] instanceof Date ? b[field].getTime() : b[field] ?? "";
      if (aValue === bValue) return 0;
      return direction === "desc" ? (aValue < bValue ? 1 : -1) : aValue > bValue ? 1 : -1;
    });
  }

  return copy;
}

function page(rows: Row[], args: Row = {}) {
  const start = args.skip ?? 0;
  const end = args.take === undefined ? undefined : start + args.take;
  return rows.slice(start, end);
}

function matchWhere(row: Row, where: Row = {}): boolean {
  return Object.entries(where).every(([key, value]) => {
    if (key === "OR" && Array.isArray(value)) {
      return value.some((option) => matchWhere(row, option));
    }

    if (key === "post") {
      return true;
    }

    if (value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) {
      if ("notIn" in value) return !value.notIn.includes(row[key]);
      if ("gt" in value) return row[key] > value.gt;
      if ("lt" in value) return row[key] < value.lt;
    }

    return row[key] === value;
  });
}

function createBreed(raw: any) {
  const folder = raw.type === "cat" ? "cats" : "dogs";
  return {
    ...raw,
    filterColors: raw.filterColors ?? [],
    aliases: raw.aliases ?? [],
    colors: raw.colors ?? [],
    traits: raw.traits ?? [],
    suitableFor: raw.suitableFor ?? [],
    priceCurrency: raw.priceCurrency ?? "CNY",
    priceNote: raw.priceNote ?? "",
    sourceNotes: raw.sourceNotes ?? "",
    coverUrl: `${IMAGE_BASE}/${folder}/${raw.id}/01.jpg`,
    galleryUrls: [1, 2].map((index) => `${IMAGE_BASE}/${folder}/${raw.id}/0${index}.jpg`),
    createdAt: now(),
    updatedAt: now(),
  };
}

class InMemoryPrisma {
  private counters: Record<string, number> = {};
  users: Row[] = [];
  breeds: Row[] = [];
  posts: Row[] = [];
  likes: Row[] = [];
  favorites: Row[] = [];
  follows: Row[] = [];
  comments: Row[] = [];
  smsVerifications: Row[] = [];
  inviteCodes: Row[] = [];
  conversations: Row[] = [];
  messages: Row[] = [];

  reset() {
    this.counters = {};
    this.users = [];
    this.posts = [];
    this.likes = [];
    this.favorites = [];
    this.follows = [];
    this.comments = [];
    this.smsVerifications = [];
    this.inviteCodes = [];
    this.conversations = [];
    this.messages = [];
    this.breeds = (breedsJson as any[]).map(createBreed);
  }

  private userView(user: Row | null, select?: Row) {
    return applySelect(user, select);
  }

  private enrichPost(post: Row, include?: Row) {
    if (!include) return { ...post };
    return {
      ...post,
      ...(include.author
        ? { author: this.userView(this.users.find((user) => user.id === post.userId) ?? null, include.author.select) }
        : {}),
      ...(include.breed
        ? { breed: applySelect(this.breeds.find((breed) => breed.id === post.breedId) ?? null, include.breed.select) }
        : {}),
      ...(include._count
        ? {
            _count: {
              likes: this.likes.filter((like) => like.postId === post.id).length,
              comments: this.comments.filter((comment) => comment.postId === post.id).length,
              favorites: this.favorites.filter((favorite) => favorite.postId === post.id).length,
            },
          }
        : {}),
    };
  }

  user = {
    upsert: async (args: Row) => {
      let user = this.users.find(
        (row) =>
          (args.where.deviceId !== undefined && row.deviceId === args.where.deviceId) ||
          (args.where.phone !== undefined && row.phone === args.where.phone),
      );
      if (!user) {
        user = {
          id: createId("user", this.counters),
          deviceId: args.create.deviceId,
          phone: args.create.phone ?? null,
          passwordHash: args.create.passwordHash ?? null,
          nickname: args.create.nickname ?? "",
          avatarUrl: args.create.avatarUrl ?? null,
          bio: args.create.bio ?? "",
          authProvider: args.create.authProvider ?? "guest",
          createdAt: now(),
          updatedAt: now(),
        };
        this.users.push(user);
      }
      return this.userView(user, args.select);
    },
    create: async (args: Row) => {
      const user = {
        id: createId("user", this.counters),
        deviceId: args.data.deviceId ?? null,
        phone: args.data.phone ?? null,
        passwordHash: args.data.passwordHash ?? null,
        nickname: args.data.nickname ?? "",
        avatarUrl: args.data.avatarUrl ?? null,
        bio: args.data.bio ?? "",
        authProvider: args.data.authProvider ?? "guest",
        createdAt: now(),
        updatedAt: now(),
      };
      this.users.push(user);
      return this.userView(user, args.select);
    },
    findUnique: async (args: Row) => {
      const user =
        this.users.find(
          (row) =>
            row.id === args.where.id ||
            row.deviceId === args.where.deviceId ||
            row.phone === args.where.phone,
        ) ?? null;
      return this.userView(user, args.select);
    },
    update: async (args: Row) => {
      const user = this.users.find((row) => row.id === args.where.id);
      if (!user) throw new Error("User not found");
      Object.assign(user, args.data, { updatedAt: now() });
      return this.userView(user, args.select);
    },
  };

  smsVerification = {
    create: async (args: Row) => {
      const verification = {
        id: createId("sms", this.counters),
        ...args.data,
        used: args.data.used ?? false,
        createdAt: now(),
        updatedAt: now(),
      };
      this.smsVerifications.push(verification);
      return { ...verification };
    },
    findFirst: async (args: Row = {}) => {
      const rows = applyOrder(
        this.smsVerifications.filter((verification) => matchWhere(verification, args.where)),
        args.orderBy,
      );
      return rows[0] ? { ...rows[0] } : null;
    },
    update: async (args: Row) => {
      const verification = this.smsVerifications.find((row) => row.id === args.where.id);
      if (!verification) throw new Error("SMS verification not found");
      Object.assign(verification, args.data, { updatedAt: now() });
      return { ...verification };
    },
  };

  inviteCode = {
    upsert: async (args: Row) => {
      let inviteCode = this.inviteCodes.find((row) => row.code === args.where.code);
      if (inviteCode) {
        Object.assign(inviteCode, args.update);
      } else {
        inviteCode = {
          id: createId("invite", this.counters),
          code: args.create.code,
          maxUses: args.create.maxUses ?? 1,
          usedCount: args.create.usedCount ?? 0,
          expiresAt: args.create.expiresAt ?? null,
          createdAt: now(),
        };
        this.inviteCodes.push(inviteCode);
      }
      return { ...inviteCode };
    },
    findUnique: async (args: Row) => {
      const inviteCode =
        this.inviteCodes.find(
          (row) => row.id === args.where.id || row.code === args.where.code,
        ) ?? null;
      return inviteCode ? { ...inviteCode } : null;
    },
    updateMany: async (args: Row) => {
      let count = 0;
      for (const inviteCode of this.inviteCodes) {
        if (!matchWhere(inviteCode, args.where)) continue;
        const nextUsedCount = args.data.usedCount?.increment
          ? inviteCode.usedCount + args.data.usedCount.increment
          : args.data.usedCount ?? inviteCode.usedCount;
        Object.assign(inviteCode, args.data, { usedCount: nextUsedCount });
        count += 1;
      }
      return { count };
    },
  };

  breed = {
    findMany: async (args: Row = {}) => {
      return this.breeds.filter((breed) => matchWhere(breed, args.where));
    },
    findUnique: async (args: Row) => {
      return this.breeds.find((breed) => breed.id === args.where.id) ?? null;
    },
    upsert: async (args: Row) => {
      let breed = this.breeds.find((row) => row.id === args.where.id);
      if (breed) {
        Object.assign(breed, args.update, { updatedAt: now() });
      } else {
        const created = { ...args.create, createdAt: now(), updatedAt: now() };
        this.breeds.push(created);
        breed = created;
      }
      return breed;
    },
  };

  post = {
    create: async (args: Row) => {
      const post = {
        id: createId("post", this.counters),
        ...args.data,
        createdAt: now(),
        updatedAt: now(),
      };
      this.posts.push(post);
      return this.enrichPost(post, args.include);
    },
    findUnique: async (args: Row) => {
      const post = this.posts.find((row) => row.id === args.where.id) ?? null;
      return post ? this.enrichPost(post, args.include) : null;
    },
    findMany: async (args: Row = {}) => {
      const rows = this.posts.filter((post) => matchWhere(post, args.where));
      return page(applyOrder(rows, args.orderBy), args).map((post) => this.enrichPost(post, args.include));
    },
  };

  like = {
    upsert: async (args: Row) => {
      const key = args.where.userId_postId;
      let like = this.likes.find((row) => row.userId === key.userId && row.postId === key.postId);
      if (!like) {
        const created = { id: createId("like", this.counters), ...args.create, createdAt: now() };
        this.likes.push(created);
        like = created;
      }
      return like;
    },
    deleteMany: async (args: Row) => {
      const before = this.likes.length;
      this.likes = this.likes.filter((like) => !matchWhere(like, args.where));
      return { count: before - this.likes.length };
    },
    findUnique: async (args: Row) => {
      const key = args.where.userId_postId;
      return this.likes.find((like) => like.userId === key.userId && like.postId === key.postId) ?? null;
    },
    count: async (args: Row = {}) => {
      if (args.where?.post?.userId) {
        const authoredIds = new Set(this.posts.filter((post) => post.userId === args.where.post.userId).map((post) => post.id));
        return this.likes.filter((like) => authoredIds.has(like.postId)).length;
      }
      return this.likes.filter((like) => matchWhere(like, args.where)).length;
    },
    findMany: async (args: Row = {}) => {
      const rows = page(applyOrder(this.likes.filter((like) => matchWhere(like, args.where)), args.orderBy), args);
      return rows.map((like) => ({
        ...like,
        ...(args.include?.post
          ? { post: this.enrichPost(this.posts.find((post) => post.id === like.postId)!, args.include.post.include) }
          : {}),
      }));
    },
  };

  favorite = {
    upsert: async (args: Row) => {
      const key = args.where.userId_postId;
      let favorite = this.favorites.find((row) => row.userId === key.userId && row.postId === key.postId);
      if (!favorite) {
        const created = { id: createId("favorite", this.counters), ...args.create, createdAt: now() };
        this.favorites.push(created);
        favorite = created;
      }
      return favorite;
    },
    deleteMany: async (args: Row) => {
      const before = this.favorites.length;
      this.favorites = this.favorites.filter((favorite) => !matchWhere(favorite, args.where));
      return { count: before - this.favorites.length };
    },
    findUnique: async (args: Row) => {
      const key = args.where.userId_postId;
      return this.favorites.find((favorite) => favorite.userId === key.userId && favorite.postId === key.postId) ?? null;
    },
    findMany: async (args: Row = {}) => {
      const rows = page(applyOrder(this.favorites.filter((favorite) => matchWhere(favorite, args.where)), args.orderBy), args);
      return rows.map((favorite) => ({
        ...favorite,
        ...(args.include?.post
          ? { post: this.enrichPost(this.posts.find((post) => post.id === favorite.postId)!, args.include.post.include) }
          : {}),
      }));
    },
  };

  follow = {
    upsert: async (args: Row) => {
      const key = args.where.followerId_followingId;
      let follow = this.follows.find(
        (row) => row.followerId === key.followerId && row.followingId === key.followingId,
      );
      if (!follow) {
        const created = { id: createId("follow", this.counters), ...args.create, createdAt: now() };
        this.follows.push(created);
        follow = created;
      }
      return follow;
    },
    deleteMany: async (args: Row) => {
      const before = this.follows.length;
      this.follows = this.follows.filter((follow) => !matchWhere(follow, args.where));
      return { count: before - this.follows.length };
    },
    findUnique: async (args: Row) => {
      const key = args.where.followerId_followingId;
      return (
        this.follows.find((row) => row.followerId === key.followerId && row.followingId === key.followingId) ??
        null
      );
    },
    count: async (args: Row = {}) => {
      return this.follows.filter((follow) => matchWhere(follow, args.where)).length;
    },
  };

  comment = {
    create: async (args: Row) => {
      const comment = { id: createId("comment", this.counters), ...args.data, createdAt: now() };
      this.comments.push(comment);
      return {
        ...comment,
        ...(args.include?.author
          ? { author: this.userView(this.users.find((user) => user.id === comment.userId) ?? null, args.include.author.select) }
          : {}),
      };
    },
    findMany: async (args: Row = {}) => {
      const rows = page(applyOrder(this.comments.filter((comment) => matchWhere(comment, args.where)), args.orderBy), args);
      return rows.map((comment) => ({
        ...comment,
        ...(args.include?.author
          ? { author: this.userView(this.users.find((user) => user.id === comment.userId) ?? null, args.include.author.select) }
          : {}),
      }));
    },
  };

  conversation = {
    upsert: async (args: Row) => {
      const key = args.where.userAId_userBId;
      let conversation = this.conversations.find(
        (row) => row.userAId === key.userAId && row.userBId === key.userBId,
      );
      if (!conversation) {
        const created = {
          id: createId("conversation", this.counters),
          ...args.create,
          lastMessageAt: null,
          createdAt: now(),
          updatedAt: now(),
        };
        this.conversations.push(created);
        conversation = created;
      }
      return { ...conversation };
    },
    findMany: async (args: Row = {}) => {
      return page(applyOrder(this.conversations.filter((conversation) => matchWhere(conversation, args.where)), args.orderBy), args).map(
        (conversation) => ({
          ...conversation,
          ...(args.include?.userA ? { userA: this.userView(this.users.find((user) => user.id === conversation.userAId) ?? null, args.include.userA.select) } : {}),
          ...(args.include?.userB ? { userB: this.userView(this.users.find((user) => user.id === conversation.userBId) ?? null, args.include.userB.select) } : {}),
          ...(args.include?.messages
            ? {
                messages: page(
                  applyOrder(
                    this.messages.filter((message) => message.conversationId === conversation.id),
                    args.include.messages.orderBy,
                  ),
                  args.include.messages,
                ),
              }
            : {}),
        }),
      );
    },
    findFirst: async (args: Row = {}) => {
      return this.conversations.find((conversation) => matchWhere(conversation, args.where)) ?? null;
    },
    update: async (args: Row) => {
      const conversation = this.conversations.find((row) => row.id === args.where.id);
      if (!conversation) throw new Error("Conversation not found");
      Object.assign(conversation, args.data, { updatedAt: now() });
      return { ...conversation };
    },
  };

  message = {
    count: async (args: Row = {}) => {
      return this.messages.filter((message) => matchWhere(message, args.where)).length;
    },
    findFirst: async (args: Row = {}) => {
      return this.messages.find((message) => matchWhere(message, args.where)) ?? null;
    },
    findMany: async (args: Row = {}) => {
      const rows = page(applyOrder(this.messages.filter((message) => matchWhere(message, args.where)), args.orderBy), args);
      return rows.map((message) => ({
        ...message,
        ...(args.include?.sender
          ? { sender: this.userView(this.users.find((user) => user.id === message.senderId) ?? null, args.include.sender.select) }
          : {}),
      }));
    },
    create: async (args: Row) => {
      const message = {
        id: createId("message", this.counters),
        ...args.data,
        createdAt: now(),
      };
      this.messages.push(message);
      return {
        ...message,
        ...(args.include?.sender
          ? { sender: this.userView(this.users.find((user) => user.id === message.senderId) ?? null, args.include.sender.select) }
          : {}),
      };
    },
  };

  $transaction = async <T>(handler: (tx: any) => Promise<T>) => handler(this);

  $disconnect = async () => undefined;
}

export const mockPrisma = new InMemoryPrisma();
