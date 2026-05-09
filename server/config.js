require("dotenv").config();

const codeToolCliNvmBin = process.env.CODE_TOOL_CLI_NVM_BIN;
const nvmPathToNode = codeToolCliNvmBin && `${codeToolCliNvmBin}/node`;

const AI_PROVIDERS = {
  GEMINI: {
    command: nvmPathToNode ? nvmPathToNode : "gemini",
    args: [
      ...(nvmPathToNode ? [`${codeToolCliNvmBin}/gemini`] : []),
      "--output-format",
      "json",
      "--yolo",
    ], // Gemini CLI accepts prompt via stdin, --output-format json forces JSON output
    stdinSupport: true,
    name: "Gemini",
    useStdin: true, // Use stdin for prompt input
  },
  CLAUDE: {
    command: nvmPathToNode ? nvmPathToNode : "claude",
    args: [
      ...(nvmPathToNode ? [`${codeToolCliNvmBin}/claude`] : []),
      "chat",
      "--stdin",
      "--output-format",
      "json",
      "--yolo",
    ], // --yolo flag for automatic action acceptance
    stdinSupport: true,
    name: "Claude",
    useStdin: true,
  },
  QWEN: {
    command: nvmPathToNode ? nvmPathToNode : "qwen",
    args: [
      ...(nvmPathToNode ? [`${codeToolCliNvmBin}/qwen`] : []),
      "-o",
      "json",
      "--yolo",
    ], // Qwen CLI accepts prompt via stdin or with -p flag, --o json forces JSON output
    stdinSupport: true,
    name: "Qwen",
    useStdin: true, // Use stdin for prompt input
  },
  CUSTOM: {
    command: process.env.CUSTOM_AI_COMMAND || "",
    args: process.env.CUSTOM_AI_ARGS
      ? process.env.CUSTOM_AI_ARGS.split(",")
      : [],
    stdinSupport: true,
    name: "Custom AI",
    useStdin: true,
  },
};

// Validate required PASSWORD environment variable
if (!process.env.PASSWORD || process.env.PASSWORD.trim() === "") {
  throw new Error(
    "PASSWORD environment variable is required. Please set PASSWORD in your .env file."
  );
}

// Validate required PASSWORD environment variable
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.trim() === "") {
  throw new Error(
    "SESSION_SECRET environment variable is required. Please set SESSION_SECRET in your .env file."
  );
}

const config = {
  password: process.env.PASSWORD,
  sessionSecret: process.env.SESSION_SECRET,
  geminiApiKey: process.env.GEMINI_API_KEY || null,
  aiProvider: process.env.AI_PROVIDER || "GEMINI",
  aiTimeout: parseInt(process.env.AI_TIMEOUT || "600000", 10),
  aiRetryMaxAttempts: parseInt(process.env.AI_RETRY_MAX_ATTEMPTS || "3", 10),
  aiRetryInitialDelay: parseInt(
    process.env.AI_RETRY_INITIAL_DELAY_MS || "2000",
    10
  ),
  aiRetryMaxDelay: parseInt(process.env.AI_RETRY_MAX_DELAY_MS || "10000", 10),
  aiRetryMultiplier: parseFloat(process.env.AI_RETRY_MULTIPLIER || "2", 10),
  mcpEnabled: process.env.MCP_ENABLED === "true" || false,
  slackWebhookUrl: process.env.SLACK_WEBHOOK_URL || null,
  errorNotificationsEnabled:
    process.env.ERROR_NOTIFICATIONS_ENABLED !== "false", // Default to true
  port: process.env.PORT || 3000,
  cleanupEnabled: process.env.CLEANUP_ENABLED !== "false", // Default to true
  cleanupSchedule: process.env.CLEANUP_SCHEDULE || "0 2 * * *", // Default: daily at 2 AM
  cleanupRetentionDays: parseInt(process.env.CLEANUP_RETENTION_DAYS || "1", 10),
};

function getAIProvider() {
  const provider = AI_PROVIDERS[config.aiProvider.toUpperCase()];
  if (!provider) {
    throw new Error(
      `Invalid AI_PROVIDER: ${config.aiProvider}. Must be one of: ${Object.keys(
        AI_PROVIDERS
      ).join(", ")}`
    );
  }

  if (config.aiProvider === "CUSTOM" && !provider.command) {
    throw new Error("CUSTOM_AI_COMMAND must be set when AI_PROVIDER=CUSTOM");
  }

  return provider;
}

function getConfig() {
  return {
    ...config,
    provider: getAIProvider(),
  };
}

module.exports = {
  getAIProvider,
  getConfig,
  AI_PROVIDERS,
};
