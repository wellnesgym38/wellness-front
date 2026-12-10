// src/api/sidebarPasswordApi.ts
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}

const api = axios.create({
  baseURL: `${API_URL}/password`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export const changePassword = async (
  data: ChangePasswordRequest,
): Promise<ChangePasswordResponse> => {
  try {
    const response = await api.post<ChangePasswordResponse>(
      "/change",
      data,
    );
    return response.data;
  } catch (error: any) {
    console.error("Error changing password:", error);
    if (axios.isAxiosError(error) && error.response) {
      const errorMessage =
        error.response.data.message || "No se pudo cambiar la contraseña";
      throw new Error(errorMessage);
    }
    throw new Error("Error de conexión al servidor");
  }
};
