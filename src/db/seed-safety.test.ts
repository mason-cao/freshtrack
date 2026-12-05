import { describe, expect, it } from "vitest";
import { assertCanRunDestructiveSeed } from "./seed-safety";

describe("assertCanRunDestructiveSeed", () => {
  it("blocks destructive seed in production", () => {
    expect(() =>
      assertCanRunDestructiveSeed({
        NODE_ENV: "production",
        ALLOW_DESTRUCTIVE_SEED: "1",
      })
    ).toThrow("Refusing to run destructive seed in production.");
  });

  it("requires an explicit opt-in outside production", () => {
    expect(() => assertCanRunDestructiveSeed({ NODE_ENV: "development" })).toThrow(
      "Set ALLOW_DESTRUCTIVE_SEED=1 to run the destructive dev seed."
    );
  });

  it("allows destructive seed only for non-production opt-in", () => {
    expect(() =>
      assertCanRunDestructiveSeed({
        NODE_ENV: "development",
        ALLOW_DESTRUCTIVE_SEED: "1",
      })
    ).not.toThrow();
  });

  it.each([
    "postgres://postgres:postgres@localhost:5433/freshtrack",
    "postgres://postgres:postgres@127.0.0.1:5432/freshtrack",
    "postgresql://postgres@[::1]:5432/freshtrack",
    "postgres:///freshtrack?host=/var/run/postgresql",
  ])("allows a local database: %s", (databaseUrl) => {
    expect(() =>
      assertCanRunDestructiveSeed({ ALLOW_DESTRUCTIVE_SEED: "1", DATABASE_URL: databaseUrl })
    ).not.toThrow();
  });

  it("blocks a remote database even when NODE_ENV is unset", () => {
    expect(() =>
      assertCanRunDestructiveSeed({
        ALLOW_DESTRUCTIVE_SEED: "1",
        DATABASE_URL: "postgresql://postgres:secret@db.example.railway.app:5432/railway",
      })
    ).toThrow("Refusing to run destructive seed against db.example.railway.app.");
  });

  it("blocks a connection string it cannot read", () => {
    expect(() =>
      assertCanRunDestructiveSeed({ ALLOW_DESTRUCTIVE_SEED: "1", DATABASE_URL: "not a url" })
    ).toThrow("an unreadable DATABASE_URL");
  });
});
