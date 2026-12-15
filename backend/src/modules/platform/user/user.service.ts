
import { prisma } from "../../../config/prisma.js";

interface ListPlatformUsersParams {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "pending" | "blocked";
}

export const getAllPlatformUsers = async (
  params: ListPlatformUsersParams
) => {
  const { page, limit, search, status } = params;

  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            {
              name: {
                contains: search,
                mode: "insensitive" as const
              }
            },
            {
              email: {
                contains: search,
                mode: "insensitive" as const
              }
            },
            {
              phone: {
                contains: search,
                mode: "insensitive" as const
              }
            }
          ]
        }
      : {})
  };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: "desc"
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        platformRoleCode: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          select: {
            id: true,
            roleCode: true,
            status: true,
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true
              }
            }
          }
        }
      }
    }),
    prisma.user.count({ where })
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

export const getPlatformUserById = async (
  userId: string
) => {
  return prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      emailVerifiedAt: true,
      platformRoleCode: true,
      createdAt: true,
      updatedAt: true,
      memberships: {
        select: {
          id: true,
          roleCode: true,
          status: true,
          createdAt: true,
          tenant: {
            select: {
              id: true,
              name: true,
              slug: true,
              businessType: true,
              status: true
            }
          }
        }
      }
    }
  });
};

export const updatePlatformUserStatus = async (
  userId: string,
  status: "active" | "blocked"
) => {
  return prisma.user.updateMany({
    where: {
      id: userId,
      platformRoleCode: null
    },
    data: {
      status
    }
  });
};
