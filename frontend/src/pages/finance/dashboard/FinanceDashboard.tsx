
import { useEffect, useState } from "react";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Landmark,
  ArrowUpRight,
  ArrowDownRight,
  BookOpen,
  CreditCard,
  FileText,
  CalendarDays,
} from "lucide-react";

import {
  getFinanceDashboard,
  type FinanceDashboardData,
} from "../../../services/financeService";

import "./FinanceDashboard.css";

const quickActions = [
  {
    title: "Create Journal Entry",
    description: "Record a new accounting transaction",
    icon: BookOpen,
    path: "/finance/journals",
  },
  {
    title: "Manage Accounts",
    description: "View and manage chart of accounts",
    icon: Wallet,
    path: "/finance/accounts",
  },
  {
    title: "Record Payment",
    description: "Manage receipts and payments",
    icon: CreditCard,
    path: "/finance/payments",
  },
  {
    title: "Fiscal Year",
    description: "Manage accounting periods",
    icon: CalendarDays,
    path: "/finance/fiscal-years",
  },
];

function FinanceDashboard() {
  const [dashboard, setDashboard] =
    useState<FinanceDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getFinanceDashboard();

        if (isMounted) {
          setDashboard(data);
        }
      } catch (err: any) {
        console.error("Finance dashboard error:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load finance dashboard. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const currencyCode = dashboard?.currency.code || "INR";
  const currencySymbol = dashboard?.currency.symbol || "₹";

  const formatCurrency = (amount: number) => {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currencySymbol}${amount.toFixed(2)}`;
    }
  };

  const stats = [
    {
      title: "Total Assets",
      value: formatCurrency(dashboard?.stats.totalAssets ?? 0),
      description: "Current financial assets",
      icon: Wallet,
      color: "red",
    },
    {
      title: "Total Liabilities",
      value: formatCurrency(dashboard?.stats.totalLiabilities ?? 0),
      description: "Outstanding obligations",
      icon: Landmark,
      color: "purple",
    },
    {
      title: "Total Income",
      value: formatCurrency(dashboard?.stats.totalIncome ?? 0),
      description: "Income recorded",
      icon: TrendingUp,
      color: "green",
    },
    {
      title: "Total Expenses",
      value: formatCurrency(dashboard?.stats.totalExpenses ?? 0),
      description: "Expenses recorded",
      icon: TrendingDown,
      color: "orange",
    },
  ];

  return (
    <div className="finance-dashboard">

      {/* WELCOME SECTION */}

      <section className="finance-welcome">
        <div>
          <span className="finance-welcome-label">
            FINANCIAL OVERVIEW
          </span>

          <h1>Finance Dashboard</h1>

          <p>
            Monitor your organization's financial position
            and accounting activities.
          </p>
        </div>

        <div className="finance-date-display">
          <CalendarDays size={17} />
          <span>Financial Overview</span>
        </div>
      </section>

      {/* STAT CARDS */}

      <section className="finance-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="finance-stat-card" key={stat.title}>
              <div className="finance-stat-top">
                <span>{stat.title}</span>

                <div className={`finance-stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <h2>
                {loading ? "Loading..." : stat.value}
              </h2>

              <div className="finance-stat-description">
                {stat.description}
              </div>
            </div>
          );
        })}
      </section>

      {/* LOWER CONTENT */}

      <section className="finance-dashboard-grid">

        {/* RECENT TRANSACTIONS */}

        <div className="finance-dashboard-card">
          <div className="finance-card-heading">
            <div>
              <h3>Recent Transactions</h3>
              <p>Latest accounting activities</p>
            </div>

            <FileText size={20} />
          </div>

          {loading ? (
            <div className="finance-empty-state">
              <strong>Loading transactions...</strong>
              <span>Please wait while we retrieve your data.</span>
            </div>
          ) : error ? (
            <div className="finance-empty-state">
              <strong>Unable to load transactions</strong>
              <span>{error}</span>

              <button
                type="button"
                onClick={() => setRefreshKey((prev) => prev + 1)}
              >
                Try Again
              </button>
            </div>
          ) : dashboard?.recentTransactions.length ? (
            <div className="finance-transaction-list">
              {dashboard.recentTransactions.map((transaction) => (
                <div
                  className="finance-transaction-item"
                  key={transaction.id}
                >
                  <div className="finance-transaction-icon">
                    <BookOpen size={19} />
                  </div>

                  <div className="finance-transaction-details">
                    <strong>
                      {transaction.description ||
                        transaction.entryNumber}
                    </strong>

                    <span>
                      {transaction.entryNumber} ·{" "}
                      {new Date(
                        transaction.entryDate
                      ).toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  <div className="finance-transaction-amount">
                    <strong>
                      {formatCurrency(transaction.totalAmount)}
                    </strong>
                    <span>{transaction.status}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="finance-empty-state">
              <div className="finance-empty-icon">
                <BookOpen size={27} />
              </div>

              <strong>No transactions yet</strong>

              <span>
                Your recent journal entries and accounting
                transactions will appear here.
              </span>
            </div>
          )}
        </div>

        {/* QUICK ACTIONS */}

        <div className="finance-dashboard-card finance-quick-actions">
          <div className="finance-card-heading">
            <div>
              <h3>Quick Actions</h3>
              <p>Frequently used finance operations</p>
            </div>
          </div>

          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.title}
                className="finance-quick-action"
                type="button"
                onClick={() => {
                  window.location.href = action.path;
                }}
              >
                <div className="finance-quick-icon">
                  <Icon size={19} />
                </div>

                <div className="finance-quick-details">
                  <strong>{action.title}</strong>
                  <span>{action.description}</span>
                </div>

                <ArrowUpRight size={17} />
              </button>
            );
          })}
        </div>
      </section>

      {/* FINANCIAL ACTIVITY */}

      <section className="finance-dashboard-card finance-activity-card">
        <div className="finance-card-heading">
          <div>
            <h3>Financial Activity</h3>
            <p>Accounting activity summary</p>
          </div>

          <TrendingUp size={20} />
        </div>

        <div className="finance-activity-placeholder">
          <div className="finance-activity-item">
            <div className="finance-activity-symbol income">
              <ArrowDownRight size={20} />
            </div>

            <div>
              <strong>Income</strong>
              <span>Recorded income transactions</span>
            </div>

            <strong>
              {loading
                ? "Loading..."
                : formatCurrency(dashboard?.stats.totalIncome ?? 0)}
            </strong>
          </div>

          <div className="finance-activity-item">
            <div className="finance-activity-symbol expense">
              <ArrowUpRight size={20} />
            </div>

            <div>
              <strong>Expenses</strong>
              <span>Recorded expense transactions</span>
            </div>

            <strong>
              {loading
                ? "Loading..."
                : formatCurrency(dashboard?.stats.totalExpenses ?? 0)}
            </strong>
          </div>
        </div>
      </section>

      <footer className="finance-dashboard-footer">
        <span>NEXORA Finance Workspace</span>
        <span>Accounting & Financial Management</span>
      </footer>

    </div>
  );
}

export default FinanceDashboard;
