
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

export interface FinanceTrialBalanceInput {
  asOfDate: Date;
}

export const getFinanceTrialBalance = async (
  tenantDB: PrismaClient,
  input: FinanceTrialBalanceInput
) => {
  const asOfDate = new Date(input.asOfDate);

  if (Number.isNaN(asOfDate.getTime())) {
    throw new Error("Invalid Trial Balance date");
  }

  // Include the entire selected calendar day.
  const endExclusive = new Date(asOfDate);
  endExclusive.setDate(endExclusive.getDate() + 1);
  endExclusive.setHours(0, 0, 0, 0);

  const [settings, accounts] = await Promise.all([
    tenantDB.financeSettings.findUnique({
      where: { key: "DEFAULT" },
      select: {
        baseCurrency: true,
        currencySymbol: true
      }
    }),

    tenantDB.financeAccount.findMany({
      orderBy: [
        { code: "asc" }
      ],
      select: {
        id: true,
        code: true,
        name: true,
        accountType: true,
        accountCategory: true,
        status: true,
        journalLines: {
          where: {
            journalEntry: {
              status: "POSTED",
              entryDate: {
                lt: endExclusive
              }
            }
          },
          select: {
            debit: true,
            credit: true,
            journalEntry: {
              select: {
                exchangeRate: true
              }
            }
          }
        }
      }
    })
  ]);

  const baseCurrency =
    settings?.baseCurrency?.toUpperCase() ?? "INR";

  const currencySymbol =
    settings?.currencySymbol ?? "₹";

  let totalDebit = 0;
  let totalCredit = 0;

  const rows = accounts.map(account => {
    let debit = 0;
    let credit = 0;

    for (const line of account.journalLines) {
      const exchangeRate =
        Number(line.journalEntry.exchangeRate);

      debit += Number(line.debit) * exchangeRate;
      credit += Number(line.credit) * exchangeRate;
    }

    const difference = debit - credit;

    const closingDebit =
      Math.max(difference, 0);

    const closingCredit =
      Math.max(-difference, 0);

    totalDebit += closingDebit;
    totalCredit += closingCredit;

    return {
      accountId: account.id,
      accountCode: account.code,
      accountName: account.name,
      accountType: account.accountType,
      accountCategory: account.accountCategory,
      accountStatus: account.status,
      totalDebit: Number(debit.toFixed(2)),
      totalCredit: Number(credit.toFixed(2)),
      closingDebit: Number(closingDebit.toFixed(2)),
      closingCredit: Number(closingCredit.toFixed(2))
    };
  });

  const roundedDebit = Number(totalDebit.toFixed(2));
  const roundedCredit = Number(totalCredit.toFixed(2));

  return {
    asOfDate,
    currency: {
      code: baseCurrency,
      symbol: currencySymbol
    },
    accounts: rows,
    totals: {
      debit: roundedDebit,
      credit: roundedCredit,
      difference: Number(
        Math.abs(roundedDebit - roundedCredit).toFixed(2)
      ),
      isBalanced:
        Math.abs(roundedDebit - roundedCredit) < 0.01
    }
  };
};
