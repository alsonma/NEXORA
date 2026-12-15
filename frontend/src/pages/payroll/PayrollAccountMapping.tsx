import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import {
  getPayrollAccountMapping,
  savePayrollAccountMapping,
  getPayrollFinanceAccounts,
  type PayrollAccountMapping,
  type PayrollAccountMappingInput,
  type FinanceAccount,
} from "../../services/payroll.service";

import "./PayrollAccountMapping.css";

const mappingFields: {
  key: keyof PayrollAccountMappingInput;
  label: string;
  accountType: "EXPENSE" | "LIABILITY";
}[] = [
    {
      key: "salaryExpenseAccountId",
      label: "Salary Expense",
      accountType: "EXPENSE",
    },
    {
      key: "allowancesExpenseAccountId",
      label: "Allowances Expense",
      accountType: "EXPENSE",
    },
    {
      key: "salaryPayableAccountId",
      label: "Salary Payable",
      accountType: "LIABILITY",
    },
    {
      key: "pfPayableAccountId",
      label: "PF Payable",
      accountType: "LIABILITY",
    },
    {
      key: "professionalTaxPayableAccountId",
      label: "Professional Tax Payable",
      accountType: "LIABILITY",
    },
    {
      key: "otherDeductionsPayableAccountId",
      label: "Other Deductions Payable",
      accountType: "LIABILITY",
    },
  ];

const emptyMapping: PayrollAccountMappingInput = {
  salaryExpenseAccountId: "",
  allowancesExpenseAccountId: "",
  salaryPayableAccountId: "",
  pfPayableAccountId: "",
  professionalTaxPayableAccountId: "",
  otherDeductionsPayableAccountId: "",
};

const PayrollAccountMappingPage = () => {
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [form, setForm] =
    useState<PayrollAccountMappingInput>(emptyMapping);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [accountData, mappingData] = await Promise.all([
          getPayrollFinanceAccounts(),
          getPayrollAccountMapping(),
        ]);

        setAccounts(accountData);
        console.log("Payroll accounts response:", accountData);
        console.log(
          "Account types:",
          accountData.map((account) => ({
            code: account.code,
            name: account.name,
            accountType: account.accountType,
            status: account.status,
          }))
        );

        if (mappingData) {
          setForm({
            salaryExpenseAccountId:
              mappingData.salaryExpenseAccountId,
            allowancesExpenseAccountId:
              mappingData.allowancesExpenseAccountId,
            salaryPayableAccountId:
              mappingData.salaryPayableAccountId,
            pfPayableAccountId:
              mappingData.pfPayableAccountId,
            professionalTaxPayableAccountId:
              mappingData.professionalTaxPayableAccountId,
            otherDeductionsPayableAccountId:
              mappingData.otherDeductionsPayableAccountId,
          });
        }
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
          err?.message ||
          "Unable to load payroll account mapping."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, []);

  const handleChange = (
    key: keyof PayrollAccountMappingInput,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      form.salaryExpenseAccountId ===
      form.allowancesExpenseAccountId
    ) {
      setError(
        "Salary Expense and Allowances Expense must use different accounts."
      );
      return;
    }

    try {
      setSaving(true);

      await savePayrollAccountMapping(form);

      setSuccess("Payroll account mapping saved successfully.");
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to save payroll account mapping."
      );
    } finally {
      setSaving(false);
    }
  };

  const renderAccountOptions = (
    accountType: "EXPENSE" | "LIABILITY"
  ) =>
    accounts
      .filter(
        (account) =>
          account.accountType === accountType &&
          account.status === "ACTIVE"
      )
      .map((account) => (
        <option key={account.id} value={account.id}>
          {account.code} - {account.name}
        </option>
      ));

  if (loading) {
    return (
      <div className="payroll-mapping-page">
        <p>Loading payroll account mapping...</p>
      </div>
    );
  }

  return (
    <div className="payroll-mapping-page">
      <button
        type="button"
        className="payroll-mapping-back-btn"
        onClick={() => window.history.back()}
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="payroll-mapping-heading">

        <div>
          <h1>Payroll Account Mapping</h1>
          <p>
            Configure the finance accounts used for payroll
            accounting.
          </p>
        </div>
      </div>

      {error && (
        <div className="payroll-mapping-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="payroll-mapping-alert success">
          {success}
        </div>
      )}

      <form
        className="payroll-mapping-card"
        onSubmit={handleSubmit}
      >
        <div className="payroll-mapping-section">
          <h2>Expense Accounts</h2>
          <p>Accounts used to record payroll expenses.</p>

          {mappingFields
            .filter((field) => field.accountType === "EXPENSE")
            .map((field) => (
              <label
                className="payroll-mapping-field"
                key={field.key}
              >
                <span>{field.label}</span>

                <select
                  value={form[field.key]}
                  onChange={(event) =>
                    handleChange(field.key, event.target.value)
                  }
                  required
                >
                  <option value="">Select an account</option>
                  {renderAccountOptions(field.accountType)}
                </select>
              </label>
            ))}
        </div>

        <div className="payroll-mapping-section">
          <h2>Liability Accounts</h2>
          <p>Accounts used to track payroll deductions and payables.</p>

          {mappingFields
            .filter((field) => field.accountType === "LIABILITY")
            .map((field) => (
              <label
                className="payroll-mapping-field"
                key={field.key}
              >
                <span>{field.label}</span>

                <select
                  value={form[field.key]}
                  onChange={(event) =>
                    handleChange(field.key, event.target.value)
                  }
                  required
                >
                  <option value="">Select an account</option>
                  {renderAccountOptions(field.accountType)}
                </select>
              </label>
            ))}
        </div>

        <div className="payroll-mapping-actions">
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Account Mapping"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PayrollAccountMappingPage;
