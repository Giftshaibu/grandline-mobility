import { expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
vi.mock("../src/lib/business-api", () => ({ businessRequest: vi.fn() }));
import { businessRequest } from "../src/lib/business-api";
import { SavedApplicationPhoto } from "../src/components/saved-application-photo";

it("automatically loads an owner-authorized preview and never sends the session token to the image", async () => {
  vi.mocked(businessRequest).mockResolvedValue({ url: "https://storage.example.test/private-photo?signature=test", expiresAt: "2026-11-06T12:00:00Z" });
  render(<SavedApplicationPhoto product="mobility" applicationId="application" mediaId="photo" filename="photo.jpg" session={{ staff: false, getToken: async () => "private-token" }} />);
  const image = await screen.findByRole("img", { name: "Saved photo: photo.jpg" });
  expect(businessRequest).toHaveBeenCalledWith("/mobility/applications/application/media/photo/read", expect.anything(), expect.any(Function));
  expect(image.getAttribute("src")).not.toContain("private-token");
  expect(image).toHaveAttribute("referrerpolicy", "no-referrer");
  fireEvent.error(image);
  expect(screen.getByRole("alert")).toHaveTextContent("expired");
  fireEvent.click(screen.getByRole("button", { name: "Retry photo: photo.jpg" }));
  expect(await screen.findByRole("img", { name: "Saved photo: photo.jpg" })).toBeInTheDocument();
});
