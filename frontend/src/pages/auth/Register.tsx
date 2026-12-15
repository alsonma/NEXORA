
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import api from "../../services/api";
import logo from "../../assets/logoname.webp";

import "./Register.css";

type RegistrationForm = {
  companyName: string;
  businessType: string;
  industry: string;
  registrationNumber: string;
  taxId: string;
  companyEmail: string;
  companyPhone: string;
  website: string;
  description: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  timezone: string;
  currency: string;
  employeeCountRange: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

const initialForm: RegistrationForm = {
  companyName: "",
  businessType: "",
  industry: "",
  registrationNumber: "",
  taxId: "",
  companyEmail: "",
  companyPhone: "",
  website: "",
  description: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  timezone: "Asia/Kolkata",
  currency: "INR",
  employeeCountRange: "",
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

// Modules currently available for company registration.
const availableModules = [
  {
    code: "HR",
    name: "Human Resources",
    description:
      "Employee management, attendance, leave and recruitment",
  },
  {
    code: "PAYROLL",
    name: "Payroll Management",
    description:
      "Salary structures, payroll processing and payslips",
  },
  {
    code: "RAG",
    name: "AI Knowledge Assistant",
    description:
      "Upload company documents and ask questions using AI",
  },
];

// Modules planned for future releases.
const comingSoonModules = [
  "Finance",
  "Sales",
  "Inventory",
  "Procurement",
  "Manufacturing",
  "Projects",
  "Service Management",
];

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState<RegistrationForm>(initialForm);

  const [selectedModules, setSelectedModules] = useState<string[]>([
    "HR",
  ]);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Update company or administrator form fields.
  const updateField = (
    field: keyof RegistrationForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Add or remove a selected ERP module.
  const toggleModule = (moduleCode: string) => {
    setSelectedModules((previous) => {
      if (previous.includes(moduleCode)) {
        return previous.filter(
          (code) => code !== moduleCode
        );
      }

      return [...previous, moduleCode];
    });
  };

  // Validate registration form.
  const validateForm = (): string | null => {
    if (!form.companyName.trim()) {
      return "Please enter your company name.";
    }

    if (!form.businessType) {
      return "Please select your business type.";
    }

    if (!form.name.trim()) {
      return "Please enter the administrator's name.";
    }

    if (!form.email.trim()) {
      return "Please enter the administrator's email address.";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      return "Please enter a valid administrator email address.";
    }

    if (form.password.length < 8) {
      return "Your password must contain at least 8 characters.";
    }

    if (form.password !== form.confirmPassword) {
      return "The passwords do not match.";
    }

    if (selectedModules.length === 0) {
      return "Please select at least one module.";
    }

    if (
      form.companyEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.companyEmail.trim()
      )
    ) {
      return "Please enter a valid company email address.";
    }

    return null;
  };

  // Submit company registration.
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const validationError = validateForm();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        companyName: form.companyName.trim(),
        businessType: form.businessType,

        industry: form.industry.trim() || undefined,
        registrationNumber:
          form.registrationNumber.trim() || undefined,
        taxId: form.taxId.trim() || undefined,

        companyEmail:
          form.companyEmail.trim() || undefined,
        companyPhone:
          form.companyPhone.trim() || undefined,
        website: form.website.trim() || undefined,
        description:
          form.description.trim() || undefined,

        addressLine1:
          form.addressLine1.trim() || undefined,
        addressLine2:
          form.addressLine2.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        postalCode:
          form.postalCode.trim() || undefined,
        country: form.country.trim() || undefined,

        timezone: form.timezone,
        currency: form.currency.toUpperCase(),

        employeeCountRange:
          form.employeeCountRange.trim() || undefined,

        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,

        // Send all selected modules, including RAG.
        moduleCodes: selectedModules,
      };

      const response = await api.post(
        "/auth/register",
        payload
      );

      const result = response.data?.data;

      if (!result?.accessToken) {
        throw new Error(
          "Registration succeeded, but the server did not return an access token. Please sign in."
        );
      }

      sessionStorage.setItem(
        "accessToken",
        result.accessToken
      );

      sessionStorage.setItem(
        "userRole",
        result.role || "ADMIN"
      );

      sessionStorage.setItem(
        "sessionType",
        result.sessionType || "TENANT"
      );

      setSuccessMessage(
        "Your company has been registered successfully. Redirecting to your dashboard..."
      );

      navigate("/dashboard", {
        replace: true,
      });
    } catch (error: unknown) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
            errors?: {
              fieldErrors?: Record<string, string[]>;
            };
          };
        };
        message?: string;
      };

      const fieldErrors =
        apiError.response?.data?.errors?.fieldErrors;

      const firstFieldError = fieldErrors
        ? Object.values(fieldErrors).flat()[0]
        : undefined;

      setErrorMessage(
        apiError.response?.data?.message ||
          firstFieldError ||
          apiError.message ||
          "Unable to register your company. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      {/* HEADER */}
      <header className="register-header">
        <Link to="/" className="register-logo-link">
          <img
            src={logo}
            alt="NEXORA"
            className="register-logo"
          />
        </Link>

        <div className="register-header-right">
          <span>Already have an account?</span>

          <Link
            to="/login"
            className="register-signin-link"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="register-main">
        {/* INTRODUCTION */}
        <div className="register-intro">
          <Link
            to="/"
            className="register-back-link"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>

          <span className="register-eyebrow">
            <ShieldCheck size={15} />
            GET STARTED WITH NEXORA
          </span>

          <h1>
            Build your business.
            <span> Manage everything.</span>
          </h1>

          <p>
            Create your company workspace and bring your
            business operations together with NEXORA ERP.
          </p>

          <div className="register-benefits">
            <div>
              <CheckCircle2 size={18} />
              <span>One workspace for your business</span>
            </div>

            <div>
              <CheckCircle2 size={18} />
              <span>Secure company-specific data</span>
            </div>

            <div>
              <CheckCircle2 size={18} />
              <span>Modules that grow with your business</span>
            </div>
          </div>
        </div>

        {/* REGISTRATION CARD */}
        <section className="register-card">
          <div className="register-card-heading">
            <span className="register-step-label">
              COMPANY REGISTRATION
            </span>

            <h2>Create your workspace</h2>

            <p>
              Enter your company and administrator details below.
            </p>
          </div>

          {errorMessage && (
            <div
              className="register-alert register-alert-error"
              role="alert"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              className="register-alert register-alert-success"
              role="status"
            >
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* COMPANY INFORMATION */}
            <div className="register-section-heading">
              <span className="register-section-icon">
                <Building2 size={18} />
              </span>

              <div>
                <h3>Company information</h3>
                <p>Tell us about your business.</p>
              </div>
            </div>

            <div className="register-form-grid">
              <div className="register-field register-field-full">
                <label htmlFor="companyName">
                  Company name *
                </label>

                <input
                  id="companyName"
                  type="text"
                  value={form.companyName}
                  onChange={(event) =>
                    updateField(
                      "companyName",
                      event.target.value
                    )
                  }
                  placeholder="Enter your company name"
                  maxLength={100}
                  required
                />
              </div>

              <div className="register-field">
                <label htmlFor="businessType">
                  Business type *
                </label>

                <select
                  id="businessType"
                  value={form.businessType}
                  onChange={(event) =>
                    updateField(
                      "businessType",
                      event.target.value
                    )
                  }
                  required
                >
                  <option value="">
                    Select business type
                  </option>
                  <option value="Manufacturing">
                    Manufacturing
                  </option>
                  <option value="Trading">Trading</option>
                  <option value="Services">Services</option>
                  <option value="Retail">Retail</option>
                </select>
              </div>

              <div className="register-field">
                <label htmlFor="industry">Industry</label>

                <input
                  id="industry"
                  type="text"
                  value={form.industry}
                  onChange={(event) =>
                    updateField("industry", event.target.value)
                  }
                  placeholder="e.g. Information Technology"
                />
              </div>

              <div className="register-field">
                <label htmlFor="registrationNumber">
                  Registration number
                </label>

                <input
                  id="registrationNumber"
                  type="text"
                  value={form.registrationNumber}
                  onChange={(event) =>
                    updateField(
                      "registrationNumber",
                      event.target.value
                    )
                  }
                  placeholder="Company registration number"
                />
              </div>

              <div className="register-field">
                <label htmlFor="taxId">Tax ID</label>

                <input
                  id="taxId"
                  type="text"
                  value={form.taxId}
                  onChange={(event) =>
                    updateField("taxId", event.target.value)
                  }
                  placeholder="GSTIN or tax identification"
                />
              </div>

              <div className="register-field">
                <label htmlFor="companyEmail">
                  Company email
                </label>

                <input
                  id="companyEmail"
                  type="email"
                  value={form.companyEmail}
                  onChange={(event) =>
                    updateField(
                      "companyEmail",
                      event.target.value
                    )
                  }
                  placeholder="contact@company.com"
                />
              </div>

              <div className="register-field">
                <label htmlFor="companyPhone">
                  Company phone
                </label>

                <input
                  id="companyPhone"
                  type="tel"
                  value={form.companyPhone}
                  onChange={(event) =>
                    updateField(
                      "companyPhone",
                      event.target.value
                    )
                  }
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="register-field register-field-full">
                <label htmlFor="website">Website</label>

                <input
                  id="website"
                  type="url"
                  value={form.website}
                  onChange={(event) =>
                    updateField("website", event.target.value)
                  }
                  placeholder="https://www.company.com"
                />
              </div>

              <div className="register-field register-field-full">
                <label htmlFor="description">
                  Company description
                </label>

                <textarea
                  id="description"
                  value={form.description}
                  onChange={(event) =>
                    updateField(
                      "description",
                      event.target.value
                    )
                  }
                  placeholder="Briefly describe your company"
                  rows={3}
                />
              </div>
            </div>

            {/* COMPANY ADDRESS */}
            <div className="register-section-heading">
              <span className="register-section-icon">
                <Building2 size={18} />
              </span>

              <div>
                <h3>Company address</h3>
                <p>Where is your company located?</p>
              </div>
            </div>

            <div className="register-form-grid">
              <div className="register-field register-field-full">
                <label htmlFor="addressLine1">
                  Address line 1
                </label>

                <input
                  id="addressLine1"
                  type="text"
                  value={form.addressLine1}
                  onChange={(event) =>
                    updateField(
                      "addressLine1",
                      event.target.value
                    )
                  }
                  placeholder="Building, street or area"
                />
              </div>

              <div className="register-field register-field-full">
                <label htmlFor="addressLine2">
                  Address line 2
                </label>

                <input
                  id="addressLine2"
                  type="text"
                  value={form.addressLine2}
                  onChange={(event) =>
                    updateField(
                      "addressLine2",
                      event.target.value
                    )
                  }
                  placeholder="Apartment, suite or landmark"
                />
              </div>

              <div className="register-field">
                <label htmlFor="city">City</label>

                <input
                  id="city"
                  type="text"
                  value={form.city}
                  onChange={(event) =>
                    updateField("city", event.target.value)
                  }
                  placeholder="City"
                />
              </div>

              <div className="register-field">
                <label htmlFor="state">State</label>

                <input
                  id="state"
                  type="text"
                  value={form.state}
                  onChange={(event) =>
                    updateField("state", event.target.value)
                  }
                  placeholder="State"
                />
              </div>

              <div className="register-field">
                <label htmlFor="postalCode">
                  Postal code
                </label>

                <input
                  id="postalCode"
                  type="text"
                  value={form.postalCode}
                  onChange={(event) =>
                    updateField(
                      "postalCode",
                      event.target.value
                    )
                  }
                  placeholder="Postal code"
                />
              </div>

              <div className="register-field">
                <label htmlFor="country">Country</label>

                <input
                  id="country"
                  type="text"
                  value={form.country}
                  onChange={(event) =>
                    updateField("country", event.target.value)
                  }
                  placeholder="Country"
                />
              </div>
            </div>

            {/* WORKSPACE SETTINGS */}
            <div className="register-section-heading">
              <span className="register-section-icon">
                <ShieldCheck size={18} />
              </span>

              <div>
                <h3>Workspace settings</h3>
                <p>
                  Set your company's regional preferences.
                </p>
              </div>
            </div>

            <div className="register-form-grid">
              <div className="register-field">
                <label htmlFor="timezone">Timezone</label>

                <select
                  id="timezone"
                  value={form.timezone}
                  onChange={(event) =>
                    updateField("timezone", event.target.value)
                  }
                >
                  <option value="Asia/Kolkata">
                    India Standard Time
                  </option>
                  <option value="Asia/Dubai">
                    Gulf Standard Time
                  </option>
                  <option value="Asia/Singapore">
                    Singapore Time
                  </option>
                  <option value="Europe/London">
                    London Time
                  </option>
                  <option value="America/New_York">
                    Eastern Time
                  </option>
                  <option value="UTC">UTC</option>
                </select>
              </div>

              <div className="register-field">
                <label htmlFor="currency">Currency</label>

                <select
                  id="currency"
                  value={form.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                >
                  <option value="INR">
                    INR - Indian Rupee
                  </option>
                  <option value="USD">
                    USD - US Dollar
                  </option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">
                    GBP - British Pound
                  </option>
                  <option value="AED">
                    AED - UAE Dirham
                  </option>
                  <option value="SGD">
                    SGD - Singapore Dollar
                  </option>
                </select>
              </div>

              <div className="register-field register-field-full">
                <label htmlFor="employeeCountRange">
                  Approximate number of employees
                </label>

                <select
                  id="employeeCountRange"
                  value={form.employeeCountRange}
                  onChange={(event) =>
                    updateField(
                      "employeeCountRange",
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    Select employee range
                  </option>
                  <option value="1-10">
                    1–10 employees
                  </option>
                  <option value="11-50">
                    11–50 employees
                  </option>
                  <option value="51-200">
                    51–200 employees
                  </option>
                  <option value="201-500">
                    201–500 employees
                  </option>
                  <option value="501-1000">
                    501–1,000 employees
                  </option>
                  <option value="1000+">
                    More than 1,000 employees
                  </option>
                </select>
              </div>
            </div>

            {/* MODULE SELECTION */}
            <div className="register-section-heading">
              <span className="register-section-icon">
                <CheckCircle2 size={18} />
              </span>

              <div>
                <h3>Select your modules</h3>
                <p>
                  Choose the modules you want to activate.
                </p>
              </div>
            </div>

            <div className="register-module-list">
              {availableModules.map((module) => {
                const selected = selectedModules.includes(
                  module.code
                );

                return (
                  <label
                    key={module.code}
                    className={`register-module-option ${
                      selected ? "selected" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() =>
                        toggleModule(module.code)
                      }
                    />

                    <span className="register-module-check">
                      {selected && (
                        <CheckCircle2 size={17} />
                      )}
                    </span>

                    <span className="register-module-info">
                      <strong>{module.name}</strong>
                      <small>{module.description}</small>
                    </span>

                    <span className="register-module-status available">
                      Available
                    </span>
                  </label>
                );
              })}

              {comingSoonModules.map((module) => (
                <div
                  key={module}
                  className="register-module-option register-module-disabled"
                >
                  <span className="register-module-check disabled-check" />

                  <span className="register-module-info">
                    <strong>{module}</strong>
                    <small>
                      This module is not available yet.
                    </small>
                  </span>

                  <span className="register-module-status coming-soon">
                    Coming Soon
                  </span>
                </div>
              ))}
            </div>

            {/* ADMINISTRATOR ACCOUNT */}
            <div className="register-section-heading">
              <span className="register-section-icon">
                <UserRound size={18} />
              </span>

              <div>
                <h3>Administrator account</h3>
                <p>
                  Create the first administrator for your company.
                </p>
              </div>
            </div>

            <div className="register-form-grid">
              <div className="register-field register-field-full">
                <label htmlFor="adminName">
                  Administrator name *
                </label>

                <div className="register-input-icon">
                  <UserRound size={17} />

                  <input
                    id="adminName"
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="Your full name"
                    maxLength={100}
                    required
                  />
                </div>
              </div>

              <div className="register-field register-field-full">
                <label htmlFor="adminEmail">
                  Administrator email *
                </label>

                <div className="register-input-icon">
                  <Mail size={17} />

                  <input
                    id="adminEmail"
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    placeholder="you@company.com"
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label htmlFor="password">
                  Password *
                </label>

                <div className="register-input-icon">
                  <LockKeyhole size={17} />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    placeholder="At least 8 characters"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              <div className="register-field">
                <label htmlFor="confirmPassword">
                  Confirm password *
                </label>

                <div className="register-input-icon">
                  <LockKeyhole size={17} />

                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    value={form.confirmPassword}
                    onChange={(event) =>
                      updateField(
                        "confirmPassword",
                        event.target.value
                      )
                    }
                    placeholder="Re-enter your password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* TERMS */}
            <p className="register-terms">
              By creating an account, you agree to use NEXORA
              in accordance with your organization's applicable
              policies and terms.
            </p>

            {/* SUBMIT */}
            <button
              type="submit"
              className="register-submit-button"
              disabled={loading}
            >
              {loading ? (
                "Creating your workspace..."
              ) : (
                <>
                  Create company account
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <p className="register-login-prompt">
              Already registered?{" "}
              <Link to="/login">Sign in</Link>
            </p>
          </form>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="register-footer">
        <span>
          © {new Date().getFullYear()} NEXORA. All rights reserved.
        </span>

        <span>Business management, connected.</span>
      </footer>
    </div>
  );
}

export default Register;
