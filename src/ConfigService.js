const ConfigService = {
  async getConfig() {
    return {
      api_host: "http://localhost:5000",
    };
  },
};

export default ConfigService;
