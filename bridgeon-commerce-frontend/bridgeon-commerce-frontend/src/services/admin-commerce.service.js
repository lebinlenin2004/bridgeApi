import api from "./api";

const get = (path) => api.get(`/admin/${path}`).then(r => r.data.data);
const save = (path, value, id) => (id ? api.put(`/admin/${path}/${id}`, value) : api.post(`/admin/${path}`, value)).then(r => r.data.data);
const remove = (path, id) => api.delete(`/admin/${path}/${id}`).then(r => r.data.data);

export const adminCommerce = {
  get, save, remove,
  uploadImage: (file) => api.post("/admin/images", file, { headers: { "Content-Type": file.type } }).then(r => r.data.data.imageUrl),
};
