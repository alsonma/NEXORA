
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    Save,
    LoaderCircle,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";

import api from "../../services/api";
import "./CompanyProfile.css";

type BusinessType = "Manufacturing" | "Trading" | "Services" | "Retail";

type CompanyProfileData = {
    id?: string;
    name: string;
    businessType: BusinessType;
    industry: string;
    registrationNumber: string;
    taxId: string;
    companyEmail: string;
    companyPhone: string;
    website: string;
    description: string;
    logoUrl: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    timezone: string;
    currency: string;
    employeeCountRange: string;
    status?: string;
};

const initialForm: CompanyProfileData = {
    name: "",
    businessType: "Services",
    industry: "",
    registrationNumber: "",
    taxId: "",
    companyEmail: "",
    companyPhone: "",
    website: "",
    description: "",
    logoUrl: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
    timezone: "Asia/Kolkata",
    currency: "INR",
    employeeCountRange: "",
};

function CompanyProfile() {
    const navigate = useNavigate();

    const [form, setForm] = useState<CompanyProfileData>(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const fetchCompanyProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(
                    "/platform/tenants/my-profile"
                );

                const profile =
                    response.data?.data ??
                    response.data?.tenant ??
                    response.data;

                if (!profile || !profile.id) {
                    throw new Error("Company profile data was not found.");
                }

                setForm({
                    name: profile.name ?? "",
                    businessType: profile.businessType ?? "Services",
                    industry: profile.industry ?? "",
                    registrationNumber: profile.registrationNumber ?? "",
                    taxId: profile.taxId ?? "",
                    companyEmail: profile.companyEmail ?? "",
                    companyPhone: profile.companyPhone ?? "",
                    website: profile.website ?? "",
                    description: profile.description ?? "",
                    logoUrl: profile.logoUrl ?? "",
                    addressLine1: profile.addressLine1 ?? "",
                    addressLine2: profile.addressLine2 ?? "",
                    city: profile.city ?? "",
                    state: profile.state ?? "",
                    postalCode: profile.postalCode ?? "",
                    country: profile.country ?? "",
                    timezone: profile.timezone ?? "Asia/Kolkata",
                    currency: profile.currency ?? "INR",
                    employeeCountRange: profile.employeeCountRange ?? "",
                    id: profile.id,
                    status: profile.status,
                });
            } catch (err: any) {
                console.error("Failed to load company profile:", err);

                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load company profile."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchCompanyProfile();
    }, []);

    const handleChange = (
        event: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setSuccess("");
        setError("");
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                name: form.name.trim(),
                businessType: form.businessType,
                industry: form.industry,
                registrationNumber: form.registrationNumber,
                taxId: form.taxId,
                companyEmail: form.companyEmail,
                companyPhone: form.companyPhone,
                website: form.website,
                description: form.description,
                logoUrl: form.logoUrl,
                addressLine1: form.addressLine1,
                addressLine2: form.addressLine2,
                city: form.city,
                state: form.state,
                postalCode: form.postalCode,
                country: form.country,
                timezone: form.timezone,
                currency: form.currency,
                employeeCountRange: form.employeeCountRange,
            };

            const response = await api.patch(
                "/platform/tenants/my-profile",
                payload
            );

            const updatedProfile =
                response.data?.data ??
                response.data?.tenant ??
                response.data;

            if (updatedProfile && updatedProfile.name) {
                setForm((previous) => ({
                    ...previous,
                    ...updatedProfile,
                }));
            }

            setSuccess("Company profile updated successfully.");
        } catch (err: any) {
            console.error("Failed to update company profile:", err);

            setError(
                err.response?.data?.message ||
                "Failed to update company profile. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="company-profile-loading">
                <LoaderCircle className="loading-spinner" size={32} />
                <p>Loading company profile...</p>
            </div>
        );
    }

    return (
        <div className="company-profile-page">

            <header className="company-profile-header">
                <button
                    type="button"
                    className="back-button"
                    onClick={() => navigate("/dashboard")}
                >
                    <ArrowLeft size={18} />
                    Back to Dashboard
                </button>

                <div className="company-profile-heading">
                    <div className="company-heading-icon">
                        <Building2 size={25} />
                    </div>

                    <div>
                        <h1>Company Profile</h1>
                        <p>Manage your organization information and settings.</p>
                    </div>
                </div>
            </header>

            <form
                className="company-profile-form"
                onSubmit={handleSubmit}
            >

                {error && (
                    <div className="profile-message error-message">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                {success && (
                    <div className="profile-message success-message">
                        <CheckCircle2 size={18} />
                        {success}
                    </div>
                )}

                {/* Company information */}
                <section className="profile-section">

                    <div className="profile-section-heading">
                        <h2>Company Information</h2>
                        <p>Basic information about your organization.</p>
                    </div>

                    <div className="profile-form-grid">

                        <div className="profile-field">
                            <label htmlFor="name">Company Name *</label>
                            <input
                                id="name"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                required
                                minLength={3}
                                maxLength={100}
                                placeholder="Enter company name"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="businessType">Business Type *</label>
                            <select
                                id="businessType"
                                name="businessType"
                                value={form.businessType}
                                onChange={handleChange}
                                required
                            >
                                <option value="Manufacturing">Manufacturing</option>
                                <option value="Trading">Trading</option>
                                <option value="Services">Services</option>
                                <option value="Retail">Retail</option>
                            </select>
                        </div>

                        <div className="profile-field">
                            <label htmlFor="industry">Industry</label>
                            <input
                                id="industry"
                                name="industry"
                                value={form.industry}
                                onChange={handleChange}
                                placeholder="Enter industry"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="employeeCountRange">
                                Employee Count
                            </label>
                            <input
                                id="employeeCountRange"
                                name="employeeCountRange"
                                value={form.employeeCountRange}
                                onChange={handleChange}
                                placeholder="e.g. 1-50"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="registrationNumber">
                                Registration Number
                            </label>
                            <input
                                id="registrationNumber"
                                name="registrationNumber"
                                value={form.registrationNumber}
                                onChange={handleChange}
                                placeholder="Enter registration number"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="taxId">Tax ID</label>
                            <input
                                id="taxId"
                                name="taxId"
                                value={form.taxId}
                                onChange={handleChange}
                                placeholder="Enter tax ID"
                            />
                        </div>

                        <div className="profile-field full-width">
                            <label htmlFor="description">Company Description</label>
                            <textarea
                                id="description"
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                rows={4}
                                maxLength={1000}
                                placeholder="Describe your organization..."
                            />
                        </div>

                        <div className="profile-field full-width">
                            <label htmlFor="logoUrl">Company Logo URL</label>
                            <input
                                id="logoUrl"
                                name="logoUrl"
                                type="url"
                                value={form.logoUrl}
                                onChange={handleChange}
                                placeholder="https://example.com/logo.png"
                            />
                        </div>

                    </div>
                </section>

                {/* Contact information */}
                <section className="profile-section">

                    <div className="profile-section-heading">
                        <h2>Contact Information</h2>
                        <p>Company contact details.</p>
                    </div>

                    <div className="profile-form-grid">

                        <div className="profile-field">
                            <label htmlFor="companyEmail">Company Email</label>
                            <input
                                id="companyEmail"
                                name="companyEmail"
                                type="email"
                                value={form.companyEmail}
                                onChange={handleChange}
                                placeholder="company@example.com"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="companyPhone">Company Phone</label>
                            <input
                                id="companyPhone"
                                name="companyPhone"
                                value={form.companyPhone}
                                onChange={handleChange}
                                placeholder="Enter phone number"
                            />
                        </div>

                        <div className="profile-field full-width">
                            <label htmlFor="website">Website</label>
                            <input
                                id="website"
                                name="website"
                                type="url"
                                value={form.website}
                                onChange={handleChange}
                                placeholder="https://www.example.com"
                            />
                        </div>

                    </div>
                </section>

                {/* Address */}
                <section className="profile-section">

                    <div className="profile-section-heading">
                        <h2>Registered Address</h2>
                        <p>Official address of your organization.</p>
                    </div>

                    <div className="profile-form-grid">

                        <div className="profile-field full-width">
                            <label htmlFor="addressLine1">Address Line 1</label>
                            <input
                                id="addressLine1"
                                name="addressLine1"
                                value={form.addressLine1}
                                onChange={handleChange}
                                placeholder="Street address"
                            />
                        </div>

                        <div className="profile-field full-width">
                            <label htmlFor="addressLine2">Address Line 2</label>
                            <input
                                id="addressLine2"
                                name="addressLine2"
                                value={form.addressLine2}
                                onChange={handleChange}
                                placeholder="Apartment, suite, building, etc."
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="city">City</label>
                            <input
                                id="city"
                                name="city"
                                value={form.city}
                                onChange={handleChange}
                                placeholder="City"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="state">State</label>
                            <input
                                id="state"
                                name="state"
                                value={form.state}
                                onChange={handleChange}
                                placeholder="State"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="postalCode">Postal Code</label>
                            <input
                                id="postalCode"
                                name="postalCode"
                                value={form.postalCode}
                                onChange={handleChange}
                                placeholder="Postal code"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="country">Country</label>
                            <input
                                id="country"
                                name="country"
                                value={form.country}
                                onChange={handleChange}
                                placeholder="Country"
                            />
                        </div>

                    </div>
                </section>

                {/* Regional settings */}
                <section className="profile-section">

                    <div className="profile-section-heading">
                        <h2>Regional Settings</h2>
                        <p>Default regional settings for your organization.</p>
                    </div>

                    <div className="profile-form-grid">

                        <div className="profile-field">
                            <label htmlFor="timezone">Timezone</label>
                            <input
                                id="timezone"
                                name="timezone"
                                value={form.timezone}
                                onChange={handleChange}
                                placeholder="Asia/Kolkata"
                            />
                        </div>

                        <div className="profile-field">
                            <label htmlFor="currency">Currency</label>
                            <input
                                id="currency"
                                name="currency"
                                value={form.currency}
                                onChange={handleChange}
                                maxLength={3}
                                placeholder="INR"
                            />
                        </div>

                    </div>
                </section>

                <div className="profile-form-footer">
                    <button
                        type="button"
                        className="cancel-button"
                        onClick={() => navigate("/dashboard")}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-profile-button"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <LoaderCircle className="loading-spinner" size={18} />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save size={18} />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>

            </form>
        </div>
    );
}

export default CompanyProfile;
