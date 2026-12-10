// src/api/setupAxios.ts
// Se importa PRIMERO en main.tsx. Agrega el token de la sesión a todas las
// llamadas al backend, también a las instancias de axios.create().
import axios, { AxiosInstance } from "axios";

const API_URL: string =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const preparar = (instancia: AxiosInstance) => {
  instancia.interceptors.request.use((config) => {
    const url = instancia.getUri({ baseURL: config.baseURL, url: config.url });
    // Solo a nuestro backend: el token no debe llegar a otros servidores
    if (url === API_URL || url.startsWith(`${API_URL}/`)) {
      const token = sessionStorage.getItem("token");
      if (token) config.headers.set("Authorization", `Bearer ${token}`);
      else config.headers.delete("Authorization");
    }
    return config;
  });

  instancia.interceptors.response.use(undefined, (error) => {
    const url: string = error.config?.url || "";
    const enviado = error.config?.headers?.Authorization;
    const actual = sessionStorage.getItem("token");
    // Sesión vencida. Se compara el token para que una respuesta atrasada
    // de la sesión anterior no cierre la nueva.
    if (
      error.response?.status === 401 &&
      actual &&
      enviado === `Bearer ${actual}` &&
      !url.includes("/login/")
    ) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("userData");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  });
};

preparar(axios);

const crear = axios.create.bind(axios);
axios.create = ((config) => {
  const instancia = crear(config);
  preparar(instancia);
  return instancia;
}) as typeof axios.create;
