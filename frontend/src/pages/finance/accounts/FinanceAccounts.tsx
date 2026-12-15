
import { useEffect, useMemo, useState } from "react";
import {
  createFinanceAccount,
  getFinanceAccounts,
  updateFinanceAccount,
  type FinanceAccount,
  type FinanceAccountInput,
  type FinanceAccountType,
  type FinanceAccountCategory,
  type FinanceAccountStatus,
} from "../../../services/financeService";
import "./FinanceAccounts.css";

const accountTypes: FinanceAccountType[] = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "INCOME",
  "EXPENSE",
];

const accountCategories: FinanceAccountCategory[] = [
  "CASH",
  "BANK",
  "RECEIVABLE",
  "OTHER",
];

const emptyForm = {
  code: "",
  name: "",
  description: "",
  accountType: "ASSET" as FinanceAccountType,
  accountCategory: "OTHER" as FinanceAccountCategory,
  parentAccountId: "",
  status: "ACTIVE" as FinanceAccountStatus,
};

type AccountForm = typeof emptyForm;

const formatLabel = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase();

const FinanceAccounts = () => {
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] =
    useState<FinanceAccount | null>(null);
  const [form, setForm] = useState<AccountForm>(emptyForm);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getFinanceAccounts({
        search: search.trim() || undefined,
        accountType: (typeFilter || undefined) as
          | FinanceAccountType
          | undefined,
        status: (statusFilter || undefined) as
          | FinanceAccountStatus
          | undefined,
      });

      setAccounts(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load finance accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAccounts();
  }, [search, typeFilter, statusFilter]);

  const activeCount = useMemo(
    () => accounts.filter((account) => account.status === "ACTIVE").length,
    [accounts]
  );

  const inactiveCount = accounts.length - activeCount;

  const openCreateModal = () => {
    setEditingAccount(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (account: FinanceAccount) => {
    setEditingAccount(account);
    setForm({
      code: account.code,
      name: account.name,
      description: account.description || "",
      accountType: account.accountType,
      accountCategory: account.accountCategory,
      parentAccountId: account.parentAccountId || "",
      status: account.status,
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingAccount(null);
    setForm(emptyForm);
  };

  const handleFormChange = (
    field: keyof AccountForm,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (
      form.accountCategory !== "OTHER" &&
      form.accountType !== "ASSET"
    ) {
      setError(
        "Cash, Bank and Receivable accounts must have the ASSET account type."
      );
      return;
    }

    if (
      form.parentAccountId &&
      form.parentAccountId === editingAccount?.id
    ) {
      setError("An account cannot be its own parent.");
      return;
    }

    const payload: FinanceAccountInput = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      accountType: form.accountType,
      accountCategory: form.accountCategory,
      parentAccountId: form.parentAccountId || null,
    };

    try {
      setSaving(true);

      if (editingAccount) {
        await updateFinanceAccount(editingAccount.id, {
          ...payload,
          status: form.status,
        });
      } else {
        await createFinanceAccount(payload);
      }

      setModalOpen(false);
      setEditingAccount(null);
      setForm(emptyForm);
      await loadAccounts();
    } catch (err: any) {
      const validationErrors = err?.response?.data?.errors;
      const validationMessage = Array.isArray(validationErrors)
        ? validationErrors.map((item: { message: string }) => item.message).join(", ")
        : "";

      setError(
        validationMessage ||
          err?.response?.data?.message ||
          "Unable to save the account."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="finance-accounts-page">
      <div className="finance-accounts-heading">
        <div>
          <h1>Chart of Accounts</h1>
          <p>Manage your company's financial accounts.</p>
        </div>

        <button
          className="finance-primary-btn"
          onClick={openCreateModal}
        >
          <span>+</span> Create Account
        </button>
      </div>

      <div className="finance-account-stats">
        <div className="finance-account-stat">
          <span>Total Accounts</span>
          <strong>{accounts.length}</strong>
        </div>
        <div className="finance-account-stat">
          <span>Active Accounts</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="finance-account-stat">
          <span>Inactive Accounts</span>
          <strong>{inactiveCount}</strong>
        </div>
      </div>

      <div className="finance-account-toolbar">
        <input
          type="search"
          placeholder="Search by account code or name..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="">All Account Types</option>
          {accountTypes.map((type) => (
            <option key={type} value={type}>
              {formatLabel(type)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {error && !modalOpen && (
        <div className="finance-account-error">{error}</div>
      )}

      <div className="finance-account-table-wrapper">
        <table className="finance-account-table">
          <thead>
            <tr>
              <th>Account Code</th>
              <th>Account Name</th>
              <th>Account Type</th>
              <th>Category</th>
              <th>Parent Account</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="finance-account-empty">
                  Loading accounts...
                </td>
              </tr>
            ) : accounts.length === 0 ? (
              <tr>
                <td colSpan={7} className="finance-account-empty">
                  No accounts found. Create your first account.
                </td>
              </tr>
            ) : (
              accounts.map((account) => (
                <tr key={account.id}>
                  <td className="finance-account-code">
                    {account.code}
                  </td>
                  <td>
                    <strong>{account.name}</strong>
                    {account.isSystemAccount && (
                      <span className="finance-system-label">
                        System
                      </span>
                    )}
                  </td>
                  <td>{formatLabel(account.accountType)}</td>
                  <td>{formatLabel(account.accountCategory)}</td>
                  <td>
                    {account.parentAccount
                      ? `${account.parentAccount.code} - ${account.parentAccount.name}`
                      : "—"}
                  </td>
                  <td>
                    <span
                      className={`finance-status ${
                        account.status === "ACTIVE"
                          ? "active"
                          : "inactive"
                      }`}
                    >
                      {formatLabel(account.status)}
                    </span>
                  </td>
                  <td>
                    <button
                      className="finance-edit-btn"
                      onClick={() => openEditModal(account)}
                      disabled={account.isSystemAccount}
                      title={
                        account.isSystemAccount
                          ? "System accounts cannot be modified"
                          : "Edit account"
                      }
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="finance-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="finance-account-modal">
            <div className="finance-modal-heading">
              <div>
                <h2>
                  {editingAccount ? "Edit Account" : "Create Account"}
                </h2>
                <p>
                  {editingAccount
                    ? "Update the account information."
                    : "Enter the details for your new account."}
                </p>
              </div>
              <button
                type="button"
                className="finance-modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                ×
              </button>
            </div>

            {error && (
              <div className="finance-account-error">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="finance-form-grid">
                <label>
                  Account Code *
                  <input
                    value={form.code}
                    onChange={(event) =>
                      handleFormChange("code", event.target.value)
                    }
                    placeholder="e.g. 1001"
                    maxLength={30}
                    required
                  />
                </label>

                <label>
                  Account Name *
                  <input
                    value={form.name}
                    onChange={(event) =>
                      handleFormChange("name", event.target.value)
                    }
                    placeholder="e.g. Cash in Hand"
                    maxLength={150}
                    required
                  />
                </label>

                <label>
                  Account Type *
                  <select
                    value={form.accountType}
                    onChange={(event) =>
                      handleFormChange("accountType", event.target.value)
                    }
                    required
                  >
                    {accountTypes.map((type) => (
                      <option key={type} value={type}>
                        {formatLabel(type)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Account Category *
                  <select
                    value={form.accountCategory}
                    onChange={(event) =>
                      handleFormChange(
                        "accountCategory",
                        event.target.value
                      )
                    }
                    required
                  >
                    {accountCategories.map((category) => (
                      <option key={category} value={category}>
                        {formatLabel(category)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="finance-form-full">
                  Parent Account
                  <select
                    value={form.parentAccountId}
                    onChange={(event) =>
                      handleFormChange(
                        "parentAccountId",
                        event.target.value
                      )
                    }
                  >
                    <option value="">No Parent Account</option>
                    {accounts
                      .filter(
                        (account) =>
                          account.status === "ACTIVE" &&
                          account.id !== editingAccount?.id
                      )
                      .map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.code} - {account.name}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="finance-form-full">
                  Description
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      handleFormChange("description", event.target.value)
                    }
                    placeholder="Enter account description..."
                    maxLength={500}
                    rows={3}
                  />
                </label>

                {editingAccount && (
                  <label className="finance-form-full">
                    Account Status
                    <select
                      value={form.status}
                      onChange={(event) =>
                        handleFormChange("status", event.target.value)
                      }
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </label>
                )}
              </div>

              <div className="finance-modal-actions">
                <button
                  type="button"
                  className="finance-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="finance-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingAccount
                    ? "Save Changes"
                    : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinanceAccounts;
