// src/api/SalesControlapi.ts
import axios from "axios";
import { getStoredUserData } from "./loginapi";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ============================================
// TIPOS BACKEND
// ============================================
export interface BackendSaleRecord {
  id: string;
  fecha: string;
  cliente?: string;
  empleado: string;
  sucursal: string;
  tipo: "producto" | "servicio";
  detalle: string;
  subtotal: string;
  descuento: string;
  total: string;
  formaPago: "efectivo" | "qr" | "mixto";
  efectivo?: number | string;
  qr?: number | string;
  descripcionDescuento?: string;
  justificacionDescuento?: string;
  detalle_pago?: string;
  items?: any[];
}

// ============================================
// TIPOS FRONTEND
// ============================================
export interface SaleItem {
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface SaleRecord {
  id: string;
  fecha: string;
  cliente?: string;
  empleado: string;
  sucursal: string;
  tipo: "producto" | "servicio";
  detalle: string;
  items?: SaleItem[];
  subtotal: number;
  descuento: number;
  total: number;
  formaPago: "efectivo" | "qr" | "mixto";
  efectivo?: number;
  qr?: number;
  descripcionDescuento?: string;
  justificacionDescuento?: string;
}

export interface Sucursal {
  id: string;
  name: string;
}

export interface Empleado {
  id: string;
  nombre: string;
  sucursalId?: string | null;
  rol?: string;
}

export interface SalesPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  totalProductos?: number;
  totalServicios?: number;
}

export interface SalesResponse {
  sales: SaleRecord[];
  pagination: SalesPagination;
}

export interface FilterTotals {
  totalGeneral: number;
  efectivoGeneral: number;
  qrGeneral: number;
  totalProductos: number;
  efectivoProductos: number;
  qrProductos: number;
  totalServicios: number;
  efectivoServicios: number;
  qrServicios: number;
}

export interface ResumenDetallado {
  productos: {
    items: { nombre: string; cantidad: number }[];
    totalGeneral: number;
    totalEfectivo: number;
    totalQr: number;
  };
  servicios: {
    items: { nombre: string; cantidad: number }[];
    totalGeneral: number;
    totalEfectivo: number;
    totalQr: number;
  };
}

export interface AnularVentaResponse {
  success: boolean;
  message: string;
  ventaId: number;
  tipo: "producto" | "servicio";
}

export interface SalesFilters {
  dateFilterType?:
    | "all"
    | "specific"
    | "range"
    | "today"
    | "yesterday"
    | "thisWeek"
    | "lastWeek"
    | "thisMonth"
    | "lastMonth";
  specificDate?: string;
  startDate?: string;
  endDate?: string;
  sucursal?: string;
  empleadoId?: string;
  metodoPago?: "efectivo" | "qr" | "mixto" | "all";
  tipo?: "producto" | "servicio";
  page?: number;
  pageSize?: number;
}

// ============================================
// AXIOS INSTANCE
// ============================================
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ============================================
// HELPERS DE FILTROS FORZADOS
// ============================================
function withForcedSucursal(filters: SalesFilters): SalesFilters {
  const userData = getStoredUserData();
  if (!userData) return filters;

  const rol = (userData.rol || "").toLowerCase().trim();
  if (rol === "admin" || rol === "superadmin") return filters;

  if (userData.idsucursal) {
    return { ...filters, sucursal: userData.idsucursal.toString() };
  }
  return filters;
}

function withForcedEmpleado(filters: SalesFilters): SalesFilters {
  const userData = getStoredUserData();
  if (!userData) return filters;

  const rol = (userData.rol || "").toLowerCase().trim();
  if (rol === "recepcionista") {
    const usuarioForzado =
      userData.idusuario != null
        ? userData.idusuario.toString()
        : userData.idpersona != null
        ? userData.idpersona.toString()
        : null;

    if (usuarioForzado) {
      return { ...filters, empleadoId: usuarioForzado };
    }
  }
  return filters;
}

function applyForcedFilters(filters: SalesFilters): SalesFilters {
  return withForcedEmpleado(withForcedSucursal(filters));
}

function buildQueryParams(filters: SalesFilters): Record<string, any> {
  const params: Record<string, any> = {};
  if (filters.dateFilterType) params.dateFilterType = filters.dateFilterType;
  if (filters.specificDate) params.specificDate = filters.specificDate;
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;
  if (filters.sucursal && filters.sucursal !== "all")
    params.sucursal = filters.sucursal;
  if (filters.empleadoId && filters.empleadoId !== "all")
    params.empleadoId = filters.empleadoId;
  if (filters.metodoPago && filters.metodoPago !== "all")
    params.metodoPago = filters.metodoPago;
  if (filters.tipo) params.tipo = filters.tipo;
  return params;
}

// ============================================
// PARSE DETALLE_PAGO
// ============================================
const parseDetallePago = (
  detallePago: string | undefined,
  total: number,
  formaPago: string
): { efectivo: number; qr: number } => {
  if (!detallePago) {
    if (formaPago === "efectivo") return { efectivo: total, qr: 0 };
    if (formaPago === "qr") return { efectivo: 0, qr: total };
    if (formaPago === "mixto") return { efectivo: total / 2, qr: total / 2 };
    return { efectivo: 0, qr: 0 };
  }

  let efectivo = 0;
  const eMatch = detallePago.match(
    /(?:efectivo|Efectivo)\s*[:=]?\s*(?:Bs\.?)?\s*([\d.,]+)/i
  );
  if (eMatch) efectivo = parseFloat(eMatch[1].replace(",", ".")) || 0;

  let qr = 0;
  const qMatch = detallePago.match(
    /(?:QR|qr|Q\.R\.)\s*[:=]?\s*(?:Bs\.?)?\s*([\d.,]+)/i
  );
  if (qMatch) qr = parseFloat(qMatch[1].replace(",", ".")) || 0;

  if (formaPago === "mixto" && efectivo === 0 && qr === 0 && total > 0) {
    efectivo = total / 2;
    qr = total / 2;
  }

  return { efectivo, qr };
};

// ============================================
// GET SALES
// ============================================
export const getSales = async (
  filters: SalesFilters = {},
  page: number = 1,
  pageSize: number = 20
): Promise<SalesResponse> => {
  try {
    const appliedFilters = applyForcedFilters(filters);
    const params = buildQueryParams(appliedFilters);
    params.page = page;
    params.pageSize = pageSize;

    const response = await api.get<{
      sales: BackendSaleRecord[];
      pagination: SalesPagination;
    }>("/sales", { params });

    const processedSales = response.data.sales.map(
      (sale: BackendSaleRecord): SaleRecord => {
        const total = parseFloat(sale.total) || 0;

        let efectivo =
          typeof sale.efectivo === "number"
            ? sale.efectivo
            : typeof sale.efectivo === "string"
            ? parseFloat(sale.efectivo) || 0
            : 0;

        let qr =
          typeof sale.qr === "number"
            ? sale.qr
            : typeof sale.qr === "string"
            ? parseFloat(sale.qr) || 0
            : 0;

        if (sale.formaPago === "mixto" && efectivo === 0 && qr === 0) {
          const parsed = parseDetallePago(
            sale.detalle_pago,
            total,
            sale.formaPago
          );
          efectivo = parsed.efectivo;
          qr = parsed.qr;
        }

        return {
          id: sale.id.toString(),
          fecha: sale.fecha,
          cliente: sale.cliente,
          empleado: sale.empleado,
          sucursal: sale.sucursal,
          tipo: sale.tipo,
          detalle: sale.detalle,
          items: sale.items,
          subtotal:
            typeof sale.subtotal === "string"
              ? parseFloat(sale.subtotal)
              : sale.subtotal,
          descuento:
            typeof sale.descuento === "string"
              ? parseFloat(sale.descuento)
              : sale.descuento,
          total,
          formaPago: sale.formaPago,
          efectivo,
          qr,
          descripcionDescuento: sale.descripcionDescuento,
          justificacionDescuento:
            sale.justificacionDescuento || sale.descripcionDescuento,
        };
      }
    );

    return {
      sales: processedSales,
      pagination: response.data.pagination,
    };
  } catch (error: any) {
    console.error("Error en getSales:", error);
    throw new Error(
      error.response?.data?.message || "Error al obtener las ventas"
    );
  }
};

// ============================================
// GET TOTAL SALES
// ============================================
export const getTotalSales = async (
  filters: SalesFilters = {}
): Promise<FilterTotals> => {
  try {
    const appliedFilters = applyForcedFilters(filters);
    const params = buildQueryParams(appliedFilters);

    const response = await api.get<FilterTotals>("/sales/totals", { params });
    return response.data;
  } catch (error: any) {
    console.error("Error en getTotalSales:", error);
    throw new Error(
      error.response?.data?.message || "Error al obtener los totales"
    );
  }
};

// ============================================
// GET RESUMEN DETALLADO
// ============================================
export const getResumenDetallado = async (
  filters: SalesFilters = {}
): Promise<ResumenDetallado> => {
  try {
    const appliedFilters = applyForcedFilters(filters);
    const params = buildQueryParams(appliedFilters);

    const response = await api.get<ResumenDetallado>("/sales/resumen", {
      params,
    });
    return response.data;
  } catch (error: any) {
    console.error("Error en getResumenDetallado:", error);
    throw new Error(
      error.response?.data?.message || "Error al obtener el resumen"
    );
  }
};

// ============================================
// GET SUCURSALES
// ============================================
export const getSucursales = async (): Promise<Sucursal[]> => {
  try {
    const response = await api.get<Sucursal[]>("/sales/sucursales/list");
    return response.data;
  } catch (error: any) {
    console.error("Error en getSucursales:", error);
    throw new Error(
      error.response?.data?.message || "Error al obtener sucursales"
    );
  }
};

// ============================================
// GET EMPLEADOS
// ============================================
export const getEmpleados = async (
  sucursal?: string
): Promise<Empleado[]> => {
  try {
    const params: Record<string, any> = {};
    if (sucursal && sucursal !== "all") params.sucursal = sucursal;

    const response = await api.get<Empleado[]>("/sales/empleados/list", {
      params,
    });
    return response.data;
  } catch (error: any) {
    console.error("Error en getEmpleados:", error);
    throw new Error(
      error.response?.data?.message || "Error al obtener empleados"
    );
  }
};

// ============================================
// GET SALE DETAILS
// ============================================
export const getSaleDetails = async (
  id: string,
  tipo: "producto" | "servicio"
): Promise<SaleRecord> => {
  try {
    const response = await api.get<BackendSaleRecord>(`/sales/${id}`, {
      params: { tipo },
    });
    const sale = response.data;
    const total = parseFloat(sale.total) || 0;

    let efectivo =
      typeof sale.efectivo === "number"
        ? sale.efectivo
        : typeof sale.efectivo === "string"
        ? parseFloat(sale.efectivo) || 0
        : 0;

    let qr =
      typeof sale.qr === "number"
        ? sale.qr
        : typeof sale.qr === "string"
        ? parseFloat(sale.qr) || 0
        : 0;

    if (sale.formaPago === "mixto" && efectivo === 0 && qr === 0) {
      const parsed = parseDetallePago(
        sale.detalle_pago,
        total,
        sale.formaPago
      );
      efectivo = parsed.efectivo;
      qr = parsed.qr;
    }

    return {
      id: sale.id.toString(),
      fecha: sale.fecha,
      cliente: sale.cliente,
      empleado: sale.empleado,
      sucursal: sale.sucursal,
      tipo: sale.tipo,
      detalle: sale.detalle,
      items: sale.items,
      subtotal:
        typeof sale.subtotal === "string"
          ? parseFloat(sale.subtotal)
          : sale.subtotal,
      descuento:
        typeof sale.descuento === "string"
          ? parseFloat(sale.descuento)
          : sale.descuento,
      total,
      formaPago: sale.formaPago,
      efectivo,
      qr,
      descripcionDescuento: sale.descripcionDescuento,
      justificacionDescuento:
        sale.justificacionDescuento || sale.descripcionDescuento,
    };
  } catch (error: any) {
    console.error("Error en getSaleDetails:", error);
    throw new Error(
      error.response?.data?.message || "Error al obtener el detalle"
    );
  }
};

// ============================================
// ANULAR VENTA
// ============================================
export const anularVenta = async (
  id: string,
  tipo: "producto" | "servicio"
): Promise<AnularVentaResponse> => {
  try {
    // El backend lee el tipo como "type" (antes se enviaba "tipo" y respondía 400)
    const response = await api.delete<AnularVentaResponse>(`/sales/${id}`, {
      params: { type: tipo },
    });
    return response.data;
  } catch (error: any) {
    console.error("Error en anularVenta:", error);
    throw new Error(
      error.response?.data?.error ||
        error.response?.data?.message ||
        "Error al anular la venta"
    );
  }
};