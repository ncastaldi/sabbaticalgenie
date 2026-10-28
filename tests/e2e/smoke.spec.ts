import { expect, test } from "@playwright/test";

test("the public home page renders", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "SabbaticalGenie" }),
  ).toBeVisible();
});

test("the health endpoint reports the database as reachable", async ({
  request,
}) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", database: "ok" });
});
