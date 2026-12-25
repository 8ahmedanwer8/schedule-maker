// session.ts
import axios from "axios";

const SESSION_KEY = "schedule_maker_session_id";
const API_URL = process.env.REACT_APP_API_URL ?? "";

export async function ensureSessionId(): Promise<string> {
  const existing = localStorage.getItem(SESSION_KEY);
  if (existing) return existing;

  const res = await axios.post(`${API_URL}/api/usage/session`);
  const sessionId = res.data.sessionId as string;
  localStorage.setItem(SESSION_KEY, sessionId);
  return sessionId;
}

export function getSessionId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}
