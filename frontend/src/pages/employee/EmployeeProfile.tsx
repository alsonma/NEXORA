
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import "./EmployeePages.css";

interface EmployeeProfileData {
  id: string;
  employeeNumber?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  dateOfJoining?: string;
  employmentStatus?: string;
  status?: string;
  department?: { name?: string } | string | null;
  designation?: { name?: string } | string | null;
  branch?: { name?: string } | string | null;
}

const getRelationName = (
  value: { name?: string } | string | null | undefined
) => {
  if (!value) return "Not available";
  if (typeof value === "string") return value;
  return value.name ?? "Not available";
};

const EmployeeProfile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<EmployeeProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/employees/me");
      setProfile(response.data.data ?? null);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load your employee profile."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const fullName = profile
    ? `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim()
    : "";

  return (
    <div className="employee-page">
      <div className="employee-page-header">
        <div>
          <button
            className="employee-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={18} />
            Dashboard
          </button>

          <h1>My Profile</h1>
          <p>View your personal and employment information.</p>
        </div>

        <button
          className="employee-refresh-button"
          onClick={loadProfile}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="employee-content-card employee-empty-state">
          Loading your profile...
        </div>
      ) : error ? (
        <div className="employee-error">{error}</div>
      ) : !profile ? (
        <div className="employee-empty-state">
          Employee profile not found.
        </div>
      ) : (
        <>
          <div className="employee-profile-banner">
            <div className="employee-profile-avatar">
              <UserRound size={34} />
            </div>

            <div>
              <h2>{fullName || "Employee"}</h2>
              <p>{profile.employeeNumber ?? "Employee ID not available"}</p>
              <span
                className={`employee-status employee-status-${(profile.status ?? "active").toLowerCase()}`}
              >
                {profile.status ?? "Active"}
              </span>
            </div>
          </div>

          <div className="employee-content-card">
            <div className="employee-card-heading">
              <div>
                <h2>Personal Information</h2>
                <p>Your registered contact information</p>
              </div>
            </div>

            <div className="employee-profile-grid">
              <div className="employee-profile-field">
                <Mail />
                <div>
                  <span>Email Address</span>
                  <strong>{profile.email || "Not available"}</strong>
                </div>
              </div>

              <div className="employee-profile-field">
                <Phone />
                <div>
                  <span>Phone Number</span>
                  <strong>{profile.phone || "Not available"}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="employee-content-card">
            <div className="employee-card-heading">
              <div>
                <h2>Employment Information</h2>
                <p>Your current position and company details</p>
              </div>
            </div>

            <div className="employee-profile-grid">
              <div className="employee-profile-field">
                <BriefcaseBusiness />
                <div>
                  <span>Designation</span>
                  <strong>{getRelationName(profile.designation)}</strong>
                </div>
              </div>

              <div className="employee-profile-field">
                <Building2 />
                <div>
                  <span>Department</span>
                  <strong>{getRelationName(profile.department)}</strong>
                </div>
              </div>

              <div className="employee-profile-field">
                <Building2 />
                <div>
                  <span>Branch</span>
                  <strong>{getRelationName(profile.branch)}</strong>
                </div>
              </div>

              <div className="employee-profile-field">
                <CalendarDays />
                <div>
                  <span>Date of Joining</span>
                  <strong>
                    {profile.dateOfJoining
                      ? new Date(profile.dateOfJoining).toLocaleDateString("en-IN")
                      : "Not available"}
                  </strong>
                </div>
              </div>

              <div className="employee-profile-field">
                <BriefcaseBusiness />
                <div>
                  <span>Employment Type</span>
                  <strong>{profile.employmentStatus ?? "Not available"}</strong>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default EmployeeProfile;
