import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { DeleteListingButton } from "@grandline/ui/delete-listing";
const reference = "GL-FIXTURE-123";
const props = { baseUrl: "https://api.example.test", kind: "vehicle" as const, id: "12345678-1234-4234-8234-123456789012", reference, title: "Published fixture", getToken: async () => "current-token", onDeleted: vi.fn() };
beforeEach(() => {
  props.onDeleted.mockClear();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
afterEach(() => vi.unstubAllGlobals());
it("requires a reason and exact reference and explicitly confirms linked activity deletion", async () => {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ deleted: true }), { status: 200 }));vi.stubGlobal("fetch", fetch);
  render(<DeleteListingButton {...props}/>);
  fireEvent.click(screen.getByRole("button", { name: "Delete listing", exact: true }));
  expect(screen.getByText(/linked customer enquiries, listing payments/)).toBeVisible();
  const confirm=screen.getByRole("button", { name: "Permanently delete" });expect(confirm).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Remove duplicate" } });
  expect(confirm).toBeDisabled();
  fireEvent.change(screen.getByLabelText(`Type ${reference} to confirm`), { target: { value: reference } });
  fireEvent.click(confirm);
  await waitFor(() => expect(props.onDeleted).toHaveBeenCalledTimes(1));
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/staff/listings/vehicle/"), expect.objectContaining({ method: "DELETE", body: JSON.stringify({ reference, reason: "Remove duplicate", deleteLinkedActivity: true }) }));
});
it("retains the confirmation and reports a failure without removing the card", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { message: "Deletion rolled back. Retry." } }), { status: 409 })));
  render(<DeleteListingButton {...props}/>);
  fireEvent.click(screen.getByRole("button", { name: "Delete listing", exact: true }));
  fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Remove duplicate" } });
  fireEvent.change(screen.getByLabelText(`Type ${reference} to confirm`), { target: { value: reference } });
  fireEvent.click(screen.getByRole("button", { name: "Permanently delete" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Deletion rolled back");
  expect(props.onDeleted).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Reason")).toHaveValue("Remove duplicate");
});
