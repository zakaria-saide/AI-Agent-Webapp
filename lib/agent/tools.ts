import { z } from "zod";
import { tool, zodSchema } from "ai";
import fs from "fs/promises";
import path from "path";

// 1. Fetch My Grades (Student Notes Analyst)
export const fetchMyGrades = tool({
  description:
    "Fetches the detailed transcript, grades, and coefficients for the currently logged-in Moroccan baccalaureate student. Use this whenever you need to evaluate their academic standing or eligibility.",
  inputSchema: zodSchema(
    z.object({
      reason: z.string().describe("Optional justification for fetching the user's grades. Pass an empty string if none."),
    })
  ),
  execute: async ({ reason }) => {
    try {
      const filePath = path.join(process.cwd(), "data", "session.json");
      const raw = await fs.readFile(filePath, "utf-8");
      return JSON.parse(raw);
    } catch (error) {
      console.error("Tool execution failed (fetchMyGrades):", error);
      return { error: "Failed to fetch student grades. Data unavailable." };
    }
  },
});

// 2. Generate Roadmap (Roadmap Architect)
export const generateRoadmap = tool({
  description:
    "Generates a full, structured semantic JSON roadmap based on the user's selected track and goal. This creates a visual flowchart for the user. STRICT RULE: Titles and descriptions for steps/nodes MUST NOT contain emojis or icons.",
  inputSchema: zodSchema(
    z.object({
      roadmap: z.object({
        id: z.string().describe("A unique slug identifier for this roadmap"),
        title: z.string().describe("The main title of the roadmap"),
        subtitle: z.string().optional(),
        level: z.string().optional(),
        domain: z.string().optional(),
        steps: z.array(z.object({
          id: z.string(),
          type: z.enum(["start", "decision", "school", "requirement", "process", "outcome", "info"]),
          title: z.string(),
          description: z.string().optional(),
          parentId: z.string().optional(),
          groupId: z.string().optional(),
          metadata: z.object({
            badge: z.string().optional(),
            city: z.string().optional(),
            duration: z.string().optional(),
            schoolType: z.string().optional(),
            diploma: z.string().optional(),
            seuil: z.string().optional(),
            bacTypes: z.array(z.string()).optional(),
          }).optional(),
        })).describe("The nodes of the roadmap flowchart"),
        links: z.array(z.object({
          id: z.string(),
          source: z.string(),
          target: z.string(),
          label: z.string().optional(),
          kind: z.enum(["default", "conditional", "alternative", "recommended"]).optional(),
        })).describe("The edges connecting the steps"),
      }),
    })
  ),
  execute: async ({ roadmap }) => {
    return {
      success: true,
      message: "Roadmap successfully generated and sent to visualizer.",
      roadmapData: roadmap,
    };
  },
});

// 3. Get Student Profile (Massar Analyst)
export const getStudentProfile = tool({
  description:
    "Fetches basic profile information, preferred paths, or metadata regarding the student's background.",
  inputSchema: zodSchema(
    z.object({
      userId: z.string().describe("The ID of the user to fetch the profile for"),
    })
  ),
  execute: async ({ userId }) => {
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

// 4. Search Web (Live Researcher)
export const searchWeb = tool({
  description:
    "Searches the live web for official thresholds (seuils), admission dates, and requirements.",
  inputSchema: zodSchema(
    z.object({
      query: z.string().describe("The precise search query to run"),
    })
  ),
  execute: async ({ query: _query }) => {
    return {
      success: false,
      message:
        "The Live Researcher tool is currently offline pending search service integration.",
    };
  },
});

// Group all tools for the agent executor
export const agentTools = {
  fetchMyGrades,
  generateRoadmap,
  getStudentProfile,
  searchWeb,
};
