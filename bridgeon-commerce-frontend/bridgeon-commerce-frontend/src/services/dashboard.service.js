import api from "./api";

export const dashboardService = {
  get: (resource) => api.get(`/user/${resource}`).then(response => response.data.data),
  updateProfile: (profile) => api.put("/user/profile", profile).then(response => response.data.data.user),
};
