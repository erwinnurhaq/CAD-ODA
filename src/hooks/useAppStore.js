import { create } from "zustand";
import { Options } from "@inweb/viewer-visualize";
import ClientFactory from "../ClientFactory";
import ConfigService from "../ConfigService";

export const useAppStore = create((set, get) => ({
  // State
  user: null,
  config: null,
  options: new Options(),

  // Actions
  loadConfig: async () => {
    const config = await ConfigService.getConfig();
    ClientFactory.initializeByConfig(config);
    set({ config });
    return config;
  },

  loginWithToken: async (token) => {
    await get().loadConfig();
    const client = ClientFactory.get();
    const user = await client.signInWithToken(token);
    get().setUser(user);
    return user;
  },

  setUser: (user) => {
    if (user) get().options.data = user.customFields;
    set({ user });
  },
}));