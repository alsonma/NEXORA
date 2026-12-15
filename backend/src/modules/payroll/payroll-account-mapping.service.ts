import { Prisma } from "../../generated/tenant-prisma/client.js";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";
import type { PayrollAccountMappingInput } from "./payroll-account-mapping.validation.js";

export class PayrollAccountMappingError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "PayrollAccountMappingError";
        this.statusCode = statusCode;
    }
}

type MappingDB = Prisma.TransactionClient;

const mappingInclude = {
    salaryExpenseAccount: true,
    allowancesExpenseAccount: true,
    salaryPayableAccount: true,
    pfPayableAccount: true,
    professionalTaxPayableAccount: true,
    otherDeductionsPayableAccount: true,
} satisfies Prisma.PayrollAccountMappingInclude;

const accountMappings = [
    {
        field: "salaryExpenseAccountId",
        expectedType: "EXPENSE",
        label: "Salary Expense",
    },
    {
        field: "allowancesExpenseAccountId",
        expectedType: "EXPENSE",
        label: "Allowances Expense",
    },
    {
        field: "salaryPayableAccountId",
        expectedType: "LIABILITY",
        label: "Salary Payable",
    },
    {
        field: "pfPayableAccountId",
        expectedType: "LIABILITY",
        label: "PF Payable",
    },
    {
        field: "professionalTaxPayableAccountId",
        expectedType: "LIABILITY",
        label: "Professional Tax Payable",
    },
    {
        field: "otherDeductionsPayableAccountId",
        expectedType: "LIABILITY",
        label: "Other Deductions Payable",
    },
] as const;

async function validateMappedAccounts(
    tx: MappingDB,
    input: PayrollAccountMappingInput
) {
    const accountIds = [
        ...new Set(Object.values(input)),
    ];

    const accounts = await tx.financeAccount.findMany({
        where: {
            id: { in: accountIds },
        },
        select: {
            id: true,
            name: true,
            accountType: true,
            status: true,
        },
    });

    const accountMap = new Map<
        string,
        (typeof accounts)[number]
    >();

    for (const account of accounts) {
        accountMap.set(account.id, account);
    }

    for (const mapping of accountMappings) {
        const accountId = input[mapping.field];
        const account = accountMap.get(accountId);

        if (!account) {
            throw new PayrollAccountMappingError(
                `${mapping.label} account was not found`
            );
        }

        if (account.status !== "ACTIVE") {
            throw new PayrollAccountMappingError(
                `${mapping.label} account must be active`
            );
        }

        if (account.accountType !== mapping.expectedType) {
            throw new PayrollAccountMappingError(
                `${mapping.label} must use an ${mapping.expectedType} account`
            );
        }
    }
}

export async function getPayrollAccountMapping(
    db: PrismaClient
) {
    return db.payrollAccountMapping.findUnique({
        where: { key: "DEFAULT" },
        include: mappingInclude,
    });
}

export async function savePayrollAccountMapping(
    db: PrismaClient,
    input: PayrollAccountMappingInput
) {
    return db.$transaction(async (tx) => {
        await validateMappedAccounts(tx, input);

        return tx.payrollAccountMapping.upsert({
            where: { key: "DEFAULT" },
            create: {
                key: "DEFAULT",
                ...input,
            },
            update: {
                ...input,
            },
            include: mappingInclude,
        });
    });
}
