import api from "./api";

export const CompanyService = {
  updateProfile: async (data: { company_name: string; description: string }) => {
    const response = await api.put("/company/profile", data);
    return response.data;
  },

  getMyTours: async () => {
    const response = await api.get("/company/tours");
    return response.data;
  },

  createTour: async (data: Record<string, unknown>) => {
    const response = await api.post("/company/tours", data);
    return response.data;
  },

  getTourDetail: async (id: number | string) => {
    const response = await api.get(`/company/tours/${id}`);
    return response.data;
  },

  updateTour: async (id: number | string, data: Record<string, unknown>) => {
    const response = await api.put(`/company/tours/${id}`, data);
    return response.data;
  },

  deleteTour: async (id: number | string) => {
    const response = await api.delete(`/company/tours/${id}`);
    return response.data;
  },

  addItinerary: async (tourId: number | string, data: Record<string, unknown>) => {
    const response = await api.post(`/company/tours/${tourId}/itineraries`, data);
    return response.data;
  },

  modifyItinerary: async (
    id: number | string,
    data: Record<string, unknown>,
    method: "PUT" | "DELETE",
  ) => {
    const config = method === "DELETE" ? { method: "DELETE" } : { method: "PUT", data };
    const response = await api(`/company/itineraries/${id}`, config);
    return response.data;
  },

  getCompanyDepartures: async () => {
    const response = await api.get("/company/departures");
    return response.data;
  },

  getDeparture: async (id: number | string) => {
    const response = await api.get(`/company/departures/${id}`);
    return response.data;
  },

  updateDeparture: async (id: number | string, data: Record<string, unknown>) => {
    const response = await api.put(`/company/departures/${id}`, data);
    return response.data;
  },

  addDeparture: async (tourId: number | string, data: Record<string, unknown>) => {
    const response = await api.post(`/company/tours/${tourId}/departures`, data);
    return response.data;
  },

  deleteDeparture: async (id: number | string) => {
    const response = await api.delete(`/company/departures/${id}`);
    return response.data;
  },

  getCompanyBookings: async (params?: { status?: string; departure_id?: string | number }) => {
    const response = await api.get("/company/bookings", { params });
    return response.data;
  },

  getReviews: async (page = 1) => {
    const response = await api.get("/company/reviews", { params: { page, page_size: 20 } });
    return response.data;
  },

  replyToReview: async (id: number, content: string) => {
    const response = await api.put(`/company/reviews/${id}/reply`, { content });
    return response.data;
  },

  getBookingDetail: async (id: number | string) => {
    const response = await api.get(`/company/bookings/${id}`);
    return response.data;
  },

  markRefunded: async (id: number | string) => {
    const response = await api.put(`/company/bookings/${id}/refund`);
    return response.data;
  },

  updateBookingStatus: async (id: number | string, status: string) => {
    const response = await api.put(`/company/bookings/${id}/status`, {
      booking_status: status.toUpperCase(),
    });
    return response.data;
  },
};
