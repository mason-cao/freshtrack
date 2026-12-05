import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  limit: vi.fn(),
  categoryExists: vi.fn(),
  getItemDates: vi.fn(),
  returning: vi.fn(),
}));
vi.mock("@/lib/session", () => ({ getCurrentUserId: mocks.user }));
vi.mock("@/lib/rate-limits", () => ({ checkMutationRateLimit: mocks.limit }));
vi.mock("@/db/items", () => ({ categoryExists: mocks.categoryExists, getItemDates: mocks.getItemDates }));
vi.mock("@/db", () => ({
  db: { update: () => ({ set: () => ({ where: () => ({ returning: mocks.returning }) }) }) },
}));
import { PATCH } from "./[id]/route";

const origin = "https://freshtrack.test";
const params = { params: Promise.resolve({ id: "7" }) };
const patch = (body: unknown) => PATCH(
  new Request(`${origin}/api/items/7`, {
    method: "PATCH",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as Parameters<typeof PATCH>[0],
  params
);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.stubEnv("AUTH_URL", origin);
  mocks.user.mockResolvedValue("owner");
  mocks.limit.mockReturnValue({ ok: true });
  mocks.getItemDates.mockResolvedValue({ purchaseDate: "2026-12-01", expirationDate: "2026-12-10" });
  mocks.returning.mockResolvedValue([{ id: 7 }]);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("rejects a single date change that puts expiration before the stored purchase date", async () => {
  const response = await patch({ expirationDate: "2026-11-30" });

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Expiration date can't be before the purchase date." });
  expect(mocks.getItemDates).toHaveBeenCalledWith(7, "owner");
  expect(mocks.returning).not.toHaveBeenCalled();
});

it("rejects a purchase date moved past the stored expiration", async () => {
  expect((await patch({ purchaseDate: "2026-12-11" })).status).toBe(400);
  expect(mocks.returning).not.toHaveBeenCalled();
});

it("saves date changes that keep the order, and skips the lookup for other fields", async () => {
  expect((await patch({ expirationDate: "2026-12-01" })).status).toBe(200);
  expect(mocks.returning).toHaveBeenCalledTimes(1);

  mocks.getItemDates.mockClear();
  expect((await patch({ name: "Greek yogurt" })).status).toBe(200);
  expect(mocks.getItemDates).not.toHaveBeenCalled();
});

it("returns 404 for a date change on an item the user does not have", async () => {
  mocks.getItemDates.mockResolvedValue(null);
  expect((await patch({ expirationDate: "2026-12-20" })).status).toBe(404);
});
