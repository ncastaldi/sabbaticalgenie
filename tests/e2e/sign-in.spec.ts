import { expect, test } from "@playwright/test";

// The browser side of magic-link sign-in. Following the link itself is
// covered against a real Postgres in tests/integration/auth.test.ts: tokens
// are stored hashed, so this test has no way to read one back.
test("requesting a sign-in link confirms it was sent", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(
    page.getByRole("heading", { level: 1, name: "Sign in" }),
  ).toBeVisible();

  await page.getByLabel("Email").fill("e2e@example.com");
  await page.getByRole("button", { name: "Send sign-in link" }).click();

  const confirmation = page.getByRole("heading", { name: "Check your email" });
  await expect(confirmation).toBeVisible();
  // The submit button is gone, so focus must land on the confirmation.
  await expect(confirmation).toBeFocused();
  await expect(page.getByText("e2e@example.com")).toBeVisible();
});

test("the sign-in page is kept out of search engines", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});
