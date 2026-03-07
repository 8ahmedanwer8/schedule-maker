import express, { Request, Response } from "express";
import axios from "axios";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import {
  GET_SCHEDULE_PROMPT_NEW,
  USER_INPUT,
  GET_SCHEDULE_PROMPT,
  RESPONSEGPT40,
} from "./prompt";
import { usageLimitMiddleware } from "./middleware/usageLimit";
import usageRoutes from "./routes/usage";
import commentRoutes from "./routes/comments";
import { database } from "./database";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

function isEnvTrue(value?: string): boolean {
  return ["1", "true", "yes", "on"].includes((value ?? "").toLowerCase());
}

const USE_SAMPLE_RESPONSE = isEnvTrue(process.env.USE_SAMPLE_RESPONSE);
const USE_GROQ = !USE_SAMPLE_RESPONSE && isEnvTrue(process.env.USE_GROQ);
const groqApiKey = process.env.GROQ_API_KEY;
const groq = groqApiKey ? new Groq({ apiKey: groqApiKey }) : null;

app.use(
  cors({
    origin: true,
    credentials: true,
    allowedHeaders: ["Content-Type", "x-session-id"],
  })
);
app.use(bodyParser.json());

// Add usage routes
app.use("/api/usage", usageRoutes);
app.use("/api/comments", commentRoutes);

// Health check endpoint
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    mode: USE_SAMPLE_RESPONSE
      ? "sample"
      : USE_GROQ
      ? "groq"
      : "unconfigured",
  });
});

// Route to handle the POST request to ChatGPT with usage limiting
app.post(
  "/api/chat",
  usageLimitMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body;
      console.log("reached");

      const userInput = prompt && prompt.trim() ? prompt : USER_INPUT;
      const fullPrompt = GET_SCHEDULE_PROMPT_NEW + userInput;

      let scheduleData;
      console.log("this is the prompt of user", userInput);
      if (USE_SAMPLE_RESPONSE) {
        scheduleData = JSON.parse(RESPONSEGPT40);
      } else if (USE_GROQ) {
        if (!groq) {
          return res.status(500).json({
            error:
              "GROQ_API_KEY is missing. Set USE_SAMPLE_RESPONSE=true for sample mode.",
          });
        }

        const fullPrompt = GET_SCHEDULE_PROMPT_NEW + userInput;
        console.log("fullPrompt", fullPrompt);
        const response = await groq.chat.completions.create({
          model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
          messages: [{ role: "user", content: fullPrompt }],
          temperature: 1,
          max_completion_tokens: 8192,
          top_p: 1,
          reasoning_effort: "medium",
          stream: true,
          stop: null,
        });
        console.log(response);
        let content = "";
        for await (const chunk of response) {
          content += chunk.choices?.[0]?.delta?.content ?? "";
        }

        // now parse after stream finishes
        const parsed = JSON.parse(content);

        scheduleData = Array.isArray(parsed) ? parsed : parsed.schedule ?? [];
      } else {
        return res.status(500).json({
          error:
            "No backend mode enabled. Set USE_SAMPLE_RESPONSE=true, or USE_GROQ=true with GROQ_API_KEY.",
        });
      }
      const mutatedData = scheduleData.map((classItem: any) => ({
        title: `${classItem.title}`,
        instructors: `${classItem.instructors?.join(", ")}`,
        location: `@${classItem.location}`,
        start: classItem.start,
        end: classItem.end,
      }));
      console.log("mutatedData", mutatedData);
      res.json({
        schedule: mutatedData,
        usage: {
          remainingFree: req.userUsage?.remainingFree ?? 0,
          adCredits: req.userUsage?.adCredits ?? 0,
          usedCredit: req.userUsage?.usedCredit ?? false,
        },
      });
    } catch (error) {
      console.error("Error in /api/chat:", error);

      // Refund only if we successfully consumed earlier
      if (req.usageConsumed && req.userIdentifier) {
        await database.refundUsage(
          req.userIdentifier,
          req.userUsage?.usedCredit ?? false
        );
      }

      res.status(500).json({ error: "Error fetching data from provider" });
    }
  }
);

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
