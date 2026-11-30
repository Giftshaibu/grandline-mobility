import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
vi.mock("../src/lib/business-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/business-api")>()),
  businessRequest: vi.fn(),
}));
import { businessRequest, ApiError } from "../src/lib/business-api";
import {
  saveApplicationPhotos,
  type PhotoSlot,
} from "../src/lib/save-application-photos";
const request = vi.mocked(businessRequest);
const id = "12345678-1234-4234-8234-123456789012";
beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("createImageBitmap", async () => ({
    width: 640,
    height: 480,
    close: vi.fn(),
  }));
  class TestXHR {
    upload = { onprogress: null };
    status = 0;
    responseText = "";
    timeout = 0;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;
    ontimeout: (() => void) | null = null;
    method = "";
    url = "";
    headers: Record<string, string> = {};
    response: Response | undefined;
    open(method: string, url: string) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader(name: string, value: string) {
      this.headers[name] = value;
    }
    getResponseHeader(name: string) {
      return this.response?.headers.get(name) ?? null;
    }
    send(body: BodyInit) {
      void fetch(this.url, { method: this.method, headers: this.headers, body })
        .then(async (response) => {
          this.response = response;
          this.status = response.status;
          this.responseText = await response.text();
          this.onload?.();
        })
        .catch(() => this.onerror?.());
    }
    abort() {
      this.onabort?.();
    }
  }
  vi.stubGlobal("XMLHttpRequest", TestXHR);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const file = () => new File(["photo"], "photo.jpg", { type: "image/jpeg" });
describe("explicit scoped photo saving", () => {
  it("uploads only to the signed URL without forwarding the Clerk token", async () => {
    const photo = file();
    const slots = new Map<File, PhotoSlot>();
    request
      .mockResolvedValueOnce({
        media: { id },
        upload: { url: "https://storage.example.test/signed" },
      })
      .mockResolvedValueOnce({});
    const fetcher = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}"));
    await saveApplicationPhotos(id, [photo], slots, "private-token");
    expect(slots.get(photo)?.uploaded).toBe(true);
    expect(fetcher).toHaveBeenCalledWith(
      "https://storage.example.test/signed",
      expect.objectContaining({
        method: "PUT",
        headers: { "x-upsert": "false" },
        body: expect.any(FormData),
      }),
    );
    expect(JSON.stringify(fetcher.mock.calls)).not.toContain("private-token");
  });
  it("recovers a completed storage upload after a lost response without uploading twice", async () => {
    const photo = file();
    const slots = new Map([[photo, { id, uploaded: false }]]);
    request.mockResolvedValueOnce({});
    const fetcher = vi.spyOn(globalThis, "fetch");
    await saveApplicationPhotos(id, [photo], slots, "token");
    expect(fetcher).not.toHaveBeenCalled();
    expect(slots.get(photo)?.uploaded).toBe(true);
    expect(request.mock.calls[0]?.[0]).toContain("/complete");
  });
  it("retries a reserved but missing storage object using its existing slot", async () => {
    const photo = file();
    const slots = new Map([[photo, { id, uploaded: false }]]);
    request
      .mockRejectedValueOnce(
        new ApiError(409, "PHOTO_NOT_READY", "Not uploaded"),
      )
      .mockResolvedValueOnce({
        upload: { url: "https://storage.example.test/retry" },
      })
      .mockResolvedValueOnce({});
    const fetcher = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}"));
    await saveApplicationPhotos(id, [photo], slots, "token");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(request.mock.calls.some((call) => call[0].endsWith("/media"))).toBe(
      false,
    );
    expect(slots.get(photo)?.uploaded).toBe(true);
  });
  it("preserves the pending slot on provider failure and does not report success", async () => {
    const photo = file();
    const slots = new Map<File, PhotoSlot>();
    request.mockImplementation(async (path) => {
      if (path.endsWith("/complete"))
        throw new ApiError(409, "PHOTO_NOT_READY", "Not uploaded");
      if (path.endsWith("/upload"))
        return { upload: { url: "https://storage.example.test/signed" } };
      return {
        media: { id },
        upload: { url: "https://storage.example.test/signed" },
      };
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 500 }),
    );
    await expect(
      saveApplicationPhotos(id, [photo], slots, "token"),
    ).rejects.toThrow("photo(s) were not attached");
    expect(slots.get(photo)?.uploaded).toBe(false);
  });
  it("does not bypass ownership errors while retrying", async () => {
    const photo = file();
    request.mockRejectedValueOnce(
      new ApiError(404, "APPLICATION_NOT_FOUND", "Not found"),
    );
    const fetcher = vi.spyOn(globalThis, "fetch");
    await expect(
      saveApplicationPhotos(
        id,
        [photo],
        new Map([[photo, { id, uploaded: false }]]),
        "token",
      ),
    ).rejects.toThrow("Not found");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("retires only local slots explicitly removed before this save", async () => {
    const photo = file();
    const slots = new Map([[photo, { id, uploaded: true }]]);
    request.mockResolvedValueOnce({});
    await saveApplicationPhotos(id, [], slots, "token");
    expect(slots.size).toBe(0);
    expect(request.mock.calls[0]?.[3]).toBe("DELETE");
    expect(request.mock.calls[0]?.[0]).toContain(`/media/${id}`);
  });
});

it("retries one selected file without retiring or retrying other failed slots", async () => {
  const first = file();
  const second = file();
  const otherId = "22345678-1234-4234-8234-123456789012";
  const slots = new Map([
    [first, { id, uploaded: false }],
    [second, { id: otherId, uploaded: false }],
  ]);
  request.mockResolvedValueOnce({});
  await saveApplicationPhotos(
    id,
    [first, second],
    slots,
    "token",
    undefined,
    undefined,
    [second],
  );
  expect(slots.get(first)?.uploaded).toBe(false);
  expect(slots.get(second)?.uploaded).toBe(true);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0]?.[0]).toContain(`/media/${otherId}/complete`);
});

it("renews API authentication between reservation and slow upload completion",async()=>{
  const photo=file();let clock=0;const seen:string[]=[];
  const getToken=async()=>clock<60000?"initial-token":"renewed-token";
  request.mockImplementation(async(path,_schema,source)=>{
    const token=typeof source==="function"?await source():source;seen.push(token!);
    if(path.endsWith("/media"))return {media:{id},upload:{url:"https://storage.example.test/signed"}};
    if(token!=="renewed-token")throw new ApiError(401,"UNAUTHENTICATED","expired token");
    return {};
  });
  vi.spyOn(globalThis,"fetch").mockImplementation(async()=>{clock=90000;return new Response("{}");});
  const slots=new Map<File,PhotoSlot>();await saveApplicationPhotos(id,[photo],slots,getToken);
  expect(seen).toEqual(["initial-token","renewed-token"]);expect(slots.get(photo)?.uploaded).toBe(true);
});
