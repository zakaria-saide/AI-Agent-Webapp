import { z } from "zod";
import { tool } from "ai";
import fs from "fs/promises";
import path from "path";

// 1. Fetch My Grades (Student Notes Analyst)
export const fetchMyGrades = tool({
  description:
    "Fetches the detailed transcript, grades, and coefficients for the currently logged-in Moroccan baccalaureate student. Use this whenever you need to evaluate their academic standing or eligibility.",
  parameters: z.object({
    reason: z
      .string()
      .optional()
      .describe("Optional justification for fetching the user's grades. You can leave this blank."),
  }),
  execute: async (args) => {
    try {
      const filePath = path.join(process.cwd(), "data", "session.json");
      const raw = await fs.readFile(filePath, "utf-8");
      return JSON.parse(raw);
    } catch (error) {
      console.error("Tool execution failed (fetchMyGrades):", error);
      return {
        error: "Failed to fetch student grades. Data unavailable.",
      };
    }
  },
});

// 2. Generate Roadmap Stub (Roadmap Architect)
export const generateRoadmap = tool({
  description:
    "Generates a structured JSON roadmap based on user's selected track and goal. Use this when the user asks how to get to a specific career or school.",
  parameters: z.object({
    goal: z
      .string()
      .describe(
        "The ultimate goal of the student (e.g. 'Software Engineering', 'Medicine')"
      ),
    level: z
      .string()
      .describe("The student's current academic level (e.g. 'Bac', 'Bac+2')"),
  }),
  execute: async (args) => {
    const goal = args?.goal || "Unknown Goal";
    const level = args?.level || "Unknown Level";
    // Stub implementation for now until fully fleshed out
    return {
      success: true,
      roadmapData: {
        goal,
        level,
        steps: [`Step 1 to reach ${goal}`],
      },
    };
  },
});

// 3. Get Student Profile Stub (Massar Analyst)
export const getStudentProfile = tool({
  description:
    "Fetches basic profile information, preferred paths, or metadata regarding the student's background.",
  parameters: z.object({
    userId: z
      .string()
      .describe("The ID of the user to fetch the profile for"),
  }),
  execute: async (args) => {
    const userId = args?.userId || "Current User";
    // Stub implementation
    return {
      success: true,
      profile: {
        userId,
        region: "Casablanca-Settat",
        bacType: "Sciences Maths A",
      },
    };
  },
});

// 4. Search Web Stub (Live Researcher)
export const searchWeb = tool({
  description:
    "Searches the live web for official thresholds (seuils), admission dates, and requirements.",
  parameters: z.object({
    query: z.string().describe("The precise search query to run"),
  }),
  execute: async (args) => {
    const query = args?.query || "default";
    // Return a graceful fallback for now since it's a stub
    return {
      success: false,
      message:
        "The Live Researcher tool is currently offline pending search service integration.",
    };
  },
});

// Group all strictly validated tools for the agent executor
export const agentTools = {
  fetchMyGrades,
  generateRoadmap,
  getStudentProfile,
  searchWeb,
};
