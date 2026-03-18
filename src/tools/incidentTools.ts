import { FunctionDeclaration, Type } from "@google/genai";

export const fileLoaderTool: FunctionDeclaration = {
  name: "file_loader",
  parameters: {
    type: Type.OBJECT,
    description: "Load a file from the incident data directory.",
    properties: {
      filename: {
        type: Type.STRING,
        description: "The name of the file to load (e.g., 'alerts.json', 'chat.txt', 'runbook.md').",
      },
    },
    required: ["filename"],
  },
};

export const logSearchTool: FunctionDeclaration = {
  name: "log_search",
  parameters: {
    type: Type.OBJECT,
    description: "Search logs for a specific service.",
    properties: {
      service: {
        type: Type.STRING,
        description: "The service name (e.g., 'frontend', 'payments', 'database').",
      },
      query: {
        type: Type.STRING,
        description: "The search query or regex pattern.",
      },
    },
    required: ["service", "query"],
  },
};

export const metricsParserTool: FunctionDeclaration = {
  name: "metrics_parser",
  parameters: {
    type: Type.OBJECT,
    description: "Parse and retrieve metrics data.",
    properties: {},
  },
};

export const anomalyDetectionTool: FunctionDeclaration = {
  name: "anomaly_detection",
  parameters: {
    type: Type.OBJECT,
    description: "Detect anomalies in metrics data (spikes in latency or error rate).",
    properties: {
      metric: {
        type: Type.STRING,
        description: "The metric to analyze ('latency_ms' or 'error_rate').",
      },
      threshold: {
        type: Type.NUMBER,
        description: "The threshold for anomaly detection.",
      },
    },
    required: ["metric", "threshold"],
  },
};

export const entityExtractionTool: FunctionDeclaration = {
  name: "entity_extraction",
  parameters: {
    type: Type.OBJECT,
    description: "Extract services, endpoints, and owners from a text snippet.",
    properties: {
      text: {
        type: Type.STRING,
        description: "The text to analyze.",
      },
    },
    required: ["text"],
  },
};

export const runbookLookupTool: FunctionDeclaration = {
  name: "runbook_lookup",
  parameters: {
    type: Type.OBJECT,
    description: "Lookup SOPs and escalation rules from the runbook.",
    properties: {
      topic: {
        type: Type.STRING,
        description: "The topic to lookup (e.g., 'Database', 'Payments').",
      },
    },
    required: ["topic"],
  },
};

export const incidentTools = [
  fileLoaderTool,
  logSearchTool,
  metricsParserTool,
  anomalyDetectionTool,
  entityExtractionTool,
  runbookLookupTool,
];

// Implementation functions
export const toolImplementations = {
  file_loader: async ({ filename }: { filename: string }) => {
    try {
      const res = await fetch(`/api/files/${filename}`);
      if (!res.ok) throw new Error(`Failed to load ${filename}: ${res.statusText}`);
      return await res.text();
    } catch (error) {
      console.error(error);
      return `Error: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
  log_search: async ({ service, query }: { service: string; query: string }) => {
    try {
      const res = await fetch(`/api/logs/${service}`);
      if (!res.ok) throw new Error(`Failed to load logs for ${service}: ${res.statusText}`);
      const logs = await res.text();
      const lines = logs.split("\n");
      const regex = new RegExp(query, "i");
      return lines
        .map((line, index) => ({ line: index + 1, content: line }))
        .filter((l) => regex.test(l.content));
    } catch (error) {
      console.error(error);
      return [];
    }
  },
  metrics_parser: async () => {
    try {
      const res = await fetch("/api/files/metrics.csv");
      if (!res.ok) throw new Error(`Failed to load metrics: ${res.statusText}`);
      return await res.text();
    } catch (error) {
      console.error(error);
      return "Error: Failed to load metrics data.";
    }
  },
  anomaly_detection: async ({ metric, threshold }: { metric: string; threshold: number }) => {
    try {
      const res = await fetch("/api/files/metrics.csv");
      if (!res.ok) throw new Error(`Failed to load metrics: ${res.statusText}`);
      const csv = await res.text();
      const lines = csv.split("\n").slice(1);
      const anomalies = lines
        .map((line, index) => {
          const parts = line.split(",");
          if (parts.length < 4) return null;
          const [timestamp, latency, errorRate, service] = parts;
          const value = metric === "latency_ms" ? parseFloat(latency) : parseFloat(errorRate);
          return { timestamp, value, service, row: index + 2 };
        })
        .filter((a): a is any => a !== null && a.value > threshold);
      return anomalies;
    } catch (error) {
      console.error(error);
      return [];
    }
  },
  entity_extraction: async ({ text }: { text: string }) => {
    try {
      // Simple heuristic-based extraction for the demo
      const services = ["frontend", "payments", "database"];
      const foundServices = services.filter((s) => text.toLowerCase().includes(s));
      return { services: foundServices };
    } catch (error) {
      console.error(error);
      return { services: [] };
    }
  },
  runbook_lookup: async ({ topic }: { topic: string }) => {
    try {
      const res = await fetch("/api/files/runbook.md");
      if (!res.ok) throw new Error(`Failed to load runbook: ${res.statusText}`);
      const runbook = await res.text();
      const sections = runbook.split("##");
      return sections.find((s) => s.toLowerCase().includes(topic.toLowerCase())) || "No relevant SOP found.";
    } catch (error) {
      console.error(error);
      return "Error: Failed to lookup runbook.";
    }
  },
};
