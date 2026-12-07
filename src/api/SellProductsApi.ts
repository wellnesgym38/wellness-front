// src/api/SellProductsApi.ts
import axios from "axios";
import { getStoredUserData } from "./loginapi";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface BackendProduct {
  idproducto: number;
  nombre: string;
  precio_venta: string;
  stock: number | null;
  sin_stock: boolean;
  imagen?: string | null;
  codigo_barras?: string | null;
}

export interface Product {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  sinStock: boolean;
  imagen?: string | null;
  codigoBarras?: string | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface PaymentMethod {
  type: "efectivo" | "qr" | "mixto";
  efectivo?: number;
  qr?: number;
}

export interface SaleRequest {
  productos: Array<{
    producto_id: number;
    cantidad: number;
    precio_unitario: number;
    subtotal: number;
  }>;
  subtotal: number;
  descuento: number;
  descripcion_descuento: string;
  total: number;
  forma_pago: "efectivo" | "qr" | "mixto";
  detalle_pago: string;
  monto_efectivo: number;
  monto_qr: number;
  cupon_codigo?: string;
}

export interface SaleResponse {
  idventa: number;
  mensaje: string;
}

export interface CashRegisterStatus {
  estado_caja_id: number | null;
  caja_id: number;
  estado: "abierta" | "cerrada";
  monto_inicial: number;
  monto_final: number;
  /** Saldo QR del turno */
  monto_qr?: number;
  usuario_id: number;
  nombre_caja?: string;
}

export interface ValidatedCoupon {
  id: string;
  codigo: string;
  tipo: "porcentaje" | "monto_fijo";
  valor: number;
  descripcion: string;
  fechaInicio: string;
  fechaExpiracion: string;
  usosMaximos: number;
  usosActuales: number;
  aplicableA: ("servicios" | "productos")[];
}

const api = axios.create({
  baseURL: `${API_URL}/sell-products`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const getUserId = (): number => {
  const userData = getStoredUserData();
  if (!userData) {
    throw new Error(
      "No se encontraron datos de usuario. Por favor, inicie sesión nuevamente."
    );
  }
  return userData.idusuario;
};

// 🆕 Lee la sucursal activa del sessionStorage (para admin)
const getSucursalId = (): number | null => {
  const userData = getStoredUserData();
  if (!userData) return null;
  return userData.idsucursal ?? null;
};

export const getProducts = async (
  sucursalId?: number | null
): Promise<Product[]> => {
  try {
    const userId = getUserId();
    const sucursal = sucursalId ?? getSucursalId();

    const response = await api.get<BackendProduct[]>(`/products`, {
      params: {
        userId,
        ...(sucursal ? { sucursalId: sucursal } : {}),
      },
    });

    return response.data.map((product) => {
      const stockValue = product.sin_stock ? 9999 : product.stock || 0;

      return {
        id: product.idproducto.toString(),
        nombre: product.nombre,
        precio: parseFloat(product.precio_venta),
        stock: stockValue,
        sinStock: product.sin_stock,
        imagen: product.imagen || null,
        codigoBarras: product.codigo_barras || null,
      };
    });
  } catch (error: any) {
    console.error("Error fetching products:", error);
    if (error.response?.data?.error) throw new Error(error.response.data.error);
    if (error.message) throw new Error(error.message);
    throw new Error("No se pudieron cargar los productos");
  }
};

export const getCashRegisterStatus = async (
  userId: number,
  sucursalId?: number | null
): Promise<CashRegisterStatus> => {
  try {
    const sucursal = sucursalId ?? getSucursalId();

    const response = await api.get<CashRegisterStatus>(
      `/cash-register-status`,
      {
        params: {
          userId,
          ...(sucursal ? { sucursalId: sucursal } : {}),
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Error fetching cash register status:", error);
    if (error.response?.data?.error) throw new Error(error.response.data.error);
    if (error.message) throw new Error(error.message);
    throw new Error("No se pudo obtener el estado de la caja");
  }
};

export const validateCoupon = async (
  codigo: string,
  sucursalId?: number | null
): Promise<ValidatedCoupon> => {
  try {
    const userId = getUserId();
    const sucursal = sucursalId ?? getSucursalId();

    const response = await api.get<ValidatedCoupon>(`/validate-coupon`, {
      params: {
        userId,
        codigo: encodeURIComponent(codigo),
        ...(sucursal ? { sucursalId: sucursal } : {}),
      },
    });
    return response.data;
  } catch (error: any) {
    console.error("Error validating coupon:", error);
    if (error.response?.data?.error) throw new Error(error.response.data.error);
    if (error.message) throw new Error(error.message);
    throw new Error("No se pudo validar el cupón");
  }
};

export const processSale = async (
  saleData: SaleRequest,
  sucursalId?: number | null
): Promise<SaleResponse> => {
  try {
    const userId = getUserId();
    const sucursal = sucursalId ?? getSucursalId();

    const response = await api.post<SaleResponse>(
      `/process-sale`,
      saleData,
      {
        params: {
          userId,
          ...(sucursal ? { sucursalId: sucursal } : {}),
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Error processing sale:", error);
    if (error.response?.data?.error) throw new Error(error.response.data.error);
    if (error.message) throw new Error(error.message);
    throw new Error("No se pudo procesar la venta");
  }
};