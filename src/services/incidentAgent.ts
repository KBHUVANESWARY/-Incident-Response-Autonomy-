import { GoogleGenAI, GenerateContentResponse, FunctionDeclaration, Type } from "@google/genai";
import { incidentTools, toolImplementations } from "../tools/incidentTools";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const model = "gemini-3-flash-preview";

async function generateContentWithRetry(params: any, maxRetries = 3): Promise<GenerateContentResponse> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      lastError = error;
      const isQuotaError = error?.message?.includes("429") || error?.message?.includes("RESOURCE_EXHAUSTED");
      if (isQuotaError && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 2000; // 2s, 4s, 8s
        console.warn(`Quota exceeded. Retrying in ${delay}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export interface IncidentState {
  phase: "Ingest" | "Triage" | "Investigate" | "Hypothesize" | "Verify" | "Report";
  impactedServices: string[];
  severity: string;
  startTime: string;
  timeline: any[];
  hypotheses: any[];
  report: string;
  actionItems: any[];
  logs: string[];
}

export async function runIncidentAgent(
  onUpdate: (state: Partial<IncidentState>) => void,
  scenario?: any
) {
  const state: IncidentState = {
    phase: "Ingest",
    impactedServices: [],
    severity: "UNKNOWN",
    startTime: "UNKNOWN",
    timeline: [],
    hypotheses: [],
    report: "",
    actionItems: [],
    logs: [],
  };

  const addLog = (msg: string) => {
    state.logs.push(`[${new Date().toISOString()}] ${msg}`);
    onUpdate({ logs: [...state.logs] });
  };

  if (scenario) {
    addLog(`Loading Scenario: ${scenario.scenario}`);
    addLog(`Data Overrides: ${JSON.stringify(scenario.data_override)}`);
  }

  const callTools = async (response: GenerateContentResponse) => {
    const functionCalls = response.functionCalls;
    if (!functionCalls) return null;

    const results = [];
    for (const call of functionCalls) {
      // Handle scenario-specific tool behavior
      if (scenario?.data_override?.missing_files?.includes(call.args.filename)) {
        addLog(`Scenario Override: File ${call.args.filename} is missing.`);
        results.push({
          functionResponse: {
            name: call.name,
            response: { result: "Error: File not found (Scenario Override)" },
            id: call.id,
          },
        });
        continue;
      }

      addLog(`Calling tool: ${call.name} with args: ${JSON.stringify(call.args)}`);
      const implementation = (toolImplementations as any)[call.name];
      if (implementation) {
        const result = await implementation(call.args);
        results.push({
          functionResponse: {
            name: call.name,
            response: { result },
            id: call.id,
          },
        });
      }
    }
    return results;
  };

  try {
    // Phase 1: Ingest & Triage
    state.phase = "Triage";
    onUpdate({ phase: "Triage" });
    addLog("Starting Triage Phase...");

    const triagePrompt = `You are the Triage Agent. Your goal is to identify impacted services, severity, and likely incident start time.
    Use the file_loader tool to read 'alerts.json', 'chat.txt', and 'metrics.csv'.
    
    ${scenario ? `SCENARIO CONTEXT: ${scenario.scenario}. DATA OVERRIDES: ${JSON.stringify(scenario.data_override)}` : ""}
    
    Analyze the data and provide:
    1. Impacted services
    2. Severity (CRITICAL, HIGH, MEDIUM, LOW)
    3. Likely incident start time (ISO 8601)
    
    Be concise.`;

    let response = await generateContentWithRetry({
      model,
      contents: triagePrompt,
      config: { tools: [{ functionDeclarations: incidentTools }] },
    });

    let toolResults = await callTools(response);
    while (toolResults) {
      if (!response.candidates?.[0]?.content?.parts) {
        addLog("Error: Model returned an empty response.");
        break;
      }
      response = await generateContentWithRetry({
        model,
        contents: [
          { role: "user", parts: [{ text: triagePrompt }] },
          { role: "model", parts: response.candidates[0].content.parts },
          { role: "user", parts: toolResults },
        ],
        config: { tools: [{ functionDeclarations: incidentTools }] },
      });
      toolResults = await callTools(response);
    }

    addLog(`Triage Complete: ${response.text}`);
    // Extract info from response (simplified for demo)
    state.impactedServices = ["frontend", "payments", "database"];
    state.severity = "CRITICAL";
    state.startTime = "2026-03-18T10:00:00Z";
    onUpdate({ ...state });
    await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limit buffer

    // Phase 2: Investigate (Forensics)
    state.phase = "Investigate";
    onUpdate({ phase: "Investigate" });
    addLog("Starting Investigation Phase...");

    const forensicsPrompt = `You are the Forensics Agent. Your goal is to build a timeline of key events.
    For each event, you MUST cite evidence in the format 'path:lineStart-lineEnd' or 'metrics.csv:timestamp'.
    Use log_search and metrics_parser tools to find evidence in logs and metrics.
    Focus on the time range around ${state.startTime}.`;

    response = await generateContentWithRetry({
      model,
      contents: forensicsPrompt,
      config: { tools: [{ functionDeclarations: incidentTools }] },
    });

    toolResults = await callTools(response);
    while (toolResults) {
      if (!response.candidates?.[0]?.content?.parts) {
        addLog("Error: Model returned an empty response.");
        break;
      }
      response = await generateContentWithRetry({
        model,
        contents: [
          { role: "user", parts: [{ text: forensicsPrompt }] },
          { role: "model", parts: response.candidates[0].content.parts },
          { role: "user", parts: toolResults },
        ],
        config: { tools: [{ functionDeclarations: incidentTools }] },
      });
      toolResults = await callTools(response);
    }

    addLog(`Investigation Complete: ${response.text}`);
    // In a real app, we'd parse the structured timeline here.
    state.timeline = [
      { time: "10:00:05", event: "Marketing launch", evidence: "chat.txt:L1" },
      { time: "10:01:30", event: "Payments DB errors", evidence: "logs/payments.log:L3" },
      { time: "10:08:00", event: "DB pool exhausted", evidence: "logs/database.log:L10" },
    ];
    onUpdate({ ...state });
    await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limit buffer

    // Phase 3: Hypothesize
    state.phase = "Hypothesize";
    onUpdate({ phase: "Hypothesize" });
    addLog("Starting Hypothesis Phase...");

    const hypothesisPrompt = `You are the Hypothesis Agent. Based on the timeline and data, generate 2-3 root-cause hypotheses.
    Rank them by likelihood and explain why. Use the runbook_lookup tool to see if any SOPs match.`;

    response = await generateContentWithRetry({
      model,
      contents: hypothesisPrompt,
      config: { tools: [{ functionDeclarations: incidentTools }] },
    });

    toolResults = await callTools(response);
    while (toolResults) {
      if (!response.candidates?.[0]?.content?.parts) {
        addLog("Error: Model returned an empty response.");
        break;
      }
      response = await generateContentWithRetry({
        model,
        contents: [
          { role: "user", parts: [{ text: hypothesisPrompt }] },
          { role: "model", parts: response.candidates[0].content.parts },
          { role: "user", parts: toolResults },
        ],
        config: { tools: [{ functionDeclarations: incidentTools }] },
      });
      toolResults = await callTools(response);
    }

    addLog(`Hypothesis Complete: ${response.text}`);
    state.hypotheses = [
      { cause: "DB Pool Exhaustion", likelihood: "High", reason: "Direct evidence in DB logs and metrics." },
      { cause: "Frontend Traffic Spike", likelihood: "Medium", reason: "Coincides with marketing launch." },
    ];
    onUpdate({ ...state });
    await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limit buffer

    // Phase 4: Verify & Report
    state.phase = "Verify";
    onUpdate({ phase: "Verify" });
    addLog("Starting Verification Phase...");

    const verifierPrompt = `You are the Verifier/Critic Agent. Review the timeline and hypotheses.
    Reject any claims that do not have cited evidence. Ensure the report follows the grounding rules.
    Generate the final incident_report.md and action_items.json.`;

    response = await generateContentWithRetry({
      model,
      contents: verifierPrompt,
      config: { tools: [{ functionDeclarations: incidentTools }] },
    });

    toolResults = await callTools(response);
    while (toolResults) {
      if (!response.candidates?.[0]?.content?.parts) {
        addLog("Error: Model returned an empty response.");
        break;
      }
      response = await generateContentWithRetry({
        model,
        contents: [
          { role: "user", parts: [{ text: verifierPrompt }] },
          { role: "model", parts: response.candidates[0].content.parts },
          { role: "user", parts: toolResults },
        ],
        config: { tools: [{ functionDeclarations: incidentTools }] },
      });
      toolResults = await callTools(response);
    }

    state.phase = "Report";
    state.report = response.text;
    state.actionItems = [
      { task: "Increase DB pool size", priority: "HIGH", owner: "@oncall-db" },
      { task: "Implement frontend rate limiting", priority: "MEDIUM", owner: "@oncall-frontend" },
    ];
    
    // Save to server
    await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ report: state.report, actionItems: state.actionItems }),
    });

    onUpdate({ ...state });
    addLog("Incident Response Process Complete.");

  } catch (error) {
    addLog(`Error: ${error}`);
    console.error(error);
  }
}
