const { getConfig } = require('../config');

class ConfigService {
  getConfig() {
    try {
      const cfg = getConfig();
      return {
        ai_provider: cfg.aiProvider,
        ai_provider_name: cfg.provider.name,
        ai_timeout: cfg.aiTimeout,
        mcp_enabled: cfg.mcpEnabled,
        port: cfg.port
      };
    } catch (error) {
      throw new Error(`Failed to get configuration: ${error.message}`);
    }
  }
}

module.exports = new ConfigService();

