import { describe, it, expect } from "vitest";
import { productSchema, categorySchema, pageNumber } from "@/lib/catalog";
const draft = {
  name: "Everyday tee",
  description: "Cotton",
  price_cents: 3200,
  category_id: null,
  kind: "clothing",
  image_url: "",
  checkout_url: "",
  status: "draft",
  featured: false,
};
describe("Owner catalog rules", () => {
  it("allows an owner to save a private draft without an image", () => {
    expect(productSchema.safeParse(draft).success).toBe(true);
  });
  it("requires an image before publishing a product", () => {
    expect(productSchema.safeParse({ ...draft, status: "published" }).success).toBe(false);
  });
  it("accepts a published product with an uploaded image", () => {
    expect(
      productSchema.safeParse({
        ...draft,
        status: "published",
        image_url: "123e4567-e89b-12d3-a456-426614174000.jpg",
      }).success,
    ).toBe(true);
  });
  it("rejects negative prices", () => {
    expect(productSchema.safeParse({ ...draft, price_cents: -1 }).success).toBe(false);
  });
  it("rejects non-HTTPS checkout links", () => {
    expect(productSchema.safeParse({ ...draft, checkout_url: "javascript:alert(1)" }).success).toBe(
      false,
    );
  });
  it("allows a valid HTTPS checkout link", () => {
    expect(
      productSchema.safeParse({ ...draft, checkout_url: "https://checkout.example.com/item" })
        .success,
    ).toBe(true);
  });
  it("requires a real category name", () => {
    expect(categorySchema.safeParse({ name: "   ", description: "" }).success).toBe(false);
  });
  it("clamps invalid pagination values", () => {
    expect(pageNumber(-4)).toBe(1);
    expect(pageNumber(Number.NaN)).toBe(1);
    expect(pageNumber(2.5)).toBe(2);
  });
});
