// src/pages/admin/AccessHistoryDialog.tsx
// Historial de accesos: búsqueda por nombre/CI en cualquier día, con
// paginación en el servidor. Es independiente del buscador y de la tabla
// de "Registro de Accesos" de hoy (no cambia su comportamiento).
import { SucursalFiltro, sucursalActiva } from "@/components/SucursalFiltro";
import { useCallback, useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  History,
  Loader2,
  Search,
} from "lucide-react";
import * as AccessApi from "@/api/AccessApi";
import { useUser } from "@/contexts/UserContext";
import { AccessLog, AccessHistoryResponse } from "@/api/AccessApi";

const PAGE_SIZE = 50;

type TypeFilter = "all" | "client" | "employee";
type StatusFilter = "all" | "success" | "denied";
type RangoRapido = "hoy" | "ayer" | "7dias" | "30dias" | "personalizado";

const toYMD = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const rangoDesde = (rango: RangoRapido): { desde: string; hasta: string } => {
  const hoy = new Date();
  const hasta = toYMD(hoy);
  const d = new Date(hoy);
  if (rango === "ayer") {
    d.setDate(d.getDate() - 1);
    return { desde: toYMD(d), hasta: toYMD(d) };
  }
  if (rango === "7dias") d.setDate(d.getDate() - 6);
  if (rango === "30dias") d.setDate(d.getDate() - 29);
  return { desde: toYMD(d), hasta };
};

interface AccessHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchId?: number;
  /** Abre el detalle del cliente (mismo comportamiento que la tabla de hoy) */
  onViewMember?: (log: AccessLog) => void;
}

export function AccessHistoryDialog({
  open,
  onOpenChange,
  branchId,
  onViewMember,
}: AccessHistoryDialogProps) {
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [rango, setRango] = useState<RangoRapido>("hoy");
  const [desde, setDesde] = useState(() => toYMD(new Date()));
  const [hasta, setHasta] = useState(() => toYMD(new Date()));
  const { user } = useUser();
  const esAdmin = user?.rol === "admin";
  const [sucursal, setSucursal] = useState<string>(sucursalActiva);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AccessHistoryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Espera a que la persona deje de escribir antes de buscar
  useEffect(() => {
    const t = setTimeout(() => setBusquedaAplicada(busqueda), 400);
    return () => clearTimeout(t);
  }, [busqueda]);

  const cambiarRango = (r: RangoRapido) => {
    setRango(r);
    if (r !== "personalizado") {
      const { desde: d, hasta: h } = rangoDesde(r);
      setDesde(d);
      setHasta(h);
    }
  };

  const cargar = useCallback(
    async (pagina: number) => {
      if (!desde || !hasta) return;
      try {
        setIsLoading(true);
        setError(null);
        const [inicio, fin] = desde <= hasta ? [desde, hasta] : [hasta, desde];
        const res = await AccessApi.getAccessHistory({
          searchTerm: busquedaAplicada,
          typeFilter,
          statusFilter,
          branchId: !esAdmin
            ? branchId
            : sucursal !== "all"
              ? Number(sucursal)
              : undefined,
          startDate: inicio,
          endDate: fin,
          page: pagina,
          pageSize: PAGE_SIZE,
        });
        setData(res);
      } catch (e: any) {
        setError(e.message || "No se pudo cargar el historial");
      } finally {
        setIsLoading(false);
      }
    },
    [busquedaAplicada, typeFilter, statusFilter, branchId, desde, hasta, esAdmin, sucursal]
  );

  // Recarga al abrir o al cambiar filtros (vuelve a la página 1)
  useEffect(() => {
    if (!open) return;
    setPage(1);
    cargar(1);
  }, [open, cargar]);

  const irAPagina = (p: number) => {
    setPage(p);
    cargar(p);
  };

  const logs = data?.logs || [];
  const total = data?.pagination.total || 0;
  const totalPages = data?.pagination.totalPages || 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" /> Historial de accesos
          </DialogTitle>
          <DialogDescription>
            Busca quién ingresó hoy, ayer o en cualquier fecha.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Nombre, apellido o CI (ej: juan perez)"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["hoy", "Hoy"],
                ["ayer", "Ayer"],
                ["7dias", "Últimos 7 días"],
                ["30dias", "Últimos 30 días"],
                ["personalizado", "Fechas"],
              ] as [RangoRapido, string][]
            ).map(([valor, texto]) => (
              <Button
                key={valor}
                size="sm"
                variant={rango === valor ? "default" : "outline"}
                className="h-8 text-xs"
                onClick={() => cambiarRango(valor)}
              >
                {texto}
              </Button>
            ))}
          </div>

          {rango === "personalizado" && (
            <div className="grid grid-cols-2 gap-2 max-w-md">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Desde</Label>
                <Input
                  type="date"
                  value={desde}
                  max={toYMD(new Date())}
                  onChange={(e) => setDesde(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Hasta</Label>
                <Input
                  type="date"
                  value={hasta}
                  max={toYMD(new Date())}
                  onChange={(e) => setHasta(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {esAdmin && (
              <SucursalFiltro value={sucursal} onChange={setSucursal} />
            )}
            <div className="flex gap-1.5">
              {(
                [
                  ["all", "Todos"],
                  ["client", "Clientes"],
                  ["employee", "Empleados"],
                ] as [TypeFilter, string][]
              ).map(([valor, texto]) => (
                <Button
                  key={valor}
                  size="sm"
                  variant={typeFilter === valor ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() => setTypeFilter(valor)}
                >
                  {texto}
                </Button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  ["all", "Todos los estados"],
                  ["success", "Exitosos"],
                  ["denied", "Rechazados"],
                ] as [StatusFilter, string][]
              ).map(([valor, texto]) => (
                <Button
                  key={valor}
                  size="sm"
                  variant={statusFilter === valor ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() => setStatusFilter(valor)}
                >
                  {texto}
                </Button>
              ))}
            </div>
          </div>

          <div className="text-xs text-muted-foreground flex items-center gap-2">
            {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
            {total} registro{total === 1 ? "" : "s"} encontrado
            {total === 1 ? "" : "s"}
          </div>

          {error && (
            <div className="p-3 rounded-md border border-destructive/40 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="rounded-md border">
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha y Hora</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Detalle</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6">
                        {isLoading
                          ? "Cargando..."
                          : "No se encontraron accesos con esos filtros"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log) => (
                      <TableRow
                        key={log.id}
                        className={
                          log.status === "denied"
                            ? "bg-rose-50 dark:bg-rose-950/40"
                            : ""
                        }
                      >
                        <TableCell className="font-mono text-sm whitespace-nowrap">
                          {log.timestamp}
                        </TableCell>
                        <TableCell className="font-medium">
                          {log.memberName}
                          {log.ci && (
                            <div className="text-xs text-muted-foreground">
                              CI: {log.ci}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              log.memberType === "client"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {log.memberType === "client"
                              ? "Cliente"
                              : "Empleado"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{log.detail}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                log.status === "success"
                                  ? "default"
                                  : "destructive"
                              }
                            >
                              {log.status === "success"
                                ? "Exitoso"
                                : "Rechazado"}
                            </Badge>
                            {onViewMember && log.memberType === "client" && (
                              <button
                                onClick={() => onViewMember(log)}
                                className="text-muted-foreground hover:text-primary"
                                title="Ver detalles del cliente"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y">
              {logs.length === 0 ? (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  {isLoading
                    ? "Cargando..."
                    : "No se encontraron accesos con esos filtros"}
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-3 ${
                      log.status === "denied"
                        ? "bg-rose-50 dark:bg-rose-950/40"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate">
                          {log.memberName}
                        </div>
                        {log.ci && (
                          <div className="text-xs text-muted-foreground">
                            CI: {log.ci}
                          </div>
                        )}
                      </div>
                      <Badge
                        variant={
                          log.status === "success" ? "default" : "destructive"
                        }
                        className="text-[10px] flex-shrink-0"
                      >
                        {log.status === "success" ? "Exitoso" : "Rechazado"}
                      </Badge>
                    </div>
                    <div className="text-xs font-mono mt-1">{log.timestamp}</div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <div className="text-xs text-muted-foreground min-w-0">
                        {log.detail}
                      </div>
                      {onViewMember && log.memberType === "client" && (
                        <button
                          onClick={() => onViewMember(log)}
                          className="text-muted-foreground hover:text-primary p-1.5 flex-shrink-0"
                          title="Ver detalles del cliente"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-muted-foreground">
                Mostrando {(page - 1) * PAGE_SIZE + 1} -{" "}
                {Math.min(page * PAGE_SIZE, total)} de {total}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={page <= 1 || isLoading}
                  onClick={() => irAPagina(page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline ml-1">Anterior</span>
                </Button>
                <span className="text-xs sm:text-sm px-2">
                  Página {page} de {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => irAPagina(page + 1)}
                >
                  <span className="hidden sm:inline mr-1">Siguiente</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
