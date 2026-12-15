
import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../../../../utils/errorHandler";
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Send,
  X,
  Trash2,
  RotateCcw,
} from "lucide-react";

import {
  getFinanceJournals,
  getFinanceJournalById,
  getFinanceAccounts,
  getFinanceFiscalYears,
  createFinanceJournal,
  updateFinanceJournal,
  postFinanceJournal,
  reverseFinanceJournal,
  type FinanceJournalEntry,
  type FinanceJournalStatus,
  type FinanceAccount,
  type FinanceFiscalYear,
  type CreateFinanceJournalInput,
  type UpdateFinanceJournalInput,
  type ReverseFinanceJournalInput,
} from "../../../services/financeService";

import "./FinanceJournals.css";

interface JournalLineForm {
  accountId: string;
  description: string;
  debit: string;
  credit: string;
}

function FinanceJournals() {
  // Get today's date in local format
  const getTodayDate = () => {
    const today = new Date();

    const localDate = new Date(
      today.getTime() - today.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 10);
  };

  // ==================== MODAL STATE ====================

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showReverseModal, setShowReverseModal] = useState(false);

  // Selected journal
  const [selectedJournal, setSelectedJournal] =
    useState<FinanceJournalEntry | null>(null);

  const [editingJournalId, setEditingJournalId] =
    useState<string | null>(null);

  // ==================== REVERSAL STATE ====================

  const [reversingJournal, setReversingJournal] =
    useState<FinanceJournalEntry | null>(null);

  const [reversalDate, setReversalDate] = useState(getTodayDate());
  const [reversalFiscalYearId, setReversalFiscalYearId] =
    useState("");

  const [reversalFiscalYears, setReversalFiscalYears] =
    useState<FinanceFiscalYear[]>([]);

  const [reversing, setReversing] = useState(false);
  const [reverseError, setReverseError] = useState("");

  // ==================== LOADING STATE ====================

  const [loadingDetails, setLoadingDetails] = useState(false);

  const [postingJournalId, setPostingJournalId] =
    useState<string | null>(null);

  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [fiscalYears, setFiscalYears] = useState<FinanceFiscalYear[]>([]);

  const [loadingFormData, setLoadingFormData] = useState(false);
  const [saving, setSaving] = useState(false);

  // ==================== CREATE / EDIT FORM STATE ====================

  const [entryDate, setEntryDate] = useState(getTodayDate);
  const [fiscalYearId, setFiscalYearId] = useState("");

  const [journalDescription, setJournalDescription] = useState("");
  const [reference, setReference] = useState("");

  const [currency, setCurrency] = useState("INR");
  const [exchangeRate, setExchangeRate] = useState("1");

  const [journalLines, setJournalLines] = useState<JournalLineForm[]>([
    { accountId: "", description: "", debit: "", credit: "" },
    { accountId: "", description: "", debit: "", credit: "" },
  ]);

  // ==================== JOURNAL LIST STATE ====================

  const [journals, setJournals] = useState<FinanceJournalEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // ==================== CALCULATE FORM TOTALS ====================

  const journalTotals = useMemo(() => {
    const debit = journalLines.reduce(
      (total, line) => total + (Number(line.debit) || 0),
      0
    );

    const credit = journalLines.reduce(
      (total, line) => total + (Number(line.credit) || 0),
      0
    );

    return {
      debit,
      credit,
      difference: Math.abs(debit - credit),

      isBalanced:
        debit > 0 &&
        credit > 0 &&
        Math.round(debit * 100) === Math.round(credit * 100),
    };
  }, [journalLines]);

  // ==================== FORMAT HELPERS ====================

  const formatAmount = (amount: number) =>
    amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN");

  const toDateInputValue = (date: string) =>
    String(date).slice(0, 10);

  const statusClass = (status: FinanceJournalStatus) =>
    `journal-status journal-status-${status.toLowerCase()}`;

  // Selected reversal fiscal year
  const selectedReversalYear = reversalFiscalYears.find(
    (year) => year.id === reversalFiscalYearId
  );

  // ==================== LOAD JOURNALS ====================

  const loadJournals = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getFinanceJournals();

      setJournals(response);
    } catch (err) {
      console.error("Failed to load journal entries:", err);

      setError(
        getErrorMessage(err, "Failed to load journal entries.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJournals();
  }, [loadJournals]);

  // ==================== RESET FORM ====================

  const resetJournalForm = () => {
    setEntryDate(getTodayDate());
    setFiscalYearId("");

    setJournalDescription("");
    setReference("");

    setCurrency("INR");
    setExchangeRate("1");

    setJournalLines([
      { accountId: "", description: "", debit: "", credit: "" },
      { accountId: "", description: "", debit: "", credit: "" },
    ]);

    setEditingJournalId(null);
  };

  // ==================== LOAD ACCOUNTS AND FISCAL YEARS ====================

  const loadJournalFormData = async () => {
    const [accountData, fiscalYearData] = await Promise.all([
      getFinanceAccounts({ status: "ACTIVE" }),
      getFinanceFiscalYears(),
    ]);

    const openYears = fiscalYearData.filter(
      (year) => year.status === "OPEN"
    );

    setAccounts(accountData);
    setFiscalYears(openYears);

    return openYears;
  };

  // ==================== OPEN CREATE MODAL ====================

  const openCreateModal = async () => {
    try {
      setLoadingFormData(true);
      setError("");

      resetJournalForm();

      const openYears = await loadJournalFormData();

      setFiscalYearId(openYears[0]?.id ?? "");

      setShowCreateModal(true);
    } catch (err) {
      console.error("Failed to load journal form data:", err);

      setError(
        getErrorMessage(
          err,
          "Failed to load accounts and fiscal years."
        )
      );
    } finally {
      setLoadingFormData(false);
    }
  };

  // ==================== VIEW JOURNAL ====================

  const handleViewJournal = async (journalId: string) => {
    try {
      setLoadingDetails(true);
      setError("");

      const journal = await getFinanceJournalById(journalId);

      setSelectedJournal(journal);
      setShowViewModal(true);
    } catch (err) {
      console.error("Failed to load journal details:", err);

      setError(
        getErrorMessage(err, "Failed to load journal details.")
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  // ==================== EDIT DRAFT JOURNAL ====================

  const handleEditJournal = async (journalId: string) => {
    try {
      setLoadingFormData(true);
      setError("");

      const [journal, openYears] = await Promise.all([
        getFinanceJournalById(journalId),
        loadJournalFormData(),
      ]);

      if (journal.status !== "DRAFT") {
        setError("Only draft journal entries can be edited.");
        return;
      }

      setEditingJournalId(journal.id);

      setEntryDate(toDateInputValue(journal.entryDate));
      setFiscalYearId(journal.fiscalYearId);

      setJournalDescription(journal.description ?? "");
      setReference(journal.reference ?? "");

      setCurrency(journal.currency);
      setExchangeRate(String(journal.exchangeRate));

      setJournalLines(
        journal.lines.map((line) => ({
          accountId: line.accountId,
          description: line.description ?? "",
          debit: Number(line.debit) > 0 ? String(line.debit) : "",
          credit: Number(line.credit) > 0 ? String(line.credit) : "",
        }))
      );

      // Retain the existing fiscal year if necessary
      if (
        journal.fiscalYear &&
        !openYears.some((year) => year.id === journal.fiscalYearId)
      ) {
        setFiscalYears((previous) => [
          ...previous,
          journal.fiscalYear as FinanceFiscalYear,
        ]);
      }

      setShowCreateModal(true);
    } catch (err) {
      console.error("Failed to load journal for editing:", err);

      setError(
        getErrorMessage(
          err,
          "Failed to load journal for editing."
        )
      );
    } finally {
      setLoadingFormData(false);
    }
  };

  // ==================== POST JOURNAL ====================

  const handlePostJournal = async (journal: FinanceJournalEntry) => {
    if (journal.status !== "DRAFT") return;

    const confirmed = window.confirm(
      `Are you sure you want to post journal ${journal.entryNumber}?\n\n` +
        "Once posted, this journal entry cannot be edited."
    );

    if (!confirmed) return;

    try {
      setPostingJournalId(journal.id);
      setError("");

      await postFinanceJournal(journal.id);

      await loadJournals();
    } catch (err) {
      console.error("Failed to post journal entry:", err);

      setError(
        getErrorMessage(err, "Failed to post journal entry.")
      );
    } finally {
      setPostingJournalId(null);
    }
  };

  // ==================== OPEN REVERSAL MODAL ====================

  const handleOpenReverseModal = async (
    journal: FinanceJournalEntry
  ) => {
    if (journal.status !== "POSTED") {
      setError("Only posted journal entries can be reversed.");
      return;
    }

    try {
      setLoadingFormData(true);
      setError("");
      setReverseError("");

      const years = await getFinanceFiscalYears();

      const openYears = years.filter(
        (year) => year.status === "OPEN"
      );

      if (openYears.length === 0) {
        setError("No open fiscal year is available for reversal.");
        return;
      }

      const today = getTodayDate();

      const matchingYear = openYears.find(
        (year) =>
          today >= toDateInputValue(year.startDate) &&
          today <= toDateInputValue(year.endDate)
      );

      const defaultYear = matchingYear ?? openYears[0];

      const defaultDate =
        today >= toDateInputValue(defaultYear.startDate) &&
        today <= toDateInputValue(defaultYear.endDate)
          ? today
          : toDateInputValue(defaultYear.startDate);

      setReversalFiscalYears(openYears);
      setReversalFiscalYearId(defaultYear.id);
      setReversalDate(defaultDate);

      setReversingJournal(journal);
      setShowReverseModal(true);
    } catch (err) {
      console.error("Failed to prepare journal reversal:", err);

      setError(
        getErrorMessage(
          err,
          "Failed to prepare journal reversal."
        )
      );
    } finally {
      setLoadingFormData(false);
    }
  };

  // ==================== REVERSE JOURNAL ====================

  const handleReverseJournal = async () => {
    if (!reversingJournal) return;

    if (reversingJournal.status !== "POSTED") {
      setReverseError("Only posted journal entries can be reversed.");
      return;
    }

    if (!reversalDate || !reversalFiscalYearId) {
      setReverseError(
        "Please select a reversal date and fiscal year."
      );
      return;
    }

    const selectedYear = reversalFiscalYears.find(
      (year) => year.id === reversalFiscalYearId
    );

    if (!selectedYear) {
      setReverseError("Please select a valid open fiscal year.");
      return;
    }

    const startDate = toDateInputValue(selectedYear.startDate);
    const endDate = toDateInputValue(selectedYear.endDate);

    if (reversalDate < startDate || reversalDate > endDate) {
      setReverseError(
        `Reversal date must be between ${startDate} and ${endDate}.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to reverse ${reversingJournal.entryNumber}?\n\n` +
        "A new journal entry with opposite debit and credit amounts will be created. This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setReversing(true);
      setReverseError("");

      const input: ReverseFinanceJournalInput = {
        reversalDate,
        reversalFiscalYearId,
      };

      await reverseFinanceJournal(reversingJournal.id, input);

      setShowReverseModal(false);
      setReversingJournal(null);
      setReverseError("");

      await loadJournals();
    } catch (err) {
      console.error("Failed to reverse journal entry:", err);

      setReverseError(
        getErrorMessage(err, "Failed to reverse journal entry.")
      );
    } finally {
      setReversing(false);
    }
  };

  // ==================== ADD JOURNAL LINE ====================

  const addJournalLine = () => {
    setJournalLines((previous) => [
      ...previous,
      { accountId: "", description: "", debit: "", credit: "" },
    ]);
  };

  // ==================== REMOVE JOURNAL LINE ====================

  const removeJournalLine = (index: number) => {
    setJournalLines((previous) =>
      previous.length > 2
        ? previous.filter((_, i) => i !== index)
        : previous
    );
  };

  // ==================== UPDATE JOURNAL LINE ====================

  const updateJournalLine = (
    index: number,
    field: keyof JournalLineForm,
    value: string
  ) => {
    setJournalLines((previous) =>
      previous.map((line, i) => {
        if (i !== index) return line;

        const updatedLine = { ...line, [field]: value };

        if (field === "debit" && value !== "") {
          updatedLine.credit = "";
        }

        if (field === "credit" && value !== "") {
          updatedLine.debit = "";
        }

        return updatedLine;
      })
    );
  };

  // ==================== CREATE / UPDATE JOURNAL ====================

  const handleSaveJournal = async () => {
    try {
      setError("");

      if (!entryDate || !fiscalYearId) {
        setError("Please select a journal date and fiscal year.");
        return;
      }

      if (journalLines.length < 2) {
        setError("A journal entry must contain at least two lines.");
        return;
      }

      if (!journalTotals.isBalanced) {
        setError("Total debit and credit amounts must be equal.");
        return;
      }

      const invalidLine = journalLines.some((line) => {
        const debit = Number(line.debit) || 0;
        const credit = Number(line.credit) || 0;

        return (
          !line.accountId ||
          debit < 0 ||
          credit < 0 ||
          (debit <= 0 && credit <= 0) ||
          (debit > 0 && credit > 0)
        );
      });

      if (invalidLine) {
        setError(
          "Each line needs an account and either a debit or credit amount."
        );
        return;
      }

      const rate = Number(exchangeRate);

      if (!Number.isFinite(rate) || rate <= 0) {
        setError("Exchange rate must be greater than zero.");
        return;
      }

      if (!/^[A-Za-z]{3}$/.test(currency.trim())) {
        setError(
          "Currency must be a valid three-letter currency code."
        );
        return;
      }

      const input: CreateFinanceJournalInput = {
        entryDate,
        fiscalYearId,
        description: journalDescription.trim() || null,
        reference: reference.trim() || null,
        currency: currency.trim().toUpperCase(),
        exchangeRate: rate,

        lines: journalLines.map((line) => ({
          accountId: line.accountId,
          description: line.description.trim() || null,
          debit: Number(line.debit) || 0,
          credit: Number(line.credit) || 0,
        })),
      };

      setSaving(true);

      if (editingJournalId) {
        const updateInput: UpdateFinanceJournalInput = input;

        await updateFinanceJournal(editingJournalId, updateInput);
      } else {
        await createFinanceJournal(input);
      }

      setShowCreateModal(false);
      resetJournalForm();

      await loadJournals();
    } catch (err) {
      console.error("Failed to save journal entry:", err);

      setError(
        getErrorMessage(err, "Failed to save journal entry.")
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================== SEARCH AND FILTER ====================

  const filteredJournals = useMemo(() => {
    return journals.filter((journal) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        journal.entryNumber.toLowerCase().includes(searchText) ||
        (journal.description ?? "").toLowerCase().includes(searchText) ||
        (journal.reference ?? "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" || journal.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [journals, search, statusFilter]);

  // ==================== JOURNAL TOTALS ====================

  const getTotals = (journal: FinanceJournalEntry) => {
    return journal.lines.reduce(
      (totals, line) => ({
        debit: totals.debit + Number(line.debit),
        credit: totals.credit + Number(line.credit),
      }),
      { debit: 0, credit: 0 }
    );
  };

  // ==================== RENDER ====================

  return (
    <div className="finance-journals">

      {/* PAGE HEADER */}

      <div className="journal-page-header">
        <div>
          <h1>Journal Entries</h1>
          <p>
            Manage and review your financial journal transactions.
          </p>
        </div>

        <button
          className="journal-primary-button"
          type="button"
          onClick={() => void openCreateModal()}
          disabled={loadingFormData}
        >
          <Plus size={18} />
          {loadingFormData ? "Loading..." : "New Journal Entry"}
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="journal-summary-grid">
        <div className="journal-summary-card">
          <span>Total Entries</span>
          <strong>{journals.length}</strong>
        </div>

        <div className="journal-summary-card">
          <span>Draft Entries</span>
          <strong>
            {journals.filter((j) => j.status === "DRAFT").length}
          </strong>
        </div>

        <div className="journal-summary-card">
          <span>Posted Entries</span>
          <strong>
            {journals.filter((j) => j.status === "POSTED").length}
          </strong>
        </div>

        <div className="journal-summary-card">
          <span>Reversed Entries</span>
          <strong>
            {journals.filter((j) => j.status === "REVERSED").length}
          </strong>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}

      <div className="journal-toolbar">
        <div className="journal-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search entry number, description or reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="POSTED">Posted</option>
          <option value="REVERSED">Reversed</option>
        </select>

        <button
          type="button"
          className="journal-refresh-button"
          onClick={() => void loadJournals()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* PAGE ERROR */}

      {error && !showCreateModal && !showViewModal && !showReverseModal && (
        <div className="journal-error">{error}</div>
      )}

      {/* JOURNAL TABLE */}

      <div className="journal-table-container">
        <table className="journal-table">
          <thead>
            <tr>
              <th>Entry Number</th>
              <th>Date</th>
              <th>Description</th>
              <th>Fiscal Year</th>
              <th>Debit</th>
              <th>Credit</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="journal-empty">
                  Loading journal entries...
                </td>
              </tr>
            ) : filteredJournals.length === 0 ? (
              <tr>
                <td colSpan={8} className="journal-empty">
                  No journal entries found.
                </td>
              </tr>
            ) : (
              filteredJournals.map((journal) => {
                const totals = getTotals(journal);

                return (
                  <tr key={journal.id}>
                    <td className="journal-entry-number">
                      {journal.entryNumber}
                    </td>

                    <td>{formatDate(journal.entryDate)}</td>

                    <td>{journal.description || "—"}</td>

                    <td>{journal.fiscalYear?.name || "—"}</td>

                    <td className="journal-amount">
                      {formatAmount(totals.debit)}
                    </td>

                    <td className="journal-amount">
                      {formatAmount(totals.credit)}
                    </td>

                    <td>
                      <span className={statusClass(journal.status)}>
                        {journal.status}
                      </span>
                    </td>

                    <td>
                      <div className="journal-actions">

                        {/* VIEW */}

                        <button
                          type="button"
                          title="View entry"
                          onClick={() =>
                            void handleViewJournal(journal.id)
                          }
                          disabled={loadingDetails}
                        >
                          <Eye size={16} />
                        </button>

                        {/* EDIT AND POST - DRAFT ONLY */}

                        {journal.status === "DRAFT" && (
                          <>
                            <button
                              type="button"
                              title="Edit entry"
                              onClick={() =>
                                void handleEditJournal(journal.id)
                              }
                              disabled={loadingFormData}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              title="Post entry"
                              onClick={() =>
                                void handlePostJournal(journal)
                              }
                              disabled={
                                postingJournalId === journal.id
                              }
                            >
                              <Send size={16} />
                            </button>
                          </>
                        )}

                        {/* REVERSE - POSTED ONLY */}

                        {journal.status === "POSTED" && (
                          <button
                            type="button"
                            title="Reverse journal entry"
                            onClick={() =>
                              void handleOpenReverseModal(journal)
                            }
                            disabled={loadingFormData || reversing}
                          >
                            <RotateCcw size={16} />
                          </button>
                        )}

                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="journal-table-footer">
        Showing {filteredJournals.length} of {journals.length} entries
      </div>

      {/* ==================== CREATE / EDIT MODAL ==================== */}

      {showCreateModal && (
        <div
          className="journal-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowCreateModal(false);
              resetJournalForm();
            }
          }}
        >
          <div className="journal-modal">

            <div className="journal-modal-header">
              <div>
                <h2>
                  {editingJournalId
                    ? "Edit Journal Entry"
                    : "Create Journal Entry"}
                </h2>

                <p>
                  {editingJournalId
                    ? "Update this draft journal entry."
                    : "Record a new financial transaction."}
                </p>
              </div>

              <button
                type="button"
                className="journal-modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  resetJournalForm();
                }}
                disabled={saving}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="journal-modal-body">

              {error && (
                <div className="journal-error">{error}</div>
              )}

              {accounts.length === 0 && (
                <div className="journal-error">
                  No active finance accounts found. Create or activate
                  accounts before creating a journal entry.
                </div>
              )}

              {fiscalYears.length === 0 && (
                <div className="journal-error">
                  No open fiscal year is available. Please open a fiscal
                  year before creating a journal entry.
                </div>
              )}

              {/* GENERAL INFORMATION */}

              <div className="journal-form-grid">

                <div className="journal-form-group">
                  <label htmlFor="journal-entry-date">
                    Journal Date *
                  </label>

                  <input
                    id="journal-entry-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                  />
                </div>

                <div className="journal-form-group">
                  <label htmlFor="journal-fiscal-year">
                    Fiscal Year *
                  </label>

                  <select
                    id="journal-fiscal-year"
                    value={fiscalYearId}
                    onChange={(e) => setFiscalYearId(e.target.value)}
                    required
                  >
                    <option value="">Select Fiscal Year</option>

                    {fiscalYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="journal-form-group">
                  <label htmlFor="journal-description">
                    Description
                  </label>

                  <textarea
                    id="journal-description"
                    value={journalDescription}
                    onChange={(e) =>
                      setJournalDescription(e.target.value)
                    }
                    placeholder="Enter journal description"
                  />
                </div>

                <div className="journal-form-group">
                  <label htmlFor="journal-reference">
                    Reference
                  </label>

                  <input
                    id="journal-reference"
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Enter reference number"
                  />
                </div>

                <div className="journal-form-group">
                  <label htmlFor="journal-currency">
                    Currency *
                  </label>

                  <input
                    id="journal-currency"
                    type="text"
                    maxLength={3}
                    value={currency}
                    onChange={(e) =>
                      setCurrency(e.target.value.toUpperCase())
                    }
                    placeholder="INR"
                    required
                  />
                </div>

                <div className="journal-form-group">
                  <label htmlFor="journal-exchange-rate">
                    Exchange Rate *
                  </label>

                  <input
                    id="journal-exchange-rate"
                    type="number"
                    min="0.00000001"
                    step="0.00000001"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(e.target.value)}
                    required
                  />
                </div>

              </div>

              {/* JOURNAL LINES */}

              <div className="journal-lines-section">

                <div className="journal-lines-header">
                  <h3>Journal Lines</h3>

                  <button
                    type="button"
                    className="journal-add-line-button"
                    onClick={addJournalLine}
                  >
                    <Plus size={15} />
                    Add Line
                  </button>
                </div>

                <div className="journal-lines-table-wrapper">
                  <table className="journal-lines-table">
                    <thead>
                      <tr>
                        <th>Account *</th>
                        <th>Description</th>
                        <th>Debit</th>
                        <th>Credit</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {journalLines.map((line, index) => (
                        <tr key={index}>
                          <td>
                            <select
                              value={line.accountId}
                              onChange={(e) =>
                                updateJournalLine(
                                  index,
                                  "accountId",
                                  e.target.value
                                )
                              }
                              required
                            >
                              <option value="">Select Account</option>

                              {accounts.map((account) => (
                                <option
                                  key={account.id}
                                  value={account.id}
                                >
                                  {account.code} - {account.name}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td>
                            <input
                              type="text"
                              value={line.description}
                              onChange={(e) =>
                                updateJournalLine(
                                  index,
                                  "description",
                                  e.target.value
                                )
                              }
                              placeholder="Description"
                            />
                          </td>

                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.debit}
                              onChange={(e) =>
                                updateJournalLine(
                                  index,
                                  "debit",
                                  e.target.value
                                )
                              }
                              placeholder="0.00"
                            />
                          </td>

                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.credit}
                              onChange={(e) =>
                                updateJournalLine(
                                  index,
                                  "credit",
                                  e.target.value
                                )
                              }
                              placeholder="0.00"
                            />
                          </td>

                          <td>
                            <button
                              type="button"
                              className="journal-remove-line-button"
                              onClick={() => removeJournalLine(index)}
                              disabled={journalLines.length <= 2}
                              title="Remove line"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* TOTALS */}

                <div className="journal-totals">
                  <div className="journal-total-item">
                    <span>Total Debit</span>
                    <strong>
                      {formatAmount(journalTotals.debit)}
                    </strong>
                  </div>

                  <div className="journal-total-item">
                    <span>Total Credit</span>
                    <strong>
                      {formatAmount(journalTotals.credit)}
                    </strong>
                  </div>

                  <div className="journal-total-item">
                    <span>Difference</span>
                    <strong>
                      {formatAmount(journalTotals.difference)}
                    </strong>
                  </div>

                  <div>
                    <span
                      className={`journal-balance-status ${
                        journalTotals.isBalanced
                          ? "journal-balance-success"
                          : "journal-balance-error"
                      }`}
                    >
                      {journalTotals.isBalanced
                        ? "Balanced"
                        : "Not Balanced"}
                    </span>
                  </div>
                </div>

              </div>
            </div>

            {/* MODAL FOOTER */}

            <div className="journal-modal-footer">
              <button
                type="button"
                className="journal-cancel-button"
                onClick={() => {
                  setShowCreateModal(false);
                  resetJournalForm();
                }}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="journal-save-button"
                onClick={() => void handleSaveJournal()}
                disabled={
                  saving ||
                  accounts.length === 0 ||
                  fiscalYears.length === 0
                }
              >
                {saving
                  ? "Saving..."
                  : editingJournalId
                    ? "Update Journal Entry"
                    : "Save Journal Entry"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================== VIEW JOURNAL MODAL ==================== */}

      {showViewModal && selectedJournal && (
        <div
          className="journal-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowViewModal(false);
              setSelectedJournal(null);
            }
          }}
        >
          <div className="journal-modal journal-view-modal">

            <div className="journal-modal-header">
              <div>
                <h2>Journal Entry Details</h2>
                <p>{selectedJournal.entryNumber}</p>
              </div>

              <button
                type="button"
                className="journal-modal-close"
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedJournal(null);
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="journal-modal-body">

              <div className="journal-details-grid">

                <div>
                  <span>Entry Number</span>
                  <strong>{selectedJournal.entryNumber}</strong>
                </div>

                <div>
                  <span>Entry Date</span>
                  <strong>{formatDate(selectedJournal.entryDate)}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>
                    <span className={statusClass(selectedJournal.status)}>
                      {selectedJournal.status}
                    </span>
                  </strong>
                </div>

                <div>
                  <span>Fiscal Year</span>
                  <strong>
                    {selectedJournal.fiscalYear?.name ?? "—"}
                  </strong>
                </div>

                <div>
                  <span>Currency</span>
                  <strong>{selectedJournal.currency}</strong>
                </div>

                <div>
                  <span>Exchange Rate</span>
                  <strong>
                    {String(selectedJournal.exchangeRate)}
                  </strong>
                </div>

                <div>
                  <span>Base Currency</span>
                  <strong>{selectedJournal.baseCurrency}</strong>
                </div>

                <div>
                  <span>Reference</span>
                  <strong>{selectedJournal.reference || "—"}</strong>
                </div>

              </div>

              <div className="journal-details-description">
                <span>Description</span>
                <p>{selectedJournal.description || "—"}</p>
              </div>

              <div className="journal-lines-section">

                <div className="journal-lines-header">
                  <h3>Journal Lines</h3>
                </div>

                <div className="journal-lines-table-wrapper">
                  <table className="journal-lines-table">
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Description</th>
                        <th>Debit</th>
                        <th>Credit</th>
                      </tr>
                    </thead>

                    <tbody>
                      {selectedJournal.lines.map((line) => (
                        <tr key={line.id}>
                          <td>
                            {line.account?.code
                              ? `${line.account.code} - ${line.account.name}`
                              : line.account?.name ?? line.accountId}
                          </td>

                          <td>{line.description || "—"}</td>

                          <td>
                            {formatAmount(Number(line.debit))}
                          </td>

                          <td>
                            {formatAmount(Number(line.credit))}
                          </td>
                        </tr>
                      ))}
                    </tbody>

                    <tfoot>
                      <tr>
                        <th colSpan={2}>Total</th>

                        <th>
                          {formatAmount(
                            getTotals(selectedJournal).debit
                          )}
                        </th>

                        <th>
                          {formatAmount(
                            getTotals(selectedJournal).credit
                          )}
                        </th>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {selectedJournal.postedAt && (
                <div className="journal-details-description">
                  <span>Posted At</span>
                  <p>{formatDate(selectedJournal.postedAt)}</p>
                </div>
              )}

            </div>

            <div className="journal-modal-footer">
              <button
                type="button"
                className="journal-cancel-button"
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedJournal(null);
                }}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================== REVERSE JOURNAL MODAL ==================== */}

      {showReverseModal && reversingJournal && (
        <div
          className="journal-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !reversing) {
              setShowReverseModal(false);
              setReversingJournal(null);
              setReverseError("");
            }
          }}
        >
          <div className="journal-modal">

            {/* HEADER */}

            <div className="journal-modal-header">
              <div>
                <h2>Reverse Journal Entry</h2>
                <p>{reversingJournal.entryNumber}</p>
              </div>

              <button
                type="button"
                className="journal-modal-close"
                onClick={() => {
                  setShowReverseModal(false);
                  setReversingJournal(null);
                  setReverseError("");
                }}
                disabled={reversing}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* BODY */}

            <div className="journal-modal-body">

              <div className="journal-error">
                Reversing this entry will create a new posted journal
                with opposite debit and credit amounts. The original
                entry will remain in the accounting history.
              </div>

              {reverseError && (
                <div className="journal-error">
                  {reverseError}
                </div>
              )}

              <div className="journal-details-grid">

                <div>
                  <span>Original Entry</span>
                  <strong>{reversingJournal.entryNumber}</strong>
                </div>

                <div>
                  <span>Original Date</span>
                  <strong>
                    {formatDate(reversingJournal.entryDate)}
                  </strong>
                </div>

                <div>
                  <span>Original Status</span>
                  <strong>
                    <span className={statusClass(reversingJournal.status)}>
                      {reversingJournal.status}
                    </span>
                  </strong>
                </div>

              </div>

              <div className="journal-form-grid">

                <div className="journal-form-group">
                  <label htmlFor="reversal-date">
                    Reversal Date *
                  </label>

                  <input
                    id="reversal-date"
                    type="date"
                    value={reversalDate}
                    min={selectedReversalYear
                      ? toDateInputValue(selectedReversalYear.startDate)
                      : undefined}
                    max={selectedReversalYear
                      ? toDateInputValue(selectedReversalYear.endDate)
                      : undefined}
                    onChange={(e) =>
                      setReversalDate(e.target.value)
                    }
                    required
                  />
                </div>

                <div className="journal-form-group">
                  <label htmlFor="reversal-fiscal-year">
                    Reversal Fiscal Year *
                  </label>

                  <select
                    id="reversal-fiscal-year"
                    value={reversalFiscalYearId}
                    onChange={(e) => {
                      const newYearId = e.target.value;

                      setReversalFiscalYearId(newYearId);

                      const newYear = reversalFiscalYears.find(
                        (year) => year.id === newYearId
                      );

                      if (newYear) {
                        const today = getTodayDate();

                        const start = toDateInputValue(newYear.startDate);
                        const end = toDateInputValue(newYear.endDate);

                        setReversalDate(
                          today >= start && today <= end
                            ? today
                            : start
                        );
                      }
                    }}
                    required
                  >
                    <option value="">Select Fiscal Year</option>

                    {reversalFiscalYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name}
                      </option>
                    ))}
                  </select>
                </div>

              </div>
            </div>

            {/* FOOTER */}

            <div className="journal-modal-footer">

              <button
                type="button"
                className="journal-cancel-button"
                onClick={() => {
                  setShowReverseModal(false);
                  setReversingJournal(null);
                  setReverseError("");
                }}
                disabled={reversing}
              >
                Cancel
              </button>

              <button
                type="button"
                className="journal-save-button"
                onClick={() => void handleReverseJournal()}
                disabled={
                  reversing ||
                  !reversalDate ||
                  !reversalFiscalYearId
                }
              >
                {reversing
                  ? "Reversing..."
                  : "Confirm Reversal"}
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default FinanceJournals;
