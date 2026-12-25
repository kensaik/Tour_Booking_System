import { afterEach, describe, expect, it, vi } from "vitest";
import { AxiosError, type AxiosResponse } from "axios";
import api, { UPLOAD_TIMEOUT } from "./api";
import { UploadService, uploadErrorMessage } from "./upload.service";

afterEach(() => vi.restoreAllMocks());

describe("UploadService", () => {
  it("gives a slow image upload more time than other requests", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { url: "https://img" } });
    const file = new File(["x"], "pic.png");
    await expect(UploadService.uploadImage(file)).resolves.toEqual({ url: "https://img" });
    expect(post.mock.calls[0][2]?.timeout).toBe(UPLOAD_TIMEOUT);
  });

  it("shows the reason sent by the server", () => {
    const response = { data: { message: "Chưa cấu hình Cloudinary" } } as AxiosResponse;
    const error = new AxiosError("fail", undefined, undefined, undefined, response);
    expect(uploadErrorMessage(error)).toBe("Chưa cấu hình Cloudinary");
  });

  it("falls back to a general message", () => {
    expect(uploadErrorMessage(new Error("network"))).toBe("Tải ảnh lên thất bại!");
  });
});
