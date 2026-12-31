import { expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BusinessPhotos } from "../src/components/business-photos";
import { businessRequest } from "../src/lib/business-api";
vi.mock("../src/lib/business-api", async original => ({ ...await original<typeof import("../src/lib/business-api")>(), businessRequest: vi.fn() }));
const session = { scope: "owner", staff: false, getToken: async () => "test" };
const photo = { id: "photo", status: "pending", originalFilename: "Workshop.jpg" };
beforeEach(() => vi.resetAllMocks());
it("waits for completion before requesting a preview and retries an image failure", async () => {
 vi.mocked(businessRequest).mockResolvedValue({url:"https://example.test/photo.jpg"});
 const view = render(<BusinessPhotos path="/businesses/test" session={session} media={[photo]} selected={[]} onChange={vi.fn()}/>);
 expect(businessRequest).not.toHaveBeenCalled();
 // A completed reservation can arrive while the component remains mounted.
 view.rerender(<BusinessPhotos path="/businesses/test" session={session} media={[{...photo,status:"uploaded"}]} selected={[photo.id]} onChange={vi.fn()}/>);
 const image = await screen.findByRole("img",{name:photo.originalFilename});
 fireEvent.error(image);
 fireEvent.click(screen.getByRole("button",{name:"Retry photo preview"}));
 await waitFor(() => expect(businessRequest).toHaveBeenCalledTimes(2));
 expect(await screen.findByRole("img",{name:photo.originalFilename})).toBeInTheDocument();
});
it("shows a retry when signing a private photo fails", async () => {
 vi.mocked(businessRequest).mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce({url:"https://example.test/photo.jpg"});
 render(<BusinessPhotos path="/businesses/test" session={session} media={[{...photo,status:"uploaded"}]} selected={[photo.id]} onChange={vi.fn()}/>);
 fireEvent.click(await screen.findByRole("button",{name:"Retry photo preview"}));
 expect(await screen.findByRole("img",{name:photo.originalFilename})).toBeInTheDocument();
});
