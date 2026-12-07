import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const events = [];
vi.mock("../../utils/analytics", () => ({
  trackPostPurchaseSurvey: (p) => events.push({ name: "answered", ...p }),
  trackPostPurchaseSurveySkipped: (p) => events.push({ name: "skipped", ...p }),
}));
vi.mock("../../config/appUrls", () => ({ getApiUrl: () => "https://api.test" }));

import PostPurchaseSurvey from "../PostPurchaseSurvey";

beforeEach(() => {
  events.length = 0;
  localStorage.clear();
  vi.restoreAllMocks();
});

const mockFetch = (res) => vi.spyOn(globalThis, "fetch").mockResolvedValue(res);
const ok = (data) => ({ ok: true, json: async () => ({ data }) });

describe("PostPurchaseSurvey", () => {
  it("asks for an answer before submitting", () => {
    const f = mockFetch(ok({}));
    render(<PostPurchaseSurvey orderId="o1" />);
    fireEvent.click(screen.getByText("Submit"));
    expect(screen.getByRole("alert").textContent).toMatch(/Pick an option/);
    expect(f).not.toHaveBeenCalled();
  });

  it("a birthday needs the consent tick", () => {
    const f = mockFetch(ok({}));
    render(<PostPurchaseSurvey orderId="o1" />);
    fireEvent.change(screen.getByLabelText("Birthday"), { target: { value: "1998-05-17" } });
    fireEvent.click(screen.getByText("Submit"));
    expect(screen.getByRole("alert").textContent).toMatch(/tick the box/);
    expect(f).not.toHaveBeenCalled();
  });

  it("sends source + birthday + consent; analytics carries the age group but not the birthday", async () => {
    const f = mockFetch(ok({ ageGroup: "25-34" }));
    render(<PostPurchaseSurvey orderId="o1" />);
    fireEvent.click(screen.getByText("Instagram"));
    fireEvent.change(screen.getByLabelText("Birthday"), { target: { value: "1998-05-17" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByText("Submit"));
    await waitFor(() => expect(screen.getByText("Thank you!")).toBeTruthy());
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://api.test/order-survey/o1");
    expect(JSON.parse(init.body)).toEqual({ source: "instagram", dob: "1998-05-17", marketingConsent: true });
    expect(events).toEqual([{ name: "answered", orderId: "o1", source: "instagram", hasBirthday: true, ageGroup: "25-34" }]);
    expect(JSON.stringify(events)).not.toContain("1998");
  });

  it("a source alone goes without a birthday and without consent", async () => {
    const f = mockFetch(ok({ ageGroup: null }));
    render(<PostPurchaseSurvey orderId="o1" />);
    fireEvent.click(screen.getByText("Google search"));
    fireEvent.click(screen.getByText("Submit"));
    await waitFor(() => expect(screen.getByText("Thank you!")).toBeTruthy());
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ source: "google", marketingConsent: false });
  });

  it("shows the server's message when saving fails and stays open", async () => {
    mockFetch({ ok: false, json: async () => ({ message: "This order is not paid yet." }) });
    render(<PostPurchaseSurvey orderId="o1" />);
    fireEvent.click(screen.getByText("YouTube"));
    fireEvent.click(screen.getByText("Submit"));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/not paid yet/));
    expect(screen.queryByText("Thank you!")).toBeNull();
  });

  it("skip hides it for good on this device", () => {
    const { unmount } = render(<PostPurchaseSurvey orderId="o1" />);
    fireEvent.click(screen.getByText("Skip"));
    expect(screen.queryByText("Submit")).toBeNull();
    expect(events).toEqual([{ name: "skipped", orderId: "o1" }]);
    unmount();
    render(<PostPurchaseSurvey orderId="o1" />);
    expect(screen.queryByText("Submit")).toBeNull();
  });
});
