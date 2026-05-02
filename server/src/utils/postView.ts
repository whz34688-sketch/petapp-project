import { prisma } from "../db";

type PostWithCounts = {
  id: string;
  userId: string;
  breedId: string;
  mediaType: string;
  mediaUrls: string[];
  coverUrl?: string | null;
  description?: string | null;
  createdAt: Date;
  updatedAt?: Date;
  author?: unknown;
  breed?: unknown;
  _count?: {
    likes?: number;
    comments?: number;
    favorites?: number;
  };
};

export const postListInclude = {
  author: {
    select: {
      id: true,
      nickname: true,
      avatarUrl: true,
      bio: true,
    },
  },
  breed: {
    select: {
      id: true,
      type: true,
      nameZh: true,
      nameEn: true,
      coverUrl: true,
    },
  },
  _count: {
    select: {
      likes: true,
      comments: true,
      favorites: true,
    },
  },
} as const;

export async function formatPost(post: PostWithCounts, currentUserId?: string) {
  const [liked, favorited, follow] = currentUserId
    ? await Promise.all([
        prisma.like.findUnique({
          where: { userId_postId: { userId: currentUserId, postId: post.id } },
        }),
        prisma.favorite.findUnique({
          where: { userId_postId: { userId: currentUserId, postId: post.id } },
        }),
        prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: currentUserId,
              followingId: post.userId,
            },
          },
        }),
      ])
    : [null, null, null];

  return {
    id: post.id,
    userId: post.userId,
    breedId: post.breedId,
    mediaType: post.mediaType,
    mediaUrls: post.mediaUrls,
    coverUrl: post.coverUrl,
    description: post.description,
    createdAt: post.createdAt,
    author: post.author,
    breed: post.breed,
    likeCount: post._count?.likes ?? 0,
    commentCount: post._count?.comments ?? 0,
    favoriteCount: post._count?.favorites ?? 0,
    isLiked: Boolean(liked),
    isFavorited: Boolean(favorited),
    isFollowing: Boolean(follow),
  };
}

export async function formatPosts(posts: PostWithCounts[], currentUserId?: string) {
  return Promise.all(posts.map((post) => formatPost(post, currentUserId)));
}
