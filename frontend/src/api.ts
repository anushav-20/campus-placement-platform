import axios from "axios";

export const api = axios.create({ baseURL: "http://localhost:4000/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface JobRequirement {
  id: number;
  title: string;
  company_name: string;
  min_cgpa: number;
  max_backlogs: number;
  eligible_branches: string[];
  ctc_lpa: number | null;
  drive_date: string | null;
}

export interface Application {
  id: number;
  title: string;
  company_name: string;
  status: string;
  applied_at: string;
}
