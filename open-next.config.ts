import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import type { OpenNextConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig() as OpenNextConfig;

config.imageOptimization = {
	// Cloudflare's image handler is compiled into the Worker. Disable the
	// generic OpenNext sharp bundle, which targets Node runtimes and pulls
	// native .node binaries into the build.
	loader: "dummy",
	install: { packages: [] },
};

export default config;
