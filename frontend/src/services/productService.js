import api, { extractFilenameFromHeader, triggerBlobDownload } from './api';

export const productService = {
  async getProducts(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const { data } = await api.get('/products', { params: cleanParams });
    return data;
  },

  async getProductById(id) {
    const { data } = await api.get(`/products/${id}`);
    return data;
  },

  async createProduct(formData, onUploadProgress) {
    const { data } = await api.post('/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return data;
  },

  async updateProduct(id, payload, onUploadProgress) {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put(`/products/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      onUploadProgress,
    });
    return data;
  },

  async deleteProduct(id) {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },

  async uploadImages(productId, formData, onUploadProgress) {
    const { data } = await api.post(`/products/${productId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return data;
  },

  async deleteImage(productId, imageId) {
    const { data } = await api.delete(`/products/${productId}/images/${imageId}`);
    return data;
  },

  async setFeaturedImage(productId, imageId) {
    const { data } = await api.patch(`/products/${productId}/images/${imageId}/featured`);
    return data;
  },

  async downloadSingleImage(productId, imageId, fallbackFilename = 'image.jpg') {
    const response = await api.get(`/products/${productId}/download/${imageId}`, {
      responseType: 'blob',
    });
    const filename = extractFilenameFromHeader(
      response.headers['content-disposition'],
      fallbackFilename
    );
    triggerBlobDownload(response.data, filename);
  },

  async downloadAllImagesZip(productId, fallbackSlug = 'product') {
    const response = await api.get(`/products/${productId}/download-all`, {
      responseType: 'blob',
    });
    const filename = extractFilenameFromHeader(
      response.headers['content-disposition'],
      `${fallbackSlug}-images.zip`
    );
    triggerBlobDownload(response.data, filename);
  },

  async exportCsv(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const response = await api.get('/products/export', {
      params: cleanParams,
      responseType: 'blob',
    });
    const filename = extractFilenameFromHeader(
      response.headers['content-disposition'],
      `product-catalog-${new Date().toISOString().slice(0, 10)}.csv`
    );
    triggerBlobDownload(response.data, filename);
  },
};
