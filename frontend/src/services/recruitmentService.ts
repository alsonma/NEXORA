
import axios from "axios";

const API_URL = "http://localhost:5000/api/recruitment";

const getHeaders = () => {
  const token = sessionStorage.getItem("accessToken");

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };
};

// ================================
// INTERFACES
// ================================

export interface JobOpening {
  id: string;
  title: string;
  code: string;
  description?: string | null;
  requirements?: string | null;
  departmentId?: string | null;
  employmentType?: string | null;
  vacancies: number;
  location?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  status: "DRAFT" | "OPEN" | "ON_HOLD" | "CLOSED";
  openingDate?: string | null;
  closingDate?: string | null;
  applications?: { id: string; status: string }[];
  createdAt: string;
}

export interface JobOpeningListResponse {
  data: JobOpening[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  source?: string | null;
  currentCompany?: string | null;
  currentPosition?: string | null;
}


export interface CandidateListResponse {
  data: Candidate[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}


export interface JobApplication {
  id: string;
  candidateId: string;
  jobOpeningId: string;
  status: string;
  appliedAt: string;
  notes?: string | null;
  candidate: Candidate;
  jobOpening: JobOpening;
}


export interface Interview {
  id: string;
  applicationId: string;
  interviewerEmployeeId?: string | null;
  scheduledAt: string;
  durationMinutes?: number | null;
  interviewType?: string | null;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  feedback?: string | null;
  rating?: number | null;
  location?: string | null;
  meetingLink?: string | null;

  application: JobApplication;

  interviewer?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeNumber: string;
  } | null;
}


export interface JobOffer {
  id: string;
  applicationId: string;
  proposedSalary: number | string;
  currency: string;
  offerDate?: string | null;
  joiningDate?: string | null;
  expiryDate?: string | null;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  remarks?: string | null;
  application?: JobApplication;
}

// ================================
// INPUT TYPES
// ================================

export interface CreateJobOpeningInput {
  title: string;
  code: string;
  description?: string;
  requirements?: string;
  departmentId?: string;
  employmentType?: string;
  vacancies: number;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  openingDate?: string;
  closingDate?: string;
}

export interface CreateCandidateInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  source?: string;
  currentCompany?: string;
  currentPosition?: string;
  resumeStorageKey?: string;
}

export interface CreateApplicationInput {
  candidateId: string;
  jobOpeningId: string;
  notes?: string;
}


export interface CreateInterviewInput {
  applicationId: string;
  interviewerEmployeeId?: string | null;
  scheduledAt: string;
  durationMinutes?: number | null;
  interviewType?: string | null;
  location?: string | null;
  meetingLink?: string | null;
}

export interface UpdateInterviewInput {
  interviewerEmployeeId?: string | null;
  scheduledAt?: string;
  durationMinutes?: number | null;
  interviewType?: string | null;
  location?: string | null;
  meetingLink?: string | null;
  status?: Interview["status"];
  feedback?: string | null;
  rating?: number | null;
}

// ================================
// COMMON REQUEST HANDLER
// ================================

const request = async <T>(
  promise: Promise<{ data: { data: T } }>
): Promise<T> => {
  const response = await promise;
  return response.data.data;
};

// ================================
// JOB OPENINGS
// ================================

export const getJobOpenings = async (filters?: {
  status?: JobOpening["status"];
  search?: string;
  page?: number;
  limit?: number;
}): Promise<JobOpeningListResponse> => {
  const response = await axios.get(`${API_URL}/jobs`, {
    headers: getHeaders(),
    params: filters,
  });

  return response.data;
};

export const createJobOpening = (data: CreateJobOpeningInput) =>
  request<JobOpening>(
    axios.post(`${API_URL}/jobs`, data, {
      headers: getHeaders()
    })
  );

export const updateJobOpening = (
  id: string,
  data: Partial<CreateJobOpeningInput> & {
    status?: JobOpening["status"];
  }
) =>
  request<JobOpening>(
    axios.put(`${API_URL}/jobs/${id}`, data, {
      headers: getHeaders()
    })
  );

export const getJobOpeningById = (id: string) =>
  request<JobOpening>(
    axios.get(`${API_URL}/jobs/${id}`, {
      headers: getHeaders()
    })
  );

export const deleteJobOpening = (id: string) =>
  axios.delete(`${API_URL}/jobs/${id}`, {
    headers: getHeaders()
  });

// ================================
// CANDIDATES
// ================================


export const getCandidates = (filters?: {
  search?: string;
  page?: number;
  limit?: number;
}): Promise<CandidateListResponse> =>
  axios
    .get(`${API_URL}/candidates`, {
      headers: getHeaders(),
      params: filters
    })
    .then((response) => response.data);


export const createCandidate = (data: CreateCandidateInput) =>
  request<Candidate>(
    axios.post(`${API_URL}/candidates`, data, {
      headers: getHeaders()
    })
  );

// ================================
// APPLICATIONS
// ================================

export const getApplications = (filters?: {
  status?: string;
  jobOpeningId?: string;
}) =>
  request<JobApplication[]>(
    axios.get(`${API_URL}/applications`, {
      headers: getHeaders(),
      params: filters
    })
  );

export const createApplication = (data: CreateApplicationInput) =>
  request<JobApplication>(
    axios.post(`${API_URL}/applications`, data, {
      headers: getHeaders()
    })
  );

export const updateApplicationStatus = (
  id: string,
  data: {
    status: string;
    notes?: string;
  }
) =>
  request<JobApplication>(
    axios.patch(`${API_URL}/applications/${id}/status`, data, {
      headers: getHeaders()
    })
  );

// ================================
// INTERVIEWS
// ================================


// ================================
// INTERVIEWS
// ================================

export const getInterviews = () =>
  request<Interview[]>(
    axios.get(`${API_URL}/interviews`, {
      headers: getHeaders()
    })
  );

export const createInterview = (data: CreateInterviewInput) =>
  request<Interview>(
    axios.post(`${API_URL}/interviews`, data, {
      headers: getHeaders()
    })
  );

export const updateInterview = (
  id: string,
  data: UpdateInterviewInput
) =>
  request<Interview>(
    axios.put(`${API_URL}/interviews/${id}`, data, {
      headers: getHeaders()
    })
  );

export const deleteInterview = (id: string) =>
  axios.delete(`${API_URL}/interviews/${id}`, {
    headers: getHeaders()
  });

// ================================
// JOB OFFERS
// ================================

export const getJobOffers = () =>
  request<JobOffer[]>(
    axios.get(`${API_URL}/offers`, {
      headers: getHeaders()
    })
  );

export const createJobOffer = (data: {
  applicationId: string;
  proposedSalary: number;
  currency?: string;
  offerDate?: string;
  joiningDate?: string;
  expiryDate?: string;
  remarks?: string;
}) =>
  request<JobOffer>(
    axios.post(`${API_URL}/offers`, data, {
      headers: getHeaders()
    })
  );

export const updateJobOffer = (
  id: string,
  data: {
    proposedSalary?: number;
    currency?: string;
    status?: "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED";
    joiningDate?: string;
    expiryDate?: string;
    remarks?: string;
  }
) =>
  request<JobOffer>(
    axios.patch(`${API_URL}/offers/${id}`, data, {
      headers: getHeaders()
    })
  );
  export const deleteJobOffer = (id: string) =>
  axios.delete(`${API_URL}/offers/${id}`, {
    headers: getHeaders()
  });

