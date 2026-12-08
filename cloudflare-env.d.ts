declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    ACCESS_CODE?: string;
    SISTER_ACCESS_CODE?: string;
    SESSION_SECRET?: string;
    SITE_LEARNER_ID?: "mark" | "sister";
  }
}
