
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Coffee,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import "./EmployeePages.css";

interface AttendanceRecord {
  id: string;
  dateKey: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  workedMinutes: number;
  totalBreakMinutes: number;
  lateByMinutes: number;
  status: string;
  breaks?: {
    id: string;
    startedAt: string;
    endedAt: string | null;
  }[];
}

const getDateKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

const formatTime = (value: string | null) => {
  if (!value) return "--";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
};

const formatDuration = (minutes: number) => {
  if (!minutes) return "0h 0m";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
};

const formatDate = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const EmployeeAttendance = () => {
  const navigate = useNavigate();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttendance = async () => {
    try {
      setLoading(true);
      setError("");

      const today = getDateKey(new Date());
      const startDate = new Date(`${today}T00:00:00+05:30`);
      startDate.setDate(startDate.getDate() - 29);

      const from = getDateKey(startDate);

      const response = await api.get("/attendance/me", {
        params: { from, to: today },
      });

      setRecords(response.data.data ?? []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load your attendance records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, []);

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

          <h1>My Attendance</h1>
          <p>View your attendance records for the last 30 days.</p>
        </div>

        <button
          className="employee-refresh-button"
          onClick={loadAttendance}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="employee-stats-grid">
        <div className="employee-stat-card">
          <CalendarDays />
          <div>
            <span>Total Records</span>
            <h2>{records.length}</h2>
          </div>
        </div>

        <div className="employee-stat-card">
          <Clock />
          <div>
            <span>Present</span>
            <h2>
              {records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length}
            </h2>
          </div>
        </div>

        <div className="employee-stat-card">
          <Coffee />
          <div>
            <span>Half Days</span>
            <h2>
              {records.filter((r) => r.status === "HALF_DAY").length}
            </h2>
          </div>
        </div>
      </div>

      <div className="employee-content-card">
        <div className="employee-card-heading">
          <div>
            <h2>Attendance History</h2>
            <p>Your attendance activity and working hours</p>
          </div>
        </div>

        {loading ? (
          <div className="employee-empty-state">Loading attendance...</div>
        ) : error ? (
          <div className="employee-error">{error}</div>
        ) : records.length === 0 ? (
          <div className="employee-empty-state">
            No attendance records found for the last 30 days.
          </div>
        ) : (
          <div className="employee-table-wrapper">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Break</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{formatDate(record.dateKey)}</td>
                    <td>{formatTime(record.checkInAt)}</td>
                    <td>{formatTime(record.checkOutAt)}</td>
                    <td>{formatDuration(record.totalBreakMinutes)}</td>
                    <td>
                      {record.checkInAt && !record.checkOutAt
                        ? "In progress"
                        : formatDuration(record.workedMinutes)}
                    </td>
                    <td>
                      <span
                        className={`employee-status employee-status-${record.status.toLowerCase()}`}
                      >
                        {record.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeAttendance;
