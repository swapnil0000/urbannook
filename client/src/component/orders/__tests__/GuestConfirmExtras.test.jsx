import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const track = vi.fn();
vi.mock("../../../utils/analytics", () => ({ track: (...a) => track(...a) }));
vi.mock("../../../store/api/productsApi", () => ({
  useGetProductsQuery: () => ({
    data: { data: { listofPublishedProducts: [
      { productId: "a", productName: "Katana A", productImg: "a.webp", productCategory: "Anime", effectivePrice: 1499, soldLast7Days: 50 },
      { productId: "b", productName: "Katana B", productImg: "b.webp", productCategory: "Anime", effectivePrice: 999, soldLast7Days: 5 },
      { productId: "c", productName: "Lamp C", productImg: "c.webp", productCategory: "Lamp", effectivePrice: 1649, soldLast7Days: 10 },
      { productId: "d", productName: "Gone D", productImg: "d.webp", productCategory: "Decor", productStatus: "out_of_stock", soldLast7Days: 99 },
    ] } },
  }),
}));

import { SourceSurvey, MoreProducts } from "../GuestConfirmExtras";

beforeEach(() => { track.mockClear(); localStorage.clear(); });

describe("guest confirm extras", () => {
  it("records the chosen source once and then thanks the shopper", () => {
    render(<SourceSurvey orderId="o1" />);
    fireEvent.click(screen.getByText("Instagram"));
    expect(track).toHaveBeenCalledWith("post_purchase_survey", { order_id: "o1", source: "instagram" });
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("does not ask again for an order already answered", () => {
    localStorage.setItem("un_src_o1", "google");
    const { container } = render(<SourceSurvey orderId="o1" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows best sellers, one per category, never an out-of-stock product", () => {
    render(<MemoryRouter><MoreProducts orderId="o1" /></MemoryRouter>);
    expect(screen.getByText("Katana A")).toBeTruthy();
    expect(screen.queryByText("Katana B")).toBeNull();
    expect(screen.getByText("Lamp C")).toBeTruthy();
    expect(screen.queryByText("Gone D")).toBeNull();
  });
});
