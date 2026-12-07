// src/api/sucursalesApi.ts
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export interface Sucursal {
  id: number;
  nombre: string;
  estado: number;
}

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("token");
  return { Authorization: `Bearer ${token}` };
};

export const getSucursalesActivas = async (): Promise<Sucursal[]> => {
  const response = await axios.get(`${API_URL}/sucursales`, {
    headers: getAuthHeaders(),
    timeout: 8000,
  });
  return response.data.sucursales || [];
};

export const getSucursalById = async (id: number): Promise<Sucursal | null> => {
  try {
    const response = await axios.get(`${API_URL}/sucursales/${id}`, {
      headers: getAuthHeaders(),
      timeout: 8000,
    });
    return response.data.sucursal || null;
  } catch {
    return null;
  }
};