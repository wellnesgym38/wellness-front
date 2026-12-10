// src/pages/admin/DiferenciasQrCard.tsx
// Reporte: veces que hubo diferencia en la caja QR al abrir/cerrar,
// cuánto fue y quién lo registró.
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Loader2, QrCode } from "lucide-react";
import { getDiferenciasQr, DiferenciasQrResponse } from "@/api/ReportsApi";

const getBoliviaDate = (): Date => {
  const now = new Date();
  const boliviaOffset = -4 * 60;
  const localOffset = now.getTimezoneOffset();
  return new Date(now.getTime() + (localOffset - boliviaOffset) * 60 * 1000);
};

const mesDe = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const formatearMes = (mes: string): string => {
  const [year, month] = mes.split("-");
  return new Date(parseInt(year), parseInt(month) - 1).toLocaleString("es-ES", {
    month: "long",
    year: "numeric",
  });
};

const bs = (n: number) =>
  `Bs. ${n.toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function DiferenciasQrCard({ sucursalId }: { sucursalId: string }) {
  const [mes, setMes] = useState<string>(() => mesDe(getBoliviaDate()));
  const [data, setData] = useState<DiferenciasQrResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    setLoading(true);
    setError(null);
    getDiferenciasQr(mes, sucursalId)
      .then((res) => {
        if (!cancelado) setData(res);
      })
      .catch((e) => {
        if (!cancelado) setError(e.message);
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });
    return () => {
      cancelado = true;
    };
  }, [mes, sucursalId]);

  const moverMes = (delta: number) => {
    const [y, m] = mes.split("-").map(Number);
    setMes(mesDe(new Date(y, m - 1 + delta, 1)));
  };
  const esMesActual = mes === mesDe(getBoliviaDate());

  const r = data?.resumen;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              Diferencias en Caja QR
            </CardTitle>
            <CardDescription>
              Aperturas y cierres donde el monto QR confirmado no coincidió con
              el sistema
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => moverMes(-1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium capitalize min-w-[130px] text-center">
              {formatearMes(mes)}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => moverMes(1)}
              disabled={esMesActual}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && !data ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Cargando...
          </div>
        ) : error ? (
          <div className="text-sm text-destructive">{error}</div>
        ) : r ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">
                  Veces con diferencia
                </p>
                <p className="text-2xl font-bold">{r.cantidad}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Monto total</p>
                <p className="text-2xl font-bold">{bs(r.montoTotal)}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">
                  Faltantes ({r.cantidadFaltantes})
                </p>
                <p className="text-xl font-bold text-red-600">
                  {bs(r.montoFaltante)}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">
                  Sobrantes ({r.cantidadSobrantes})
                </p>
                <p className="text-xl font-bold text-green-600">
                  {bs(r.montoSobrante)}
                </p>
              </div>
            </div>

            {data.porUsuario.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {data.porUsuario.map((u) => (
                  <Badge key={u.usuarioNombre} variant="secondary">
                    {u.usuarioNombre}: {u.cantidad} vez
                    {u.cantidad === 1 ? "" : "es"} · {bs(u.montoTotal)}
                  </Badge>
                ))}
              </div>
            )}

            {data.detalle.length === 0 ? (
              <div className="text-center py-6 text-sm text-muted-foreground">
                No hubo diferencias en la caja QR este mes
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto max-h-[360px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Registró</TableHead>
                      <TableHead>Sucursal / Caja</TableHead>
                      <TableHead>Momento</TableHead>
                      <TableHead className="text-right">Sistema</TableHead>
                      <TableHead className="text-right">Confirmado</TableHead>
                      <TableHead className="text-right">Diferencia</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.detalle.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {d.fecha}
                        </TableCell>
                        <TableCell className="font-medium">
                          {d.usuarioNombre}
                        </TableCell>
                        <TableCell className="text-sm">
                          {d.sucursalNombre}
                          <div className="text-xs text-muted-foreground">
                            {d.cajaNombre}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {d.tipo}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {bs(d.montoSistema)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {bs(d.montoConfirmado)}
                        </TableCell>
                        <TableCell
                          className={`text-right font-semibold whitespace-nowrap ${
                            d.diferencia < 0 ? "text-red-600" : "text-green-600"
                          }`}
                        >
                          {d.diferencia > 0 ? "+" : ""}
                          {bs(d.diferencia)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
