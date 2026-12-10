// src/pages/admin/SucursalSelectorDialog.tsx
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MapPin, Loader2, Building2 } from "lucide-react";
import { getSucursalesActivas, Sucursal } from "@/api/sucursalesApi";
import { setActiveSucursal } from "@/api/loginapi";
import { useUser } from "@/contexts/UserContext";
import { toast } from "@/hooks/use-toast";

interface SucursalSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SucursalSelectorDialog({
  open,
  onOpenChange,
}: SucursalSelectorDialogProps) {
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [loading, setLoading] = useState(false);
  const [selecting, setSelecting] = useState<number | null>(null);
  const { refreshUser } = useUser(); // ✅ ya existe en el contexto corregido
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!open) return;

    const fetchSucursales = async () => {
      setLoading(true);
      try {
        const data = await getSucursalesActivas();
        setSucursales(data);
      } catch (error: any) {
        console.error("Error al cargar sucursales:", error);
        toast({
          title: "Error",
          description: "No se pudieron cargar las sucursales",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSucursales();
  }, [open]);

  const handleSelect = (sucursal: Sucursal) => {
    setSelecting(sucursal.id);
    try {
      // 1. Guarda idsucursal y sucursalNombre en sessionStorage
      setActiveSucursal(sucursal.id, sucursal.nombre);
      // 2. Refresca el usuario en el contexto
      refreshUser();

      toast({
        title: "Sucursal seleccionada",
        description: `Ahora atiendes: ${sucursal.nombre}`,
        variant: "success",
      });

      onOpenChange(false);
      // 3. Desde el login se va al inicio. Dentro del panel se queda en la
      //    misma página (AdminLayout la recarga con la nueva sucursal), salvo
      //    una caja abierta, que es de la sucursal anterior.
      if (!location.pathname.startsWith("/admin/")) {
        navigate("/admin/sales", { replace: true });
      } else if (location.pathname.startsWith("/admin/cash/")) {
        navigate("/admin/cash", { replace: true });
      }
    } catch (error) {
      console.error("Error al seleccionar sucursal:", error);
      toast({
        title: "Error",
        description: "No se pudo seleccionar la sucursal",
        variant: "destructive",
      });
    } finally {
      setSelecting(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        className="max-w-lg"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Building2 className="text-primary" size={24} />
            Selecciona tu Sucursal
          </DialogTitle>
          <DialogDescription>
            Como administrador, debes elegir en qué sucursal vas a trabajar
            durante esta sesión. Todas las operaciones (ventas, caja,
            transacciones, etc.) se filtrarán por esa sucursal.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="animate-spin text-primary" size={28} />
              <span className="ml-2 text-muted-foreground">
                Cargando sucursales...
              </span>
            </div>
          )}

          {!loading && sucursales.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No hay sucursales activas disponibles.
            </div>
          )}

          {!loading &&
            sucursales.map((sucursal) => (
              <Button
                key={sucursal.id}
                variant="outline"
                className="w-full justify-start h-auto py-4 px-5 hover:bg-primary/10 hover:border-primary transition-all"
                onClick={() => handleSelect(sucursal)}
                disabled={selecting !== null}
              >
                {selecting === sucursal.id ? (
                  <Loader2 className="mr-3 animate-spin" size={20} />
                ) : (
                  <MapPin className="mr-3 text-primary" size={20} />
                )}
                <div className="flex flex-col items-start">
                  <span className="font-semibold text-base">
                    {sucursal.nombre}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Sucursal #{sucursal.id}
                  </span>
                </div>
              </Button>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}