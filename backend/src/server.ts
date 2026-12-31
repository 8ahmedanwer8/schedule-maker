import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import OpenAI from "openai";
import {
  GET_SCHEDULE_PROMPT_NEW,
  USER_INPUT,
  RESPONSEGPT40,
} from "./prompt";
import { usageLimitMiddleware } from "./middleware/usageLimit";
import usageRoutes from "./routes/usage";
import commentRoutes from "./routes/comments";
import { database } from "./database";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.disable("x-powered-by");

const trustProxyHops = parseInt(process.env.TRUST_PROXY_HOPS || "2", 10);
app.set("trust proxy", Number.isNaN(trustProxyHops) ? 2 : trustProxyHops);

function isEnvTrue(value?: string): boolean {
  return ["1", "true", "yes", "on"].includes((value ?? "").toLowerCase());
}

const USE_SAMPLE_RESPONSE = isEnvTrue(process.env.USE_SAMPLE_RESPONSE);
const ENABLE_USAGE_LIMITS = isEnvTrue(process.env.ENABLE_USAGE_LIMITS);
const openRouterApiKey = process.env.OPENROUTER_API_KEY;
const openRouterModel =
  process.env.OPENROUTER_MODEL || "deepseek/deepseek-v4-flash";

const openRouter = openRouterApiKey
  ? new OpenAI({
      apiKey: openRouterApiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": process.env.APP_URL || "https://classnap.com",
        "X-Title": "Classnap",
      },
    })
  : null;

const MAX_PROMPT_CHARS =
  parseInt(process.env.MAX_PROMPT_CHARS || "10000", 10) || 10000;

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const defaultDevOrigins =
  process.env.NODE_ENV === "production"
    ? []
    : ["http://localhost:3000", "http://127.0.0.1:3000"];

const corsOriginSet = new Set([...allowedOrigins, ...defaultDevOrigins]);

const chatRateLimiter = rateLimit({
  windowMs:
    parseInt(process.env.RATE_LIMIT_WINDOW_MS || "", 10) || 60 * 60 * 1000,
  limit: parseInt(process.env.RATE_LIMIT_CHAT_MAX || "", 10) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error:
      "Too many schedule generations from your IP. Please try again later.",
  },
});

const commentRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: parseInt(process.env.RATE_LIMIT_COMMENTS_MAX || "", 10) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many comment requests. Please try again later.",
  },
});

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
  message: {
    error: "Too many requests. Please slow down.",
  },
});

// Optional usage limiting (parked unless ENABLE_USAGE_LIMITS=true)
const maybeUsageLimit = (req: Request, res: Response, next: NextFunction) => {
  if (!ENABLE_USAGE_LIMITS) return next();
  return usageLimitMiddleware(req, res, next);
};

function extractJson(raw: string): any {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const objStart = candidate.indexOf("{");
    const objEnd = candidate.lastIndexOf("}");
    if (objStart !== -1 && objEnd > objStart) {
      return JSON.parse(candidate.slice(objStart, objEnd + 1));
    }
    const arrStart = candidate.indexOf("[");
    const arrEnd = candidate.lastIndexOf("]");
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(candidate.slice(arrStart, arrEnd + 1));
    }
    throw new Error("Could not parse JSON from model response");
  }
}

function normalizeInstructors(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((v) => String(v ?? "").trim())
      .filter(
        (v) =>
          v &&
          v.toLowerCase() !== "null" &&
          v.toLowerCase() !== "undefined"
      );
  }
  if (typeof val === "string") {
    const s = val.trim();
    if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined") {
      return [];
    }
    return s
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeLocation(val: unknown): string {
  if (Array.isArray(val)) {
    return val
      .map((v) => String(v ?? "").trim())
      .filter((v) => v && v.toLowerCase() !== "null")
      .join(" / ");
  }
  if (typeof val === "string") {
    const s = val.trim();
    if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined") {
      return "";
    }
    return s;
  }
  return "";
}

type CleanedEvent = {
  title: string;
  instructors: string[];
  location: string;
  start: string;
  end: string;
};

// Merge duplicate rows for the exact same class + start + end (e.g. multi-room labs)
function mergeDuplicateMeetings(items: CleanedEvent[]): CleanedEvent[] {
  const byKey = new Map<string, CleanedEvent>();

  for (const item of items) {
    const key = [
      item.title.toLowerCase().replace(/\s+/g, " "),
      item.start.toLowerCase().replace(/\s+/g, " "),
      item.end.toLowerCase().replace(/\s+/g, " "),
    ].join("|");

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...item, instructors: [...item.instructors] });
      continue;
    }

    if (item.location) {
      const existingLocs = existing.location
        ? existing.location.split(" / ").map((s) => s.trim())
        : [];
      if (
        !existingLocs.some(
          (l) => l.toLowerCase() === item.location.toLowerCase()
        )
      ) {
        existingLocs.push(item.location);
        existing.location = existingLocs.join(" / ");
      }
    }

    for (const inst of item.instructors) {
      if (
        !existing.instructors.some(
          (i) => i.toLowerCase() === inst.toLowerCase()
        )
      ) {
        existing.instructors.push(inst);
      }
    }
  }

  return Array.from(byKey.values());
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests without an Origin header
      if (!origin) return callback(null, true);
      if (corsOriginSet.has(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "x-session-id", "x-admin-key"],
  })
);
app.use(express.json({ limit: "100kb" }));
app.use("/api", apiRateLimiter);

// Routes
app.use("/api/usage", usageRoutes);
app.use("/api/comments", (req, res, next) => {
  if (req.method === "POST") return commentRateLimiter(req, res, next);
  return next();
}, commentRoutes);

// Health check endpoint
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    mode: USE_SAMPLE_RESPONSE
      ? "sample"
      : openRouter
      ? `openrouter:${openRouterModel}`
      : "unconfigured",
  });
});

// Parse natural-language or portal schedule text into structured weekly events
app.post(
  "/api/chat",
  chatRateLimiter,
  maybeUsageLimit,
  async (req: Request, res: Response) => {
  const startedAt = Date.now();
  const { prompt } = req.body;
  const userInput =
    typeof prompt === "string" && prompt.trim() ? prompt.trim() : USER_INPUT;
  const activeModel = USE_SAMPLE_RESPONSE ? "sample" : openRouterModel;

  try {
    if (userInput.length > MAX_PROMPT_CHARS) {
      if (req.usageConsumed && req.userIdentifier) {
        await database.refundUsage(
          req.userIdentifier,
          req.userUsage?.usedCredit ?? false
        );
      }
      return res.status(400).json({
        error: `Input is too long (max ${MAX_PROMPT_CHARS} characters). Please paste just your class schedule.`,
      });
    }

    let scheduleData: any[] = [];

    if (USE_SAMPLE_RESPONSE) {
      scheduleData = JSON.parse(RESPONSEGPT40);
    } else if (openRouter) {
      const completion = await openRouter.chat.completions.create({
        model: openRouterModel,
        messages: [
          {
            role: "system",
            content:
              "You are a precise university schedule parser. Return strictly valid JSON matching the requested schema with no extra commentary.",
          },
          {
            role: "user",
            content: GET_SCHEDULE_PROMPT_NEW + userInput,
          },
        ],
        temperature: 0,
        max_tokens: 8192,
        response_format: { type: "json_object" },
        reasoning: { enabled: false },
      } as any);

      const choice = completion.choices?.[0];
      const content = choice?.message?.content ?? "";
      if (!content.trim()) {
        console.error(
          "Empty OpenRouter choice:",
          JSON.stringify({ finish_reason: choice?.finish_reason, usage: completion.usage })
        );
        throw new Error("Empty response from OpenRouter");
      }

      const parsed = extractJson(content);
      scheduleData = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.schedule)
        ? parsed.schedule
        : [];
    } else {
      return res.status(500).json({
        error:
          "No backend mode enabled. Set USE_SAMPLE_RESPONSE=true or provide OPENROUTER_API_KEY.",
      });
    }

    const cleanedSchedule = mergeDuplicateMeetings(
      scheduleData
        .filter((item: any) => item && item.title && item.start && item.end)
        .map((item: any) => ({
          title: String(item.title).trim(),
          instructors: normalizeInstructors(item.instructors),
          location: normalizeLocation(item.location),
          start: String(item.start).trim(),
          end: String(item.end).trim(),
        }))
    );

    const latencyMs = Date.now() - startedAt;

    res.json({
      schedule: cleanedSchedule,
      ...(ENABLE_USAGE_LIMITS
        ? {
            usage: {
              remainingFree: req.userUsage?.remainingFree ?? 0,
              adCredits: req.userUsage?.adCredits ?? 0,
              usedCredit: req.userUsage?.usedCredit ?? false,
            },
          }
        : {}),
    });

    // Fire-and-forget prompt/output logging after response is sent (0ms added latency)
    if (!USE_SAMPLE_RESPONSE) {
      void database.logGeneration({
        prompt: userInput,
        model: activeModel,
        responseJson: JSON.stringify(cleanedSchedule),
        eventCount: cleanedSchedule.length,
        latencyMs,
        status: "success",
      });
    }
  } catch (error: any) {
    console.error("Error in /api/chat:", error);

    if (req.usageConsumed && req.userIdentifier) {
      await database.refundUsage(
        req.userIdentifier,
        req.userUsage?.usedCredit ?? false
      );
    }

    const providerStatus = error?.status ?? error?.response?.status;
    const isQuotaOrRateLimit =
      providerStatus === 402 || providerStatus === 429;

    const userMessage = isQuotaOrRateLimit
      ? "The server is taking a quick breather - please try again later! You can still add or edit classes manually."
      : "Error generating schedule. Please try again in a moment.";

    res.status(isQuotaOrRateLimit ? 503 : 500).json({ error: userMessage });

    // Non-blocking error log for debugging/evals
    if (!USE_SAMPLE_RESPONSE) {
      void database.logGeneration({
        prompt: userInput,
        model: activeModel,
        latencyMs: Date.now() - startedAt,
        status: "error",
        errorMessage: String(error?.message ?? "Unknown error").slice(0, 500),
      });
    }
  }
});

app.listen(port, () => {
  console.log(
    `Classnap backend running on http://localhost:${port} (mode: ${
      USE_SAMPLE_RESPONSE
        ? "sample"
        : openRouter
        ? `openrouter/${openRouterModel}`
        : "unconfigured"
    }, usageLimits: ${ENABLE_USAGE_LIMITS ? "on" : "parked"})`
  );
});
