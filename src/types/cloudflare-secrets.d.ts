declare global {
  interface CloudflareEnv {
    /** Encrypted Worker Secret set via `npx wrangler secret put LLM_API_KEY` */
    LLM_API_KEY?: string;
    /** Optional comma-separated extra allowed origins for custom domains */
    ALLOWED_ORIGINS?: string;
  }
}

export {};
