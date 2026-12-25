import axios from "axios";
import api, { UPLOAD_TIMEOUT } from "./api";

export const UploadService = {
  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await api.post("/upload/image", formData, {
      timeout: UPLOAD_TIMEOUT,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },
};

export function uploadErrorMessage(error: unknown): string {
  const message = axios.isAxiosError(error) ? error.response?.data?.message : null;
  return message || "Tải ảnh lên thất bại!";
}
