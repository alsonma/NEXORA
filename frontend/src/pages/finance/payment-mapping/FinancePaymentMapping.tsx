
import { useEffect, useMemo, useState } from "react";
import {
  getFinanceAccounts,
  getFinancePaymentMapping,
  saveFinancePaymentMapping,
  type FinanceAccount,
  type FinancePaymentMappingInput,
} from "../../../services/financeService";
import "./FinancePaymentMapping.css";

const paymentMethods = [
  {
    key: "cashAccountId",
    label: "Cash",
    description: "Default account for cash transactions.",
  },
  {
    key: "bankTransferAccountId",
    label: "Bank Transfer",
    description: "Default account for bank transfers.",
  },
  {
    key: "upiAccountId",
    label: "UPI",
    description: "Default account for UPI transactions.",
  },
  {
    key: "chequeAccountId",
    label: "Cheque",
    description: "Default account for cheque transactions.",
  },
  {
    key: "cardAccountId",
    label: "Card",
    description: "Default account for card transactions.",
  },
  {
    key: "otherAccountId",
    label: "Other",
    description: "Default account for other payment methods.",
  },
] as const;

const emptyMapping: FinancePaymentMappingInput = {
  cashAccountId: "",
  bankTransferAccountId: "",
  upiAccountId: "",
  chequeAccountId: "",
  cardAccountId: "",
  otherAccountId: "",
};

const FinancePaymentMapping = () => {
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [mapping, setMapping] =
    useState<FinancePaymentMappingInput>(emptyMapping);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const eligibleAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          account.status === "ACTIVE" &&
          account.accountType === "ASSET" &&
          ["CASH", "BANK"].includes(account.accountCategory)
      ),
    [accounts]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const [accountData, mappingData] = await Promise.all([
        getFinanceAccounts({
          accountType: "ASSET",
          status: "ACTIVE",
        }),
        getFinancePaymentMapping(),
      ]);

      setAccounts(accountData);

      if (mappingData) {
        setMapping({
          cashAccountId: mappingData.cashAccountId,
          bankTransferAccountId: mappingData.bankTransferAccountId,
          upiAccountId: mappingData.upiAccountId,
          chequeAccountId: mappingData.chequeAccountId,
          cardAccountId: mappingData.cardAccountId,
          otherAccountId: mappingData.otherAccountId,
        });
      } else {
        setMapping(emptyMapping);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load payment mapping settings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAccountChange = (
    field: keyof FinancePaymentMappingInput,
    value: string
  ) => {
    setMapping((current) => ({
      ...current,
      [field]: value,
    }));
    setError("");
    setSuccess("");
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const missingMethod = paymentMethods.find(
      (method) => !mapping[method.key]
    );

    if (missingMethod) {
      setError(`Please select an account for ${missingMethod.label}.`);
      return;
    }

    const invalidMethod = paymentMethods.find((method) => {
      const account = eligibleAccounts.find(
        (item) => item.id === mapping[method.key]
      );
      return !account;
    });

    if (invalidMethod) {
      setError(
        `The selected account for ${invalidMethod.label} is unavailable or inactive. Please select another account.`
      );
      return;
    }

    try {
      setSaving(true);

      await saveFinancePaymentMapping(mapping);

      setSuccess("Payment mapping settings saved successfully.");
    } catch (err: any) {
      const validationErrors = err?.response?.data?.errors;
      const validationMessage = Array.isArray(validationErrors)
        ? validationErrors
            .map((item: { message: string }) => item.message)
            .join(", ")
        : "";

      setError(
        validationMessage ||
          err?.response?.data?.message ||
          "Unable to save payment mapping settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="finance-payment-mapping-page">
        <div className="finance-payment-mapping-loading">
          Loading payment mapping settings...
        </div>
      </div>
    );
  }

  return (
    <div className="finance-payment-mapping-page">
      <div className="finance-payment-mapping-heading">
        <div>
          <h1>Payment Mapping</h1>
          <p>
            Configure default cash and bank accounts for each payment method.
          </p>
        </div>
      </div>

      <div className="finance-payment-mapping-info">
        <strong>How payment mapping works</strong>
        <p>
          These accounts are suggested automatically when creating finance
          payments. Users can still select a different eligible account for
          an individual transaction.
        </p>
      </div>

      {error && (
        <div className="finance-payment-mapping-error">{error}</div>
      )}

      {success && (
        <div className="finance-payment-mapping-success">{success}</div>
      )}

      <form onSubmit={handleSave}>
        <div className="finance-payment-mapping-card">
          <div className="finance-payment-mapping-card-heading">
            <div>
              <h2>Default Settlement Accounts</h2>
              <p>
                Select an active Cash or Bank asset account for each method.
              </p>
            </div>
          </div>

          <div className="finance-payment-mapping-grid">
            {paymentMethods.map((method) => (
              <div
                className="finance-payment-mapping-field"
                key={method.key}
              >
                <label htmlFor={method.key}>{method.label}</label>

                <p>{method.description}</p>

                <select
                  id={method.key}
                  value={mapping[method.key]}
                  onChange={(event) =>
                    handleAccountChange(method.key, event.target.value)
                  }
                  required
                >
                  <option value="">Select an account</option>

                  {eligibleAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name} (
                      {account.accountCategory})
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {eligibleAccounts.length === 0 && (
            <div className="finance-payment-mapping-warning">
              No active Cash or Bank asset accounts found. Create or activate
              an eligible account in Chart of Accounts first.
            </div>
          )}

          <div className="finance-payment-mapping-actions">
            <button
              type="submit"
              className="finance-primary-btn"
              disabled={saving || eligibleAccounts.length === 0}
            >
              {saving ? "Saving..." : "Save Payment Mapping"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default FinancePaymentMapping;
