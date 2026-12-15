
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

export const getFinanceDashboard = async (
  tenantDB: PrismaClient
) => {
  const [settings, accounts, journalEntries] = await Promise.all([
    tenantDB.financeSettings.findUnique({
      where: { key: "DEFAULT" },
      select: {
        baseCurrency: true,
        currencySymbol: true
      }
    }),

    tenantDB.financeAccount.findMany({
      where: {
        status: "ACTIVE"
      },
      select: {
        id: true,
        accountType: true,
        journalLines: {
          where: {
            journalEntry: {
              status: "POSTED"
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
    }),

    tenantDB.financeJournalEntry.findMany({
      where: {
        status: "POSTED"
      },
      orderBy: [
        { entryDate: "desc" },
        { createdAt: "desc" }
      ],
      take: 5,
      select: {
        id: true,
        entryNumber: true,
        entryDate: true,
        description: true,
        reference: true,
        currency: true,
        exchangeRate: true,
        status: true,
        lines: {
          select: {
            debit: true,
            credit: true
          }
        }
      }
    })
  ]);

  const baseCurrency = settings?.baseCurrency?.toUpperCase() ?? "INR";
  const currencySymbol = settings?.currencySymbol ?? "₹";

  const totals = {
    assets: 0,
    liabilities: 0,
    income: 0,
    expenses: 0
  };

  for (const account of accounts) {
    let debitTotal = 0;
    let creditTotal = 0;

    for (const line of account.journalLines) {
      const rate = Number(line.journalEntry.exchangeRate);

      debitTotal += Number(line.debit) * rate;
      creditTotal += Number(line.credit) * rate;
    }

    switch (account.accountType) {
      case "ASSET":
        totals.assets += debitTotal - creditTotal;
        break;

      case "LIABILITY":
      case "EQUITY":
        totals.liabilities +=
          account.accountType === "LIABILITY"
            ? creditTotal - debitTotal
            : 0;
        break;

      case "INCOME":
        totals.income += creditTotal - debitTotal;
        break;

      case "EXPENSE":
        totals.expenses += debitTotal - creditTotal;
        break;
    }
  }

  const recentTransactions = journalEntries.map(entry => {
    const rate = Number(entry.exchangeRate);

    const debit = entry.lines.reduce(
      (total, line) => total + Number(line.debit) * rate,
      0
    );

    const credit = entry.lines.reduce(
      (total, line) => total + Number(line.credit) * rate,
      0
    );

    return {
      id: entry.id,
      entryNumber: entry.entryNumber,
      entryDate: entry.entryDate,
      description: entry.description,
      reference: entry.reference,
      currency: entry.currency,
      status: entry.status,
      totalAmount: Math.max(debit, credit)
    };
  });

  return {
    currency: {
      code: baseCurrency,
      symbol: currencySymbol
    },
    stats: {
      totalAssets: totals.assets,
      totalLiabilities: totals.liabilities,
      totalIncome: totals.income,
      totalExpenses: totals.expenses
    },
    recentTransactions
  };
};
