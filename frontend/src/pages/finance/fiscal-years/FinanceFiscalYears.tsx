
import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, CalendarDays, X } from "lucide-react";

import {
  createFinanceFiscalYear,
  getFinanceFiscalYears,
  type FinanceFiscalYear,
} from "../../../services/financeService";

import "./FinanceFiscalYears.css";

const FinanceFiscalYears = () => {
  const [fiscalYears, setFiscalYears] = useState<FinanceFiscalYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadFiscalYears = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getFinanceFiscalYears();
      setFiscalYears(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to load fiscal years."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiscalYears();
  }, [loadFiscalYears]);

  const resetForm = () => {
    setName("");
    setStartDate("");
    setEndDate("");
  };

  const handleCreate = async () => {
    setError("");

    if (!name.trim() || !startDate || !endDate) {
      setError("Please complete all fiscal year fields.");
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setError("End date must be after the start date.");
      return;
    }

    try {
      setSaving(true);

      await createFinanceFiscalYear({
        name: name.trim(),
        startDate,
        endDate,
      });

      setShowModal(false);
      resetForm();

      await loadFiscalYears();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to create fiscal year."
      );
    } finally {
      setSaving(false);
    }
  };

  const openCount = fiscalYears.filter(
    (year) => year.status === "OPEN"
  ).length;

  const closedCount = fiscalYears.filter(
    (year) => year.status === "CLOSED"
  ).length;

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="finance-fiscal-page">
      <div className="finance-fiscal-header">
        <div>
          <h1>Fiscal Years</h1>
          <p>Manage your company's financial accounting periods.</p>
        </div>

        <div className="finance-fiscal-header-actions">
          <button
            className="finance-fiscal-refresh"
            onClick={loadFiscalYears}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="finance-fiscal-create"
            onClick={() => {
              setError("");
              setShowModal(true);
            }}
          >
            <Plus size={18} />
            Create Fiscal Year
          </button>
        </div>
      </div>

      <div className="finance-fiscal-stats">
        <div className="finance-fiscal-stat-card">
          <span>Total Fiscal Years</span>
          <strong>{fiscalYears.length}</strong>
        </div>

        <div className="finance-fiscal-stat-card">
          <span>Open Fiscal Years</span>
          <strong>{openCount}</strong>
        </div>

        <div className="finance-fiscal-stat-card">
          <span>Closed Fiscal Years</span>
          <strong>{closedCount}</strong>
        </div>
      </div>

      {error && !showModal && (
        <div className="finance-fiscal-error">{error}</div>
      )}

      <div className="finance-fiscal-table-container">
        <table className="finance-fiscal-table">
          <thead>
            <tr>
              <th>Fiscal Year</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="finance-fiscal-empty">
                  Loading fiscal years...
                </td>
              </tr>
            ) : fiscalYears.length === 0 ? (
              <tr>
                <td colSpan={4} className="finance-fiscal-empty">
                  <CalendarDays size={30} />
                  <strong>No fiscal years found</strong>
                  <span>Create your first fiscal year to get started.</span>
                </td>
              </tr>
            ) : (
              fiscalYears.map((year) => (
                <tr key={year.id}>
                  <td>
                    <strong>{year.name}</strong>
                  </td>
                  <td>{formatDate(year.startDate)}</td>
                  <td>{formatDate(year.endDate)}</td>
                  <td>
                    <span
                      className={`finance-fiscal-status ${year.status.toLowerCase()}`}
                    >
                      {year.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div
          className="finance-fiscal-modal-overlay"
          onClick={() => {
            if (!saving) {
              setShowModal(false);
              resetForm();
              setError("");
            }
          }}
        >
          <div
            className="finance-fiscal-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="finance-fiscal-modal-header">
              <div>
                <h2>Create Fiscal Year</h2>
                <p>Define a new financial accounting period.</p>
              </div>

              <button
                className="finance-fiscal-close"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                  setError("");
                }}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <div className="finance-fiscal-modal-body">
              {error && (
                <div className="finance-fiscal-error">{error}</div>
              )}

              <div className="finance-fiscal-form-group">
                <label>Fiscal Year Name *</label>
                <input
                  type="text"
                  placeholder="Example: FY 2026-2027"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>

              <div className="finance-fiscal-form-grid">
                <div className="finance-fiscal-form-group">
                  <label>Start Date *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                  />
                </div>

                <div className="finance-fiscal-form-group">
                  <label>End Date *</label>
                  <input
                    type="date"
                    min={startDate || undefined}
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="finance-fiscal-modal-footer">
              <button
                className="finance-fiscal-cancel"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                  setError("");
                }}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="finance-fiscal-save"
                onClick={handleCreate}
                disabled={saving}
              >
                {saving ? "Creating..." : "Create Fiscal Year"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinanceFiscalYears;
