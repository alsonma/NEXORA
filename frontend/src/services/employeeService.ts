
import axios from "axios";

const API_URL = "http://localhost:5000/api/employees";

const getHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
  "Content-Type": "application/json"
});

export interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  status: "active" | "inactive";
}

export interface EmployeeListResponse {
  success: boolean;
  message: string;
  data: Employee[];
  pagination: {
    currentPage: number;
    limit: number;
    totalEmployees: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export const getEmployees = async (): Promise<EmployeeListResponse> => {
  const response = await axios.get(API_URL, {
    headers: getHeaders(),
    params: {
      page: 1,
      limit: 100
    }
  });

  return response.data;
};
