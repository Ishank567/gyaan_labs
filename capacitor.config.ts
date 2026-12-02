import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Change before the first Play Store upload if you own a domain (e.g. in.yourdomain.app); it cannot change afterwards.
  appId: "com.gyaanlabs.app",
  appName: "Gyaan Labs",
  webDir: "out",
  backgroundColor: "#120A2E",
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 1500, launchAutoHide: true, backgroundColor: "#120A2E", androidScaleType: "CENTER_CROP", showSpinner: false },
    LocalNotifications: { smallIcon: "ic_stat_gyaan", iconColor: "#6236E8" },
  },
};

export default config;
