
import { randomUUID } from "node:crypto";

import {
    Prisma,
    type PrismaClient
} from "../../generated/tenant-prisma/client.js";

import {
    createAndPostFinanceJournalInTransaction,
    FinanceJournalError
} from "../finance/finance-journal.service.js";

import type {
    CreateFinanceJournalInput
} from "../finance/finance-journal.validation.js";

export class PayrollDisbursementError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "PayrollDisbursementError";
        this.statusCode = statusCode;
    }
}

type DisbursementMethod =
    | "CASH"
    | "BANK_TRANSFER"
    | "CARD"
    | "CHEQUE"
    | "UPI"
    | "OTHER";

interface PayrollDisbursementInput {
    payrollItemId: string;
    accountId: string;
    method: DisbursementMethod;
    paymentDate?: Date;
    notes?: string;
}

type PayrollTransaction = Prisma.TransactionClient;

const roundMoney = (amount: number): number => {
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new PayrollDisbursementError(
            "Payment amount must be greater than zero"
        );
    }

    return Math.round((amount + Number.EPSILON) * 100) / 100;
};

export const disbursePayrollItem = async (
    db: PrismaClient,
    input: PayrollDisbursementInput,
    userId: string
) => {
    if (!input.payrollItemId?.trim()) {
        throw new PayrollDisbursementError("Payroll item ID is required");
    }

    if (!input.accountId?.trim()) {
        throw new PayrollDisbursementError("Payment account is required");
    }

    if (!userId?.trim()) {
        throw new PayrollDisbursementError(
            "Authenticated user ID is required",
            401
        );
    }

    const paymentDate = input.paymentDate ?? new Date();

    if (
        !(paymentDate instanceof Date) ||
        Number.isNaN(paymentDate.getTime())
    ) {
        throw new PayrollDisbursementError("Invalid payment date");
    }

    try {
        return await db.$transaction(
            async (tx: PayrollTransaction) => {
                // Lock the payroll item to prevent concurrent payments.
                await tx.$queryRaw`
          SELECT id
          FROM "PayrollItem"
          WHERE id = ${input.payrollItemId}
          FOR UPDATE
        `;

                const item = await tx.payrollItem.findUnique({
                    where: {
                        id: input.payrollItemId
                    },
                    select: {
                        id: true,
                        employeeId: true,
                        employeeNumber: true,
                        employeeName: true,
                        netSalary: true,
                        paymentStatus: true,
                        financePayment: {
                            select: {
                                id: true,
                                paymentNumber: true
                            }
                        },
                        payrollRun: {
                            select: {
                                id: true,
                                month: true,
                                year: true,
                                status: true
                            }
                        }
                    }
                });

                if (!item) {
                    throw new PayrollDisbursementError(
                        "Payroll item not found",
                        404
                    );
                }

                if (item.payrollRun.status !== "PROCESSED") {
                    throw new PayrollDisbursementError(
                        "Only processed payroll items can be paid",
                        409
                    );
                }

                if (item.paymentStatus !== "PENDING") {
                    throw new PayrollDisbursementError(
                        "This payroll item has already been paid",
                        409
                    );
                }

                if (item.financePayment) {
                    throw new PayrollDisbursementError(
                        "A finance payment is already linked to this payroll item",
                        409
                    );
                }

                const amount = roundMoney(Number(item.netSalary));

                // Validate selected Cash or Bank account.
                const paymentAccount = await tx.financeAccount.findUnique({
                    where: {
                        id: input.accountId
                    },
                    select: {
                        id: true,
                        name: true,
                        accountType: true,
                        accountCategory: true,
                        status: true
                    }
                });

                if (!paymentAccount) {
                    throw new PayrollDisbursementError(
                        "Selected payment account was not found",
                        404
                    );
                }

                if (
                    paymentAccount.status !== "ACTIVE" ||
                    paymentAccount.accountType !== "ASSET" ||
                    !["CASH", "BANK"].includes(paymentAccount.accountCategory)
                ) {
                    throw new PayrollDisbursementError(
                        "Select an active Cash or Bank account",
                        400
                    );
                }

                // Load payroll account mapping.
                const mapping = await tx.payrollAccountMapping.findUnique({
                    where: {
                        key: "DEFAULT"
                    }
                });

                if (!mapping) {
                    throw new PayrollDisbursementError(
                        "Payroll account mapping has not been configured",
                        400
                    );
                }

                // Validate Salary Payable liability account.
                const salaryPayableAccount =
                    await tx.financeAccount.findUnique({
                        where: {
                            id: mapping.salaryPayableAccountId
                        },
                        select: {
                            id: true,
                            name: true,
                            accountType: true,
                            status: true
                        }
                    });

                if (
                    !salaryPayableAccount ||
                    salaryPayableAccount.status !== "ACTIVE" ||
                    salaryPayableAccount.accountType !== "LIABILITY"
                ) {
                    throw new PayrollDisbursementError(
                        "Configured Salary Payable account is invalid or inactive",
                        400
                    );
                }

                // Read tenant base currency.
                const settings = await tx.financeSettings.findUnique({
                    where: {
                        key: "DEFAULT"
                    },
                    select: {
                        baseCurrency: true
                    }
                });

                if (!settings?.baseCurrency) {
                    throw new PayrollDisbursementError(
                        "Finance base currency is not configured",
                        400
                    );
                }

                // Find an open fiscal year for the payment date.
                const fiscalYear = await tx.financeFiscalYear.findFirst({
                    where: {
                        startDate: {
                            lte: paymentDate
                        },
                        endDate: {
                            gte: paymentDate
                        }
                    },
                    orderBy: {
                        startDate: "desc"
                    }
                });

                if (!fiscalYear) {
                    throw new PayrollDisbursementError(
                        "No fiscal year covers the payment date",
                        400
                    );
                }

                if (fiscalYear.status !== "OPEN") {
                    throw new PayrollDisbursementError(
                        `Fiscal year ${fiscalYear.name} is closed`,
                        400
                    );
                }

                // Lock fiscal year against concurrent journal operations.
                await tx.$queryRaw`
          SELECT id
          FROM "FinanceFiscalYear"
          WHERE id = ${fiscalYear.id}
          FOR UPDATE
        `;

                // Recheck fiscal year status after acquiring the lock.
                const lockedFiscalYear =
                    await tx.financeFiscalYear.findUnique({
                        where: {
                            id: fiscalYear.id
                        },
                        select: {
                            status: true
                        }
                    });

                if (lockedFiscalYear?.status !== "OPEN") {
                    throw new PayrollDisbursementError(
                        "The selected fiscal year is no longer open",
                        409
                    );
                }

                const month = String(item.payrollRun.month).padStart(2, "0");

                const reference =
                    `PAYROLL-${item.payrollRun.year}-${month}-${item.employeeNumber}`;

                const journalInput: CreateFinanceJournalInput = {
                    entryDate: paymentDate,
                    description:
                        `Salary disbursement for ${item.employeeName} - ${month}/${item.payrollRun.year}`,
                    reference,
                    fiscalYearId: fiscalYear.id,
                    currency: settings.baseCurrency,
                    exchangeRate: 1,
                    lines: [
                        {
                            accountId: salaryPayableAccount.id,
                            description: `Salary payment - ${item.employeeName}`,
                            debit: amount,
                            credit: 0
                        },
                        {
                            accountId: paymentAccount.id,
                            description: `Salary paid through ${paymentAccount.name}`,
                            debit: 0,
                            credit: amount
                        }
                    ]
                };

                // Create and post the journal inside this transaction.
                const journal = await createAndPostFinanceJournalInTransaction(
                    tx,
                    journalInput,
                    userId
                );

                if (!journal) {
                    throw new PayrollDisbursementError(
                        "Finance journal could not be created or retrieved",
                        500
                    );
                }

                // Create the completed Finance Payment.
                const payment = await tx.financePayment.create({
                    data: {
                        paymentNumber: `PAY-${randomUUID()}`,
                        direction: "PAYMENT",
                        method: input.method,
                        status: "COMPLETED",
                        paymentDate,
                        amount: new Prisma.Decimal(amount),
                        currency: settings.baseCurrency,
                        exchangeRate: new Prisma.Decimal(1),
                        accountId: paymentAccount.id,
                        counterpartyName: item.employeeName,
                        reference,
                        notes: input.notes?.trim() || null,
                        payrollItemId: item.id,
                        journalEntryId: journal.id,
                        createdByUserId: userId
                    },
                    include: {
                        account: true,
                        journalEntry: {
                            include: {
                                lines: {
                                    include: {
                                        account: true
                                    }
                                }
                            }
                        }
                    }
                });

                // Mark the payroll item as paid.
                const updated = await tx.payrollItem.updateMany({
                    where: {
                        id: item.id,
                        paymentStatus: "PENDING"
                    },
                    data: {
                        paymentStatus: "PAID",
                        paidAt: paymentDate
                    }
                });

                if (updated.count !== 1) {
                    throw new PayrollDisbursementError(
                        "Payroll item payment status changed. Payment was cancelled.",
                        409
                    );
                }

                return {
                    payrollItemId: item.id,
                    employeeName: item.employeeName,
                    employeeNumber: item.employeeNumber,
                    netSalary: amount,
                    payment,
                    journal,
                    paymentStatus: "PAID" as const
                };
            },
            {
                isolationLevel: "Serializable",
                timeout: 15000
            }
        );
    } catch (error) {
        if (error instanceof PayrollDisbursementError) {
            throw error;
        }

        if (error instanceof FinanceJournalError) {
            throw new PayrollDisbursementError(
                error.message,
                error.statusCode
            );
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2034"
        ) {
            throw new PayrollDisbursementError(
                "A concurrent financial transaction occurred. Please retry.",
                409
            );
        }

        throw error;
    }
};
