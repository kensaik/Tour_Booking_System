import api, { UPLOAD_TIMEOUT } from "./api";

export const AdminService = {
  getDestinations: async () => {
    const response = await api.get("/admin/destinations");
    return response.data;
  },

  createDestination: async (data: Record<string, unknown>) => {
    const response = await api.post("/admin/destinations", data, { timeout: UPLOAD_TIMEOUT });
    return response.data;
  },

  updateDestination: async (id: number | string, data: Record<string, unknown>) => {
    const response = await api.put(`/admin/destinations/${id}`, data, {
      timeout: UPLOAD_TIMEOUT,
    });
    return response.data;
  },

  deleteDestination: async (id: number | string) => {
    const response = await api.delete(`/admin/destinations/${id}`);
    return response.data;
  },

  getCompanies: async (status?: string) => {
    const params = status ? { status } : {};
    const response = await api.get("/admin/companies", { params });
    return response.data;
  },

  approveCompany: async (id: number | string) => {
    const response = await api.put(`/admin/companies/${id}/approve`);
    return response.data;
  },

  updateCommission: async (id: number | string, commission_rate: number) => {
    const response = await api.put(`/admin/companies/${id}/commission`, { commission_rate });
    return response.data;
  },

  toggleStatus: async (id: number | string) => {
    const response = await api.put(`/admin/companies/${id}/toggle-status`);
    return response.data;
  },

  createCompany: async (data: Record<string, unknown>) => {
    const response = await api.post("/auth/register", { ...data, role: "company" });
    return response.data;
  },

  getContactMessages: async () => {
    const response = await api.get("/admin/contact-messages");
    return response.data;
  },

  setContactMessageHandled: async (id: number, is_handled: boolean) => {
    const response = await api.put(`/admin/contact-messages/${id}`, { is_handled });
    return response.data;
  },

  getReviews: async (page = 1, is_hidden?: boolean) => {
    const response = await api.get("/admin/reviews", {
      params: { page, page_size: 20, is_hidden },
    });
    return response.data;
  },

  setReviewHidden: async (id: number, is_hidden: boolean) => {
    const response = await api.put(`/admin/reviews/${id}`, { is_hidden });
    return response.data;
  },

  getStats: async () => {
    const response = await api.get("/admin/stats");
    return response.data;
  },
};
