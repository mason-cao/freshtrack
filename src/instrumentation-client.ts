import * as Sentry from "@sentry/nextjs";
import { browserSentryOptions } from "./lib/sentry";

// Runs in the browser before the app becomes interactive.
Sentry.init(browserSentryOptions);
