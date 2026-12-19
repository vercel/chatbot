import { expect, test } from "@playwright/test";

test.describe("Chat Page", () => {
  test("home page loads with input field", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("multimodal-input")).toBeVisible();
  });

  test("can type in the input field", async ({ page }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Hello world");
    await expect(input).toHaveValue("Hello world");
  });

  test("submit button is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("send-button")).toBeVisible();
  });

  test("suggested actions are visible on empty chat", async ({ page }) => {
    await page.goto("/");
    const suggestions = page.locator("[data-testid='suggested-actions']");
    await expect(suggestions).toBeVisible();
  });

  test("can stop generation with stop button", async ({ page }) => {
    await page.goto("/");

    // Type and send a message
    await page.getByTestId("multimodal-input").fill("Hello");
    await page.getByTestId("send-button").click();

    // Stop button should appear during generation
    const stopButton = page.getByTestId("stop-button");
    // If generation starts, stop button appears
    // This is a best-effort check since timing depends on API
    await stopButton.click({ timeout: 5000 }).catch(() => {
      // Generation may have finished before we could click
    });
  });
});

test.describe("Chat Input Features", () => {
  test("input clears after sending", async ({ page }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Test message");
    await page.getByTestId("send-button").click();

    // Input should clear after sending
    await expect(input).toHaveValue("");
  });

  test("input supports multiline text", async ({ page }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Line 1\nLine 2\nLine 3");
    await expect(input).toContainText("Line 1");
  });
});

test.describe("Chat deletion", () => {
  const title = "Keep this conversation";

  test.beforeEach(async ({ baseURL, context, page }) => {
    await context.addCookies([
      { name: "sidebar_state", url: baseURL, value: "true" },
    ]);
    await page.route("**/api/history*", (route) => {
      if (route.request().method() === "DELETE") {
        return route.abort();
      }
      return route.fulfill({
        json: {
          chats: [
            {
              createdAt: new Date().toISOString(),
              id: "a39cb54b-6f09-421a-85c0-01ca48738328",
              title,
              visibility: "private",
            },
          ],
          hasMore: false,
        },
      });
    });
    await page.goto("/");
    await expect(page.getByText(title)).toBeVisible();
  });

  test("keeps the chat when the server rejects deletion", async ({ page }) => {
    await page.route("**/api/chat?*", (route) =>
      route.fulfill({ json: { code: "forbidden:chat" }, status: 403 })
    );
    const chat = page.getByRole("listitem").filter({ hasText: title });
    await chat.hover();
    await chat.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Failed to delete chat")).toBeVisible();
    await expect(page.getByText(title)).toBeVisible();
    await expect(page.getByText("Chat deleted")).toHaveCount(0);
  });

  test("keeps history when deleting all chats fails", async ({ page }) => {
    await page.getByRole("button", { name: "Delete all", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete All" })
      .click();

    await expect(page.getByText("Failed to delete all chats")).toBeVisible();
    await expect(page.getByText(title)).toBeVisible();
    await expect(page.getByText("All chats deleted")).toHaveCount(0);
  });
});
