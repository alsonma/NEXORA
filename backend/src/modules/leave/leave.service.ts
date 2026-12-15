
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
    CreateLeaveTypeInput,
    UpdateLeaveTypeInput,
    CreateLeaveRequestInput,
    ReviewLeaveRequestInput,
    AllocateLeaveBalanceInput
} from "./leave.validation.js";

// =====================================
// ERROR HANDLER
// =====================================

export class LeaveError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "LeaveError";
        this.statusCode = statusCode;
    }
}

// =====================================
// HELPERS
// =====================================

const getEmployeeForUser = async (
    db: PrismaClient,
    userId: string
) => {
    const employee = await db.employee.findFirst({
        where: {
            userId,
            status: "active"
        },
        select: {
            id: true,
            employeeNumber: true,
            firstName: true,
            lastName: true
        }
    });

    if (!employee) {
        throw new LeaveError(
            "No active employee profile is linked to this account",
            404
        );
    }

    return employee;
};

const getLeaveType = async (
    db: PrismaClient,
    leaveTypeId: string
) => {
    const leaveType = await db.leaveType.findUnique({
        where: { id: leaveTypeId }
    });

    if (!leaveType || leaveType.status !== "ACTIVE") {
        throw new LeaveError("Leave type not found or inactive", 404);
    }

    return leaveType;
};

const getDateOnly = (date: Date) =>
    new Date(
        Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate()
        )
    );

const getDateRange = (startDate: Date, endDate: Date) => {
    const start = getDateOnly(startDate);
    const end = getDateOnly(endDate);

    if (end < start) {
        throw new LeaveError("End date cannot be before start date");
    }

    const totalDays =
        Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;

    return { start, end, totalDays };
};

const getCurrentYear = () => new Date().getFullYear();

// =====================================
// LEAVE TYPE MANAGEMENT
// =====================================

export const createLeaveType = async (
    db: PrismaClient,
    input: CreateLeaveTypeInput
) => {
    const existing = await db.leaveType.findFirst({
        where: {
            OR: [
                { name: input.name },
                { code: input.code }
            ]
        }
    });

    if (existing) {
        throw new LeaveError(
            "A leave type with this name or code already exists",
            409
        );
    }

    return db.leaveType.create({
        data: {
            ...input,
            status: "ACTIVE"
        }
    });
};

export const getLeaveTypes = async (
    db: PrismaClient,
    includeInactive = false
) => {
    return db.leaveType.findMany({
        where: includeInactive ? {} : { status: "ACTIVE" },
        orderBy: { name: "asc" }
    });
};

export const updateLeaveType = async (
    db: PrismaClient,
    leaveTypeId: string,
    input: UpdateLeaveTypeInput
) => {
    const existing = await db.leaveType.findUnique({
        where: { id: leaveTypeId }
    });

    if (!existing) {
        throw new LeaveError("Leave type not found", 404);
    }

    return db.leaveType.update({
        where: { id: leaveTypeId },
        data: input
    });
};

export const deactivateLeaveType = async (
    db: PrismaClient,
    leaveTypeId: string
) => {
    const existing = await db.leaveType.findUnique({
        where: { id: leaveTypeId }
    });

    if (!existing) {
        throw new LeaveError("Leave type not found", 404);
    }

    return db.leaveType.update({
        where: { id: leaveTypeId },
        data: { status: "INACTIVE" }
    });
};

// =====================================
// LEAVE BALANCE MANAGEMENT
// =====================================

export const allocateLeaveBalance = async (
    db: PrismaClient,
    input: AllocateLeaveBalanceInput
) => {
    const employee = await db.employee.findUnique({
        where: { id: input.employeeId }
    });

    if (!employee || employee.status !== "active") {
        throw new LeaveError("Active employee not found", 404);
    }

    await getLeaveType(db, input.leaveTypeId);

    return db.leaveBalance.upsert({
        where: {
            employeeId_leaveTypeId_year: {
                employeeId: input.employeeId,
                leaveTypeId: input.leaveTypeId,
                year: input.year
            }
        },
        create: {
            employeeId: input.employeeId,
            leaveTypeId: input.leaveTypeId,
            year: input.year,
            allocatedDays: input.allocatedDays,
            usedDays: 0
        },
        update: {
            allocatedDays: input.allocatedDays
        }
    });
};

export const getMyLeaveBalances = async (
    db: PrismaClient,
    userId: string,
    year = getCurrentYear()
) => {
    const employee = await getEmployeeForUser(db, userId);

    const balances = await db.leaveBalance.findMany({
        where: {
            employeeId: employee.id,
            year
        },
        include: {
            leaveType: true
        },
        orderBy: {
            leaveType: { name: "asc" }
        }
    });

    return balances.map((balance) => ({
        ...balance,
        remainingDays:
            Number(balance.allocatedDays) - Number(balance.usedDays)
    }));
};

// =====================================
// LEAVE APPLICATION
// =====================================

export const applyForLeave = async (
    db: PrismaClient,
    userId: string,
    input: CreateLeaveRequestInput
) => {
    const employee = await getEmployeeForUser(db, userId);

    const leaveType = await getLeaveType(db, input.leaveTypeId);

    const { start, end, totalDays } = getDateRange(
        input.startDate,
        input.endDate
    );

    const today = getDateOnly(new Date());

    if (start < today) {
        throw new LeaveError("Leave cannot be applied for past dates");
    }

    const existingRequest = await db.leaveRequest.findFirst({
        where: {
            employeeId: employee.id,
            status: {
                in: ["PENDING", "APPROVED"]
            },
            startDate: { lte: end },
            endDate: { gte: start }
        }
    });

    if (existingRequest) {
        throw new LeaveError(
            "You already have a pending or approved leave request for these dates",
            409
        );
    }

    const year = start.getUTCFullYear();

    if (end.getUTCFullYear() !== year) {
        throw new LeaveError(
            "A leave request cannot span multiple calendar years"
        );
    }

    const balance = await db.leaveBalance.findUnique({
        where: {
            employeeId_leaveTypeId_year: {
                employeeId: employee.id,
                leaveTypeId: leaveType.id,
                year
            }
        }
    });

    if (!balance) {
        throw new LeaveError(
            "No leave balance has been allocated for this leave type and year",
            400
        );
    }

    const remaining =
        Number(balance.allocatedDays) - Number(balance.usedDays);

    if (totalDays > remaining) {
        throw new LeaveError("Insufficient leave balance");
    }

    return db.leaveRequest.create({
        data: {
            employeeId: employee.id,
            leaveTypeId: leaveType.id,
            startDate: start,
            endDate: end,
            totalDays,
            reason: input.reason,
            status: "PENDING"
        },
        include: {
            leaveType: true
        }
    });
};

// =====================================
// LEAVE REQUEST LISTING
// =====================================

export const getMyLeaveRequests = async (
    db: PrismaClient,
    userId: string
) => {
    const employee = await getEmployeeForUser(db, userId);

    return db.leaveRequest.findMany({
        where: {
            employeeId: employee.id
        },
        include: {
            leaveType: true
        },
        orderBy: {
            createdAt: "desc"
        }
    });
};

export const getAllLeaveRequests = async (
    db: PrismaClient,
    filters: {
        status?: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
        employeeId?: string;
        from?: Date;
        to?: Date;
    } = {}
) => {
    return db.leaveRequest.findMany({
        where: {
            ...(filters.status ? { status: filters.status } : {}),
            ...(filters.employeeId ? { employeeId: filters.employeeId } : {}),
            ...(filters.from || filters.to
                ? {
                    startDate: {
                        ...(filters.from ? { gte: getDateOnly(filters.from) } : {}),
                        ...(filters.to ? { lte: getDateOnly(filters.to) } : {})
                    }
                }
                : {})
        },
        include: {
            employee: {
                select: {
                    id: true,
                    employeeNumber: true,
                    firstName: true,
                    lastName: true
                }
            },
            leaveType: true
        },
        orderBy: {
            createdAt: "desc"
        }
    });
};

// =====================================
// APPROVE / REJECT LEAVE
// =====================================

export const reviewLeaveRequest = async (
    db: PrismaClient,
    requestId: string,
    reviewerUserId: string,
    input: ReviewLeaveRequestInput
) => {
    // Admin/HR reviewers do not need an Employee profile.
    const reviewer = await db.employee.findFirst({
        where: {
            userId: reviewerUserId,
            status: "active"
        },
        select: {
            id: true
        }
    });

    return db.$transaction(async (tx) => {
        const request = await tx.leaveRequest.findUnique({
            where: {
                id: requestId
            }
        });

        if (!request) {
            throw new LeaveError("Leave request not found", 404);
        }

        if (request.status !== "PENDING") {
            throw new LeaveError("Only pending leave requests can be reviewed");
        }

        // Prevent employees from reviewing their own requests.
        if (reviewer && request.employeeId === reviewer.id) {
            throw new LeaveError("You cannot review your own leave request", 403);
        }

        if (input.decision === "APPROVED") {
            const year = request.startDate.getUTCFullYear();

            const balance = await tx.leaveBalance.findUnique({
                where: {
                    employeeId_leaveTypeId_year: {
                        employeeId: request.employeeId,
                        leaveTypeId: request.leaveTypeId,
                        year
                    }
                }
            });

            if (!balance) {
                throw new LeaveError("Leave balance not found");
            }

            const remaining =
                Number(balance.allocatedDays) - Number(balance.usedDays);

            if (Number(request.totalDays) > remaining) {
                throw new LeaveError(
                    "Insufficient leave balance to approve this request"
                );
            }

            await tx.leaveBalance.update({
                where: {
                    id: balance.id
                },
                data: {
                    usedDays: {
                        increment: request.totalDays
                    }
                }
            });
        }

        return tx.leaveRequest.update({
            where: {
                id: requestId
            },
            data: {
                status: input.decision,
                reviewedByEmployeeId: reviewer?.id ?? null,
                reviewedByUserId: reviewerUserId,
                reviewedAt: new Date(),
                reviewRemarks: input.remarks ?? null
            },
            include: {
                leaveType: true
            }
        });
    });
};
// =====================================
// CANCEL LEAVE REQUEST
// =====================================

export const cancelLeaveRequest = async (
    db: PrismaClient,
    requestId: string,
    userId: string
) => {
    const employee = await getEmployeeForUser(db, userId);

    return db.$transaction(async (tx) => {
        const request = await tx.leaveRequest.findUnique({
            where: { id: requestId }
        });

        if (!request || request.employeeId !== employee.id) {
            throw new LeaveError("Leave request not found", 404);
        }

        if (!["PENDING", "APPROVED"].includes(request.status)) {
            throw new LeaveError(
                "This leave request cannot be cancelled"
            );
        }

        if (request.status === "APPROVED") {
            const year = request.startDate.getUTCFullYear();

            const balance = await tx.leaveBalance.findUnique({
                where: {
                    employeeId_leaveTypeId_year: {
                        employeeId: employee.id,
                        leaveTypeId: request.leaveTypeId,
                        year
                    }
                }
            });

            if (!balance) {
                throw new LeaveError("Leave balance not found", 404);
            }

            if (Number(balance.usedDays) < Number(request.totalDays)) {
                throw new LeaveError(
                    "Cannot cancel this leave because the recorded used balance is insufficient"
                );
            }

            await tx.leaveBalance.update({
                where: { id: balance.id },
                data: {
                    usedDays: {
                        decrement: request.totalDays
                    }
                }
            });
        }

        return tx.leaveRequest.update({
            where: { id: requestId },
            data: {
                status: "CANCELLED"
            },
            include: {
                leaveType: true
            }
        });
    });
};
