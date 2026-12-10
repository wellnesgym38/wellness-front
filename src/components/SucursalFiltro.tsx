// src/components/SucursalFiltro.tsx
import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getSucursalesActivas, Sucursal } from "@/api/sucursalesApi";
import { getStoredUserData } from "@/api/loginapi";

/** Sucursal en la que se está trabajando; "all" si no hay ninguna. */
export const sucursalActiva = (): string =>
  getStoredUserData()?.idsucursal?.toString() || "all";

interface SucursalFiltroProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Selector para ver otra sucursal o todas, sin cambiar la sucursal activa. */
export function SucursalFiltro({
  value,
  onChange,
  className = "w-full sm:w-[230px]",
}: SucursalFiltroProps) {
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);

  useEffect(() => {
    getSucursalesActivas()
      .then(setSucursales)
      .catch((e) => console.error("Error cargando sucursales:", e));
  }, []);

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label="Sucursal">
        <SelectValue placeholder="Sucursal" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todas las sucursales</SelectItem>
        {sucursales.map((s) => (
          <SelectItem key={s.id} value={s.id.toString()}>
            {s.nombre}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
