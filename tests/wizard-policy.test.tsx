import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MobilityApplicationFlow } from "../src/components/mobility-application";

const saved = vi.hoisted(() => ({
  resumed: false,
  application: {
    id: "draft",
    status: "draft",
    media: [
      { id: "photo", originalFilename: "workshop.jpg", status: "uploaded" },
    ],
  },
}));
vi.mock("../src/lib/config", async (original) => ({
  ...(await original<typeof import("../src/lib/config")>()),
  clerkKey: "fixture",
  liveMobility: true,
}));
vi.mock("@clerk/tanstack-react-start", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: true, userId: "owner" }),
}));
vi.mock("../src/components/auth", () => ({ AccountControl: () => null }));
vi.mock("../src/components/saved-application-photo", () => ({
  SavedApplicationPhoto: ({ filename }: { filename: string }) => (
    <span>{filename}</span>
  ),
}));
vi.mock("../src/lib/use-saved-application", () => ({
  useSavedApplication: () => ({
    selectedMedia: ["photo"], setSelectedMedia: vi.fn(),
    ready: true,
    editable: true,
    busy: false,
    publishPhone: false,
    execute: vi.fn(),
    businessId: "",
    businesses: [{ id: "shop", name: "Workshop" }],
    application: saved.resumed ? saved.application : null,
  }),
}));

const fields = [
  { type: "logistics" },
  {
    businessType: "company",
    areas: "Lilongwe",
    name: "Fixture Workshop",
    location: "Lilongwe",
    description: "Local workshop and deliveries",
  },
  {
    title: "City deliveries",
    category: "delivery",
    terms: "Packaged goods only",
  },
  {},
  {
    contactName: "Fixture Owner",
    phone: "+265999000000",
    email: "owner@example.test",
  },
];

it.each([false, true])(
  "walks six steps with one truthful caption and step-specific controls (saved=%s)",
  (resumed) => {
    saved.resumed = resumed;
    const { container } = render(<MobilityApplicationFlow />);
    for (let step = 0; step < 6; step++) {
      expect(container.querySelector(".draft-controls")).toBeNull();
      const captions = container.querySelectorAll(".grandline-step-caption");
      expect(captions).toHaveLength(1);
      const note = !resumed
        ? "not saved yet"
        : step === 0
          ? "draft saved"
          : "unsaved changes";
      expect(captions[0]).toHaveTextContent(`Step ${step + 1} of 6 — ${note}`);
      expect(
        screen.getAllByText(/not saved yet|draft saved|unsaved changes/i),
      ).toHaveLength(1);
      // Step indices start at zero. An existing draft already has a business.
      expect(
        screen.queryAllByRole("combobox", { name: "Business" }),
      ).toHaveLength(!resumed && step === 1 ? 1 : 0);
      expect(
        screen.queryAllByRole("checkbox", {
          name: "Show my phone number on the public profile",
        }),
      ).toHaveLength(step === 4 ? 1 : 0);
      expect(
        screen.queryAllByRole("list", { name: "Saved photos" }),
      ).toHaveLength(resumed && step === 3 ? 1 : 0);
      expect(screen.queryAllByText("workshop.jpg")).toHaveLength(
        resumed && step === 3 ? 1 : 0,
      );
      expect(
        screen.queryAllByRole("button", { name: /^Submit\b/i }),
      ).toHaveLength(step === 5 ? 1 : 0);
      if (step === 5) break;
      for (const [key, value] of Object.entries(fields[step]!)) {
        fireEvent.change(document.getElementById("application-" + key)!, {
          target: { value },
        });
      }
      fireEvent.click(
        screen.getByRole("button", {
          name: step === 4 ? "Review" : "Continue",
        }),
      );
    }
  },
);
it("takes motorcycle operators straight from business details to photos, then reviews without email", () => {
 saved.resumed=false;
 const {container}=render(<MobilityApplicationFlow/>);
 const change=(key:string,value:string)=>fireEvent.change(document.getElementById("application-"+key)!,{target:{value}});
 change("type","bike-operator");
 fireEvent.click(screen.getByRole("button",{name:"Continue"}));
 for(const [key,value] of Object.entries({...fields[1],businessType:"individual"}))change(key,value);
 fireEvent.click(screen.getByRole("button",{name:"Continue"}));
 expect(screen.getByRole("heading",{name:"Photos"})).toBeInTheDocument();
 expect(container.querySelector(".grandline-step-caption")).toHaveTextContent("Step 3 of 5");
 fireEvent.click(screen.getByRole("button",{name:"Continue"}));
 expect(screen.getByLabelText("Contact email (optional)")).not.toBeRequired();
 change("contactName","Rider");change("phone","0991000000");
 fireEvent.click(screen.getByRole("button",{name:"Review"}));
 expect(screen.getByRole("heading",{name:"Review",exact:true})).toBeInTheDocument();
 expect(screen.queryByRole("heading",{name:"Offering details"})).not.toBeInTheDocument();
 expect(container.querySelector(".grandline-step-caption")).toHaveTextContent("Step 5 of 5");
});
