import api from "./api";

export const PublicService = {
  getDestinations: async () => {
    const response = await api.get("/public/destinations");
    return response.data;
  },

  getTours: async (params?: {
    destination_id?: string | number;
    keyword?: string;
    date?: string;
    guests?: string | number;
  }) => {
    const response = await api.get("/public/tours", { params });
    return response.data;
  },

  getTourDetail: async (id: string | number) => {
    const response = await api.get(`/public/tours/${id}`);
    return response.data;
  },

  getTourReviews: async (id: string | number, page = 1) => {
    const response = await api.get(`/public/tours/${id}/reviews`, {
      params: { page, page_size: 5 },
    });
    return response.data;
  },

  sendContactMessage: async (data: { name: string; email: string; message: string }) => {
    const response = await api.post("/public/contact", data);
    return response.data;
  },
};
