import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Availability } from "../src/components/availability";
import { useEnquiry } from "../src/components/enquiry";
function Enquiry() {
  const enquiry = useEnquiry(undefined);
  return (
    <>
      {enquiry.button}
      {enquiry.dialog}
    </>
  );
}
describe("honest integration states", () => {
  it("shows unavailable support without claiming zero results", () => {
    render(<Availability result={{ state: "unavailable" }} />);
    expect(
      screen.getByText("Listings are temporarily unavailable."),
    ).toBeVisible();
    expect(screen.queryByText(/No providers match/)).not.toBeInTheDocument();
  });
  it("announces loading", () => {
    render(<Availability pending />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });
  it("provides a retry action on failure", () => {
    const retry = vi.fn();
    render(
      <Availability
        result={{ state: "error", reason: "network" }}
        retry={retry}
      />,
    );
    screen.getByRole("button", { name: "Try again" }).click();
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("alert")).toBeVisible();
  });
  it("renders missing detail without fabricating profile information", () => {
    render(<Availability result={{ state: "not-found" }} />);
    expect(screen.getByText("Listing not found")).toBeVisible();
  });
  it("offers no enquiry form when enquiries are unavailable", () => {
    render(<Enquiry />);
    expect(screen.queryByRole("button", { name: "Enquire" })).toBeNull();
    expect(screen.queryByLabelText("Your name")).toBeNull();
  });
});
