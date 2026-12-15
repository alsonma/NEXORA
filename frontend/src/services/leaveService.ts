
import axios from "axios";

const API_URL = "http://localhost:5000/api/leaves";

// Update this key if your authentication token uses a different name.
const getAuthHeaders = () => {
  const token = sessionStorage.getItem("accessToken");

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };
};

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  paid: boolean;
  daysPerYear: number;
  carryForward: boolean;
  status: string;
}

export interface LeaveBalance {
  id: string;
  year: number;
  allocatedDays: number;
  usedDays: number;
  remainingDays: number;
  leaveType: LeaveType;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: string;
  reviewedAt?: string | null;
  reviewRemarks?: string | null;
  leaveType?: LeaveType;
  employee?: {
    id: string;
    employeeNumber?: string;
    firstName: string;
    lastName: string;
  };
}

export interface CreateLeaveRequest {
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface CreateLeaveType {
  name: string;
  code: string;
  description?: string;
  paid: boolean;
  daysPerYear: number;
  carryForward: boolean;
}

export interface AllocateLeaveBalance {
  employeeId: string;
  leaveTypeId: string;
  year: number;
  allocatedDays: number;
}

// Employee: Get own leave balances
export const getMyLeaveBalances = async () => {
  const response = await axios.get(
    `${API_URL}/me/balances`,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Employee: Get own leave requests
export const getMyLeaveRequests = async () => {
  const response = await axios.get(
    `${API_URL}/me/requests`,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Employee: Apply for leave
export const applyForLeave = async (data: CreateLeaveRequest) => {
  const response = await axios.post(
    `${API_URL}/apply`,
    data,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Employee: Cancel own leave request
export const cancelLeaveRequest = async (id: string) => {
  const response = await axios.patch(
    `${API_URL}/${id}/cancel`,
    {},
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Get all leave requests
export const getAllLeaveRequests = async () => {
  const response = await axios.get(
    API_URL,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Review leave request
export const reviewLeaveRequest = async (
  id: string,
  decision: "APPROVED" | "REJECTED",
  remarks?: string
) => {
  const response = await axios.patch(
    `${API_URL}/${id}/review`,
    { decision, remarks },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Get leave types
export const getLeaveTypes = async () => {
  const response = await axios.get(
    `${API_URL}/types`,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Create leave type
export const createLeaveType = async (data: CreateLeaveType) => {
  const response = await axios.post(
    `${API_URL}/types`,
    data,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Update leave type
export const updateLeaveType = async (
  id: string,
  data: Partial<CreateLeaveType>
) => {
  const response = await axios.patch(
    `${API_URL}/types/${id}`,
    data,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Deactivate leave type
export const deactivateLeaveType = async (id: string) => {
  const response = await axios.patch(
    `${API_URL}/types/${id}/deactivate`,
    {},
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// HR: Allocate employee leave balance
export const allocateLeaveBalance = async (
  data: AllocateLeaveBalance
) => {
  const response = await axios.post(
    `${API_URL}/balances/allocate`,
    data,
    { headers: getAuthHeaders() }
  );

  return response.data;
};
