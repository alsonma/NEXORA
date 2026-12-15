
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

export class AttendanceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AttendanceError";
    this.statusCode = statusCode;
  }
}

type AttendanceStatus = "PRESENT" | "LATE" | "HALF_DAY" | "ABSENT";

type AttendanceBreakInput = {
  id: string;
  startedAt: Date;
  endedAt: Date | null;
};

interface AttendancePolicyInput {
  timezone?: string;
  workStartTime?: string;
  workEndTime?: string;
  lateGraceMinutes?: number;
  halfDayMinimumMinutes?: number;
  fullDayMinimumMinutes?: number;
  allowEmployeeCheckIn?: boolean;
  allowEmployeeCheckOut?: boolean;
}

interface AttendanceListOptions {
  page?: number;
  limit?: number;
  date?: string;
  from?: string;
  to?: string;
  employeeId?: string;
  status?: AttendanceStatus;
}

interface ManualAttendanceInput {
  employeeId: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  status?: AttendanceStatus;
  remarks?: string;
}

interface UpdateAttendanceInput {
  checkInAt?: Date | null;
  checkOutAt?: Date | null;
  status?: AttendanceStatus;
  remarks?: string | null;
}

const defaultPolicy = {
  key: "DEFAULT",
  timezone: "Asia/Kolkata",
  workStartTime: "09:00",
  workEndTime: "18:00",
  lateGraceMinutes: 10,
  halfDayMinimumMinutes: 240,
  fullDayMinimumMinutes: 480,
  allowEmployeeCheckIn: true,
  allowEmployeeCheckOut: true
};

type AttendanceCalculationInput = {
  checkInAt: Date | null;
  checkOutAt: Date | null;
  breaks: {
    startedAt: Date;
    endedAt: Date | null;
  }[];
};

const getPolicy = async (db: PrismaClient) => {
  return db.attendancePolicy.upsert({
    where: { key: "DEFAULT" },
    create: defaultPolicy,
    update: {}
  });
};

export const getAttendancePolicy = async (db: PrismaClient) => {
  return getPolicy(db);
};

export const updateAttendancePolicy = async (
  db: PrismaClient,
  data: AttendancePolicyInput
) => {
  if (data.timezone) {
    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: data.timezone
      });
    } catch {
      throw new AttendanceError("Invalid timezone");
    }
  }

  const current = await getPolicy(db);

  const next = {
    ...current,
    ...data
  };

  if (
    next.halfDayMinimumMinutes >= next.fullDayMinimumMinutes
  ) {
    throw new AttendanceError(
      "Half-day minimum must be less than full-day minimum"
    );
  }

  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (
    !timePattern.test(next.workStartTime) ||
    !timePattern.test(next.workEndTime)
  ) {
    throw new AttendanceError("Work times must use HH:mm format");
  }

  if (next.workEndTime <= next.workStartTime) {
    throw new AttendanceError(
      "Work end time must be later than work start time"
    );
  }

  return db.attendancePolicy.update({
    where: { key: "DEFAULT" },
    data
  });
};

// ==========================================
// DATE AND TIME HELPERS
// ==========================================

const getZonedParts = (date: Date, timezone: string) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);

  const values: Record<string, string> = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute)
  };
};

const getLocalDateKey = (date: Date, timezone: string): string => {
  const parts = getZonedParts(date, timezone);

  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day
  ).padStart(2, "0")}`;
};

const getLocalMinutes = (date: Date, timezone: string): number => {
  const parts = getZonedParts(date, timezone);
  return parts.hour * 60 + parts.minute;
};

const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const zonedDateTimeToUtc = (
  dateKey: string,
  time: string,
  timezone: string
): Date => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  const desiredUtc = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute
  );

  const firstParts = getZonedParts(
    new Date(desiredUtc),
    timezone
  );

  const firstAsUtc = Date.UTC(
    firstParts.year,
    firstParts.month - 1,
    firstParts.day,
    firstParts.hour,
    firstParts.minute
  );

  const firstOffset = firstAsUtc - desiredUtc;
  const candidate = desiredUtc - firstOffset;

  const secondParts = getZonedParts(
    new Date(candidate),
    timezone
  );

  const secondAsUtc = Date.UTC(
    secondParts.year,
    secondParts.month - 1,
    secondParts.day,
    secondParts.hour,
    secondParts.minute
  );

  const secondOffset = secondAsUtc - candidate;

  return new Date(desiredUtc - secondOffset);
};

const validateDateKey = (dateKey: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new AttendanceError("Date must use YYYY-MM-DD");
  }

  const parsed = new Date(`${dateKey}T00:00:00.000Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== dateKey
  ) {
    throw new AttendanceError("Invalid calendar date");
  }
};

const validateTime = (time: string) => {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new AttendanceError("Time must use HH:mm format");
  }
};

// ==========================================
// EMPLOYEE HELPERS
// ==========================================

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
      lastName: true,
      email: true
    }
  });

  if (!employee) {
    throw new AttendanceError(
      "Your user account is not linked to an active employee profile",
      404
    );
  }

  return employee;
};

// ==========================================
// ATTENDANCE CALCULATIONS
// ==========================================

const getBreakMinutes = (
  breaks: {
    startedAt: Date;
    endedAt: Date | null;
  }[]
): number => {
  return breaks.reduce((total, item) => {
    if (!item.endedAt) return total;

    return (
      total +
      Math.max(
        0,
        Math.floor(
          (item.endedAt.getTime() - item.startedAt.getTime()) /
            60000
        )
      )
    );
  }, 0);
};

const calculateAttendanceFields = (
  attendance: AttendanceCalculationInput,
  policy: Awaited<ReturnType<typeof getPolicy>>
) => {
  const totalBreakMinutes = getBreakMinutes(attendance.breaks);

  let lateByMinutes = 0;
  let earlyDepartureMinutes = 0;
  let workedMinutes = 0;

  if (attendance.checkInAt) {
    const actualCheckIn = getLocalMinutes(
      attendance.checkInAt,
      policy.timezone
    );

    const expectedCheckIn = timeToMinutes(
      policy.workStartTime
    );

    lateByMinutes = Math.max(
      0,
      actualCheckIn -
        expectedCheckIn -
        policy.lateGraceMinutes
    );
  }

  if (attendance.checkOutAt) {
    const actualCheckOut = getLocalMinutes(
      attendance.checkOutAt,
      policy.timezone
    );

    const expectedCheckOut = timeToMinutes(
      policy.workEndTime
    );

    earlyDepartureMinutes = Math.max(
      0,
      expectedCheckOut - actualCheckOut
    );
  }

  let status: AttendanceStatus = "PRESENT";

  if (attendance.checkInAt && attendance.checkOutAt) {
    const grossMinutes = Math.max(
      0,
      Math.floor(
        (attendance.checkOutAt.getTime() -
          attendance.checkInAt.getTime()) /
          60000
      )
    );

    workedMinutes = Math.max(
      0,
      grossMinutes - totalBreakMinutes
    );

    if (workedMinutes < policy.halfDayMinimumMinutes) {
      status = "ABSENT";
    } else if (
      workedMinutes < policy.fullDayMinimumMinutes
    ) {
      status = "HALF_DAY";
    } else if (lateByMinutes > 0) {
      status = "LATE";
    } else {
      status = "PRESENT";
    }
  } else if (attendance.checkInAt && lateByMinutes > 0) {
    status = "LATE";
  }

  return {
    totalBreakMinutes,
    lateByMinutes,
    earlyDepartureMinutes,
    workedMinutes,
    status
  };
};

const handleDuplicateAttendance = (error: unknown): never => {
  const prismaError = error as { code?: string };

  if (prismaError?.code === "P2002") {
    throw new AttendanceError(
      "Attendance has already been recorded for this employee and date",
      409
    );
  }

  throw error;
};

const attendanceInclude = {
  breaks: {
    orderBy: {
      startedAt: "asc" as const
    }
  }
};

// ==========================================
// EMPLOYEE CHECK-IN
// ==========================================

export const employeeCheckIn = async (
  db: PrismaClient,
  userId: string
) => {
  const [employee, policy] = await Promise.all([
    getEmployeeForUser(db, userId),
    getPolicy(db)
  ]);

  if (!policy.allowEmployeeCheckIn) {
    throw new AttendanceError(
      "Employee self check-in is disabled",
      403
    );
  }

  const now = new Date();
  const dateKey = getLocalDateKey(now, policy.timezone);

  const existing = await db.attendance.findUnique({
    where: {
      employeeId_dateKey: {
        employeeId: employee.id,
        dateKey
      }
    },
    include: attendanceInclude
  });

  if (existing?.checkInAt) {
    throw new AttendanceError(
      "You have already checked in today",
      409
    );
  }

  const breaks = existing?.breaks ?? [];

  const calculated = calculateAttendanceFields(
    {
      checkInAt: now,
      checkOutAt: null,
      breaks
    },
    policy
  );

  try {
    if (!existing) {
      return await db.attendance.create({
        data: {
          employeeId: employee.id,
          dateKey,
          checkInAt: now,
          source: "SELF",
          createdBy: userId,
          ...calculated
        },
        include: attendanceInclude
      });
    }

    return await db.attendance.update({
      where: { id: existing.id },
      data: {
        checkInAt: now,
        checkOutAt: null,
        source: "SELF",
        updatedBy: userId,
        ...calculated
      },
      include: attendanceInclude
    });
  } catch (error) {
    return handleDuplicateAttendance(error);
  }
};

// ==========================================
// EMPLOYEE CHECK-OUT
// ==========================================

export const employeeCheckOut = async (
  db: PrismaClient,
  userId: string
) => {
  const [employee, policy] = await Promise.all([
    getEmployeeForUser(db, userId),
    getPolicy(db)
  ]);

  if (!policy.allowEmployeeCheckOut) {
    throw new AttendanceError(
      "Employee self check-out is disabled",
      403
    );
  }

  const dateKey = getLocalDateKey(
    new Date(),
    policy.timezone
  );

  const attendance = await db.attendance.findUnique({
    where: {
      employeeId_dateKey: {
        employeeId: employee.id,
        dateKey
      }
    },
    include: attendanceInclude
  });

  if (!attendance?.checkInAt) {
    throw new AttendanceError(
      "You must check in before checking out",
      409
    );
  }

  if (attendance.checkOutAt) {
    throw new AttendanceError(
      "You have already checked out today",
      409
    );
  }

  if (attendance.breaks.some((item) => !item.endedAt)) {
    throw new AttendanceError(
      "Please end your active break before checking out",
      409
    );
  }

  const now = new Date();

  const calculated = calculateAttendanceFields(
    {
      checkInAt: attendance.checkInAt,
      checkOutAt: now,
      breaks: attendance.breaks
    },
    policy
  );

  return db.attendance.update({
    where: { id: attendance.id },
    data: {
      checkOutAt: now,
      updatedBy: userId,
      ...calculated
    },
    include: attendanceInclude
  });
};

// ==========================================
// START EMPLOYEE BREAK
// ==========================================

export const startEmployeeBreak = async (
  db: PrismaClient,
  userId: string
) => {
  const employee = await getEmployeeForUser(db, userId);
  const policy = await getPolicy(db);

  const dateKey = getLocalDateKey(
    new Date(),
    policy.timezone
  );

  const attendance = await db.attendance.findUnique({
    where: {
      employeeId_dateKey: {
        employeeId: employee.id,
        dateKey
      }
    },
    include: attendanceInclude
  });

  if (!attendance?.checkInAt || attendance.checkOutAt) {
    throw new AttendanceError(
      "You must be checked in to start a break",
      409
    );
  }

  if (attendance.breaks.some((item) => !item.endedAt)) {
    throw new AttendanceError(
      "You already have an active break",
      409
    );
  }

  const now = new Date();

  const calculated = calculateAttendanceFields(
    {
      checkInAt: attendance.checkInAt,
      checkOutAt: attendance.checkOutAt,
      breaks: attendance.breaks
    },
    policy
  );

  return db.attendance.update({
    where: { id: attendance.id },
    data: {
      updatedBy: userId,
      ...calculated,
      breaks: {
        create: {
          startedAt: now
        }
      }
    },
    include: attendanceInclude
  });
};

// ==========================================
// END EMPLOYEE BREAK
// ==========================================

export const endEmployeeBreak = async (
  db: PrismaClient,
  userId: string
) => {
  const employee = await getEmployeeForUser(db, userId);
  const policy = await getPolicy(db);

  const dateKey = getLocalDateKey(
    new Date(),
    policy.timezone
  );

  const attendance = await db.attendance.findUnique({
    where: {
      employeeId_dateKey: {
        employeeId: employee.id,
        dateKey
      }
    },
    include: attendanceInclude
  });

  if (!attendance?.checkInAt || attendance.checkOutAt) {
    throw new AttendanceError(
      "You must be checked in to end a break",
      409
    );
  }

  const activeBreak = [...attendance.breaks]
    .reverse()
    .find((item) => !item.endedAt);

  if (!activeBreak) {
    throw new AttendanceError(
      "There is no active break",
      409
    );
  }

  const now = new Date();

  const updatedBreaks = attendance.breaks.map((item) =>
    item.id === activeBreak.id
      ? { ...item, endedAt: now }
      : item
  );

  const calculated = calculateAttendanceFields(
    {
      checkInAt: attendance.checkInAt,
      checkOutAt: attendance.checkOutAt,
      breaks: updatedBreaks
    },
    policy
  );

  return db.attendance.update({
    where: { id: attendance.id },
    data: {
      updatedBy: userId,
      ...calculated,
      breaks: {
        update: {
          where: { id: activeBreak.id },
          data: { endedAt: now }
        }
      }
    },
    include: attendanceInclude
  });
};

// ==========================================
// MY ATTENDANCE
// ==========================================

export const getMyAttendance = async (
  db: PrismaClient,
  userId: string,
  from?: string,
  to?: string
) => {
  const employee = await getEmployeeForUser(db, userId);
  const policy = await getPolicy(db);

  const today = getLocalDateKey(
    new Date(),
    policy.timezone
  );

  const startDate = from ?? to ?? today;
  const endDate = to ?? from ?? today;

  validateDateKey(startDate);
  validateDateKey(endDate);

  if (startDate > endDate) {
    throw new AttendanceError(
      "'from' must be before or equal to 'to'"
    );
  }

  return db.attendance.findMany({
    where: {
      employeeId: employee.id,
      dateKey: {
        gte: startDate,
        lte: endDate
      }
    },
    include: attendanceInclude,
    orderBy: {
      dateKey: "desc"
    }
  });
};

// ==========================================
// ATTENDANCE RECORDS
// ==========================================

export const getAttendanceRecords = async (
  db: PrismaClient,
  options: AttendanceListOptions = {}
) => {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(
    100,
    Math.max(1, options.limit ?? 20)
  );

  const where: any = {};

  if (options.date) {
    validateDateKey(options.date);
    where.dateKey = options.date;
  } else if (options.from || options.to) {
    if (options.from) validateDateKey(options.from);
    if (options.to) validateDateKey(options.to);

    if (
      options.from &&
      options.to &&
      options.from > options.to
    ) {
      throw new AttendanceError(
        "'from' must be before or equal to 'to'"
      );
    }

    where.dateKey = {
      ...(options.from ? { gte: options.from } : {}),
      ...(options.to ? { lte: options.to } : {})
    };
  }

  if (options.employeeId) {
    where.employeeId = options.employeeId;
  }

  if (options.status) {
    where.status = options.status;
  }

  const [records, totalRecords] = await Promise.all([
    db.attendance.findMany({
      where,
      include: {
        ...attendanceInclude,
        employee: {
          select: {
            id: true,
            employeeNumber: true,
            firstName: true,
            lastName: true,
            email: true,
            departmentId: true
          }
        }
      },
      orderBy: [
        { dateKey: "desc" },
        { createdAt: "desc" }
      ],
      skip: (page - 1) * limit,
      take: limit
    }),
    db.attendance.count({ where })
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    records,
    pagination: {
      currentPage: page,
      limit,
      totalRecords,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
};

// ==========================================
// MANUAL ATTENDANCE
// ==========================================

export const createManualAttendance = async (
  db: PrismaClient,
  userId: string,
  data: ManualAttendanceInput
) => {
  validateDateKey(data.date);

  if (!data.employeeId || !userId) {
    throw new AttendanceError(
      "Employee ID and user ID are required"
    );
  }

  if (data.checkInTime) validateTime(data.checkInTime);
  if (data.checkOutTime) validateTime(data.checkOutTime);

  const employee = await db.employee.findFirst({
    where: {
      id: data.employeeId,
      status: "active"
    },
    select: { id: true }
  });

  if (!employee) {
    throw new AttendanceError(
      "Active employee not found",
      404
    );
  }

  const policy = await getPolicy(db);

  const checkInAt = data.checkInTime
    ? zonedDateTimeToUtc(
        data.date,
        data.checkInTime,
        policy.timezone
      )
    : null;

  const checkOutAt = data.checkOutTime
    ? zonedDateTimeToUtc(
        data.date,
        data.checkOutTime,
        policy.timezone
      )
    : null;

  if (
    checkInAt &&
    checkOutAt &&
    checkOutAt <= checkInAt
  ) {
    throw new AttendanceError(
      "Check-out must be later than check-in"
    );
  }

  const existing = await db.attendance.findUnique({
    where: {
      employeeId_dateKey: {
        employeeId: employee.id,
        dateKey: data.date
      }
    },
    include: attendanceInclude
  });

  const calculated = calculateAttendanceFields(
    {
      checkInAt,
      checkOutAt,
      breaks: []
    },
    policy
  );

  const finalStatus =
    data.status ??
    (!checkInAt && !checkOutAt
      ? "ABSENT"
      : calculated.status);

  try {
    if (existing) {
      return await db.attendance.update({
        where: { id: existing.id },
        data: {
          checkInAt,
          checkOutAt,
          source: "MANUAL",
          remarks: data.remarks ?? null,
          updatedBy: userId,
          ...calculated,
          status: finalStatus,
          breaks: {
            deleteMany: {}
          }
        },
        include: attendanceInclude
      });
    }

    return await db.attendance.create({
      data: {
        employeeId: employee.id,
        dateKey: data.date,
        checkInAt,
        checkOutAt,
        source: "MANUAL",
        remarks: data.remarks,
        createdBy: userId,
        ...calculated,
        status: finalStatus
      },
      include: attendanceInclude
    });
  } catch (error) {
    return handleDuplicateAttendance(error);
  }
};

// ==========================================
// UPDATE ATTENDANCE
// ==========================================

export const updateAttendanceRecord = async (
  db: PrismaClient,
  userId: string,
  attendanceId: string,
  data: UpdateAttendanceInput
) => {
  if (!attendanceId || !userId) {
    throw new AttendanceError(
      "Invalid attendance or user ID"
    );
  }

  const attendance = await db.attendance.findUnique({
    where: { id: attendanceId },
    include: attendanceInclude
  });

  if (!attendance) {
    throw new AttendanceError(
      "Attendance record not found",
      404
    );
  }

  const checkInAt =
    data.checkInAt !== undefined
      ? data.checkInAt
      : attendance.checkInAt;

  const checkOutAt =
    data.checkOutAt !== undefined
      ? data.checkOutAt
      : attendance.checkOutAt;

  if (
    checkInAt &&
    checkOutAt &&
    checkOutAt <= checkInAt
  ) {
    throw new AttendanceError(
      "Check-out must be later than check-in"
    );
  }

  const policy = await getPolicy(db);

  const calculated = calculateAttendanceFields(
    {
      checkInAt,
      checkOutAt,
      breaks: attendance.breaks
    },
    policy
  );

  return db.attendance.update({
    where: { id: attendanceId },
    data: {
      ...(data.checkInAt !== undefined
        ? { checkInAt: data.checkInAt }
        : {}),
      ...(data.checkOutAt !== undefined
        ? { checkOutAt: data.checkOutAt }
        : {}),
      ...(data.remarks !== undefined
        ? { remarks: data.remarks }
        : {}),
      ...(data.status ? { status: data.status } : {}),
      source: "MANUAL",
      updatedBy: userId,
      ...(data.checkInAt !== undefined ||
      data.checkOutAt !== undefined
        ? calculated
        : {})
    },
    include: attendanceInclude
  });
};

// ==========================================
// ATTENDANCE DASHBOARD
// ==========================================

export const getAttendanceDashboard = async (
  db: PrismaClient,
  date?: string
) => {
  const policy = await getPolicy(db);

  const dateKey =
    date ??
    getLocalDateKey(new Date(), policy.timezone);

  validateDateKey(dateKey);

  const [
    totalEmployees,
    records,
    present,
    late,
    halfDay,
    absent,
    checkedIn,
    onBreak
  ] = await Promise.all([
    db.employee.count({
      where: { status: "active" }
    }),
    db.attendance.count({
      where: { dateKey }
    }),
    db.attendance.count({
      where: { dateKey, status: "PRESENT" }
    }),
    db.attendance.count({
      where: { dateKey, status: "LATE" }
    }),
    db.attendance.count({
      where: { dateKey, status: "HALF_DAY" }
    }),
    db.attendance.count({
      where: { dateKey, status: "ABSENT" }
    }),
    db.attendance.count({
      where: {
        dateKey,
        checkInAt: { not: null },
        checkOutAt: null
      }
    }),
    db.attendance.count({
      where: {
        dateKey,
        checkOutAt: null,
        breaks: {
          some: {
            endedAt: null
          }
        }
      }
    })
  ]);

  return {
    date: dateKey,
    totalEmployees,
    recordedAttendance: records,
    present,
    late,
    halfDay,
    absentMarkedByAdmin: absent,
    notRecorded: Math.max(
      0,
      totalEmployees - records
    ),
    currentlyCheckedIn: checkedIn,
    currentlyOnBreak: onBreak
  };
};

// ==========================================
// ATTENDANCE REPORT SUMMARY
// ==========================================

export const getAttendanceReportSummary = async (
  db: PrismaClient,
  from: string,
  to: string
) => {
  validateDateKey(from);
  validateDateKey(to);

  if (from > to) {
    throw new AttendanceError(
      "'from' must be before or equal to 'to'"
    );
  }

  const where = {
    dateKey: {
      gte: from,
      lte: to
    }
  };

  const [byStatus, byDate, totals] = await Promise.all([
    db.attendance.groupBy({
      by: ["status"],
      where,
      _count: {
        _all: true
      }
    }),

    db.attendance.groupBy({
      by: ["dateKey"],
      where,
      _count: {
        _all: true
      },
      _sum: {
        workedMinutes: true,
        totalBreakMinutes: true
      },
      orderBy: {
        dateKey: "asc"
      }
    }),

    db.attendance.aggregate({
      where,
      _count: {
        _all: true
      },
      _sum: {
        workedMinutes: true,
        totalBreakMinutes: true,
        lateByMinutes: true,
        earlyDepartureMinutes: true
      }
    })
  ]);

  const statusCounts: Record<string, number> = {
    PRESENT: 0,
    LATE: 0,
    HALF_DAY: 0,
    ABSENT: 0
  };

  for (const item of byStatus) {
    statusCounts[item.status] = item._count._all;
  }

  return {
    from,
    to,
    statusCounts,
    totals: {
      totalRecords: totals._count._all,
      totalWorkedMinutes:
        totals._sum.workedMinutes ?? 0,
      totalBreakMinutes:
        totals._sum.totalBreakMinutes ?? 0,
      totalLateMinutes:
        totals._sum.lateByMinutes ?? 0,
      totalEarlyDepartureMinutes:
        totals._sum.earlyDepartureMinutes ?? 0
    },
    dailyBreakdown: byDate.map((item) => ({
      date: item.dateKey,
      records: item._count._all,
      workedMinutes: item._sum.workedMinutes ?? 0,
      breakMinutes:
        item._sum.totalBreakMinutes ?? 0
    }))
  };
};
