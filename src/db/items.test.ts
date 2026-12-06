import { describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

const transaction = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({ db: { transaction } }));
import { createItem, restoreItem } from "./items";
import { MAX_ITEMS_PER_USER } from "@/lib/item-validation";

function mockRestore(item: { id: number; status: string } | undefined, latestLogId?: number) {
  const lock = vi.fn(async () => item ? [item] : []);
  const itemWhere = vi.fn<(condition: SQL) => { limit: () => { for: typeof lock } }>(
    () => ({ limit: () => ({ for: lock }) })
  );
  const logWhere = vi.fn(() => ({ orderBy: () => ({ limit: async () => latestLogId ? [{ id: latestLogId }] : [] }) }));
  const updateWhere = vi.fn<(condition: SQL) => Promise<void>>(async () => undefined);
  const deleteWhere = vi.fn<(condition: SQL) => Promise<void>>(async () => undefined);
  const tx = {
    select: vi.fn().mockReturnValueOnce({ from: () => ({ where: itemWhere }) }).mockReturnValue({ from: () => ({ where: logWhere }) }),
    update: vi.fn(() => ({ set: () => ({ where: updateWhere }) })),
    delete: vi.fn(() => ({ where: deleteWhere })),
  };
  transaction.mockImplementationOnce(async (callback) => callback(tx));
  return { tx, lock, itemWhere, updateWhere, deleteWhere };
}

describe("restoreItem", () => {
  it("locks the owner's row before changing status and only removes the latest matching log", async () => {
    const { tx, lock, itemWhere, updateWhere, deleteWhere } = mockRestore({ id: 7, status: "consumed" }, 21);
    const result = await restoreItem(7, "owner");
    expect(result).toEqual({ status: 200, body: { success: true, restored: true } });
    expect(lock).toHaveBeenCalledWith("update");
    expect(lock.mock.invocationCallOrder[0]).toBeLessThan(tx.update.mock.invocationCallOrder[0]);
    const dialect = new PgDialect();
    expect(dialect.sqlToQuery(itemWhere.mock.calls[0][0]).params).toEqual([7, "owner"]);
    expect(dialect.sqlToQuery(updateWhere.mock.calls[0][0]).params).toEqual([7, "owner"]);
    expect(dialect.sqlToQuery(deleteWhere.mock.calls[0][0]).params).toEqual([21, "owner"]);
  });

  it("does not alter history when the item has already been restored", async () => {
    const { tx } = mockRestore({ id: 7, status: "active" });
    expect(await restoreItem(7, "owner")).toEqual({ status: 200, body: { success: true, restored: false } });
    expect(tx.update).not.toHaveBeenCalled();
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it("returns not found without writes when the owner has no matching item", async () => {
    const { tx } = mockRestore(undefined);
    expect((await restoreItem(7, "other-owner")).status).toBe(404);
    expect(tx.update).not.toHaveBeenCalled();
    expect(tx.delete).not.toHaveBeenCalled();
  });
});

describe("createItem", () => {
  const input = {
    name: "Milk", categoryId: null, quantity: 1, unit: "count", purchaseDate: "2026-12-05",
    expirationDate: "2026-12-12", costEstimate: null, notes: null,
  };

  function mockCreate(activeCount: number) {
    const lock = vi.fn(async () => [{ id: "owner" }]);
    const countWhere = vi.fn(async () => [{ value: activeCount }]);
    const values = vi.fn(() => ({ returning: async () => [{ id: 9, ...input }] }));
    const tx = {
      select: vi.fn()
        .mockReturnValueOnce({ from: () => ({ where: () => ({ for: lock }) }) })
        .mockReturnValueOnce({ from: () => ({ where: countWhere }) }),
      insert: vi.fn(() => ({ values })),
    };
    transaction.mockImplementationOnce(async (callback) => callback(tx));
    return { tx, lock, countWhere, values };
  }

  it("locks the user's row before counting, so simultaneous adds take turns", async () => {
    const { tx, lock, countWhere, values } = mockCreate(MAX_ITEMS_PER_USER - 1);
    await expect(createItem("owner", input)).resolves.toMatchObject({ id: 9 });
    expect(lock).toHaveBeenCalledWith("update");
    expect(lock.mock.invocationCallOrder[0]).toBeLessThan(countWhere.mock.invocationCallOrder[0]);
    expect(countWhere.mock.invocationCallOrder[0]).toBeLessThan(tx.insert.mock.invocationCallOrder[0]);
    expect(values).toHaveBeenCalledWith({ ...input, userId: "owner", status: "active" });
  });

  it("returns null without inserting once the user is at the limit", async () => {
    const { tx } = mockCreate(MAX_ITEMS_PER_USER);
    await expect(createItem("owner", input)).resolves.toBeNull();
    expect(tx.insert).not.toHaveBeenCalled();
  });
});
