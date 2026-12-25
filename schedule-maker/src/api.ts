import axios from "axios";
import { getSessionId } from "./session";

const API_URL = process.env.REACT_APP_API_URL ?? "";

export const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const sid = getSessionId();
  if (sid) {
    config.headers = config.headers ?? {};
    config.headers["x-session-id"] = sid;
  }
  return config;
});
