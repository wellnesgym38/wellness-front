// src/pages/admin/NewTransaction.tsx
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  PlusCircle,
  MinusCircle,
  DollarSign,
  Calculator,
  Loader2,
  AlertCircle,
  Landmark,
  QrCode,
  Banknote,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/contexts/UserContext";
import {
  Transaction,
  TransactionRequest,
  MetodoCaja,
  getTransactionsByCashRegisterAndUser,
  createTransaction,
  getAssignedCashRegister,
  getCashRegisterStatus,
  openCashRegister,
  closeCashRegister,
  CashRegisterStatus,
} from "@/api/NewTransactionapi";

interface AppUser {
  id?: number;
  idusuario?: number;
  idUsuario?: number;
  userId?: number;
  usuarioId?: number;
  idsucursal?: number | null;
  [key: string]: any;
}

type FiltroMetodo = "todos" | MetodoCaja;

const DECIMAL_REGEX = /^\d*\.?\d*$/;

export function NewTransaction() {
  const [transactionType, setTransactionType] = useState<
    "ingreso" | "egreso" | "apertura" | "cierre"
  >("apertura");
  // Parte de la caja para ingresos/egresos manuales (la persona debe elegirla)
  const [metodo, setMetodo] = useState<MetodoCaja | null>(null);
  const [amount, setAmount] = useState("");
  // Monto QR que recepción confirma al abrir/cerrar (lo que ve en su app/banco)
  const [qrConfirmado, setQrConfirmado] = useState("");
  const [description, setDescription] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filtroMetodo, setFiltroMetodo] = useState<FiltroMetodo>("todos");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [assignedCashRegister, setAssignedCashRegister] = useState<
    number | null
  >(null);
  const [cashRegisterStatus, setCashRegisterStatus] =
    useState<CashRegisterStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { toast } = useToast();
  const { user } = useUser() as { user: AppUser | null };

  const getUserId = (): number | null => {
    if (!user) return null;

    if (user.idusuario !== undefined && user.idusuario !== null) {
      return user.idusuario;
    }

    const possibleIdProps = ["id", "userId", "usuarioId", "idUsuario"];
    for (const prop of possibleIdProps) {
      if (user[prop] !== undefined && user[prop] !== null) {
        return user[prop] as number;
      }
    }

    return null;
  };

  // Obtiene la sucursal a usar (para admin es la seleccionada)
  const getSucursalId = (): number | null => {
    if (!user) return null;
    if (user.idsucursal !== undefined && user.idsucursal !== null) {
      return user.idsucursal;
    }
    return null;
  };

  useEffect(() => {
    const userId = getUserId();

    if (userId) {
      loadData(userId);
    } else {
      setIsLoading(false);
      setError("Usuario no autenticado o ID no disponible");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadData = async (userId: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const sucursalId = getSucursalId();

      // El backend resuelve la caja (admin: por sucursal; recepción: asignada)
      const idCaja = await getAssignedCashRegister(userId, sucursalId);
      setAssignedCashRegister(idCaja);

      const [transactionsData, statusData] = await Promise.all([
        getTransactionsByCashRegisterAndUser(idCaja, userId),
        getCashRegisterStatus(idCaja),
      ]);

      setTransactions(transactionsData);
      setCashRegisterStatus(statusData);

      if (statusData && statusData.estado === "abierta") {
        setTransactionType("ingreso");
      } else {
        setTransactionType("apertura");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error al cargar los datos";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const totalEfectivo = cashRegisterStatus?.montoFinal || 0;
  const totalQr = cashRegisterStatus?.montoQr || 0;

  // Al abrir se usa el efectivo con el que se cerró la caja (cajas.total
  // conserva el monto del último cierre, sin importar quién cerró ni cuándo).
  // El saldo QR también pasa al siguiente turno (cajas.total_qr).
  const montoApertura =
    cashRegisterStatus?.estado === "cerrada" ? totalEfectivo : 0;

  const qrConfirmadoNum = parseFloat(qrConfirmado);
  const qrConfirmadoValido = qrConfirmado !== "" && !isNaN(qrConfirmadoNum);
  const diferenciaQr = qrConfirmadoValido
    ? Math.round((qrConfirmadoNum - totalQr) * 100) / 100
    : 0;

  const isAperturaOCierre =
    transactionType === "apertura" || transactionType === "cierre";

  const etiquetaMetodo = (m: MetodoCaja | null) =>
    m === "qr" ? "QR" : m === "efectivo" ? "Efectivo" : "—";

  // Valida el formulario; devuelve un mensaje de error o null
  const validar = (): string | null => {
    if (!assignedCashRegister || !getUserId()) {
      return "Inicia sesión nuevamente";
    }
    if (!isAperturaOCierre) {
      if (!metodo) return "Selecciona la caja: Efectivo o QR";
      if (!description.trim()) return "Por favor ingresa una descripción";
      const monto = parseFloat(amount);
      if (!amount || isNaN(monto) || monto <= 0) {
        return "El monto debe ser mayor a cero";
      }
      if (transactionType === "egreso") {
        const saldo = metodo === "qr" ? totalQr : totalEfectivo;
        if (monto > saldo + 0.001) {
          return `El egreso supera el saldo de la caja ${etiquetaMetodo(
            metodo
          )} (Bs. ${saldo.toFixed(2)})`;
        }
      }
    }
    if (isAperturaOCierre && !qrConfirmadoValido) {
      return transactionType === "apertura"
        ? "Ingresa el monto QR que aparece en tu app para confirmar la apertura"
        : "Ingresa el monto QR que aparece en tu app para confirmar el cierre";
    }
    return null;
  };

  const handleOpenConfirm = () => {
    const mensaje = validar();
    if (mensaje) {
      toast({ title: "Error", description: mensaje, variant: "destructive" });
      return;
    }
    setConfirmOpen(true);
  };

  const handleSubmit = async () => {
    const userId = getUserId();
    const mensaje = validar();
    if (mensaje || !userId || !assignedCashRegister) {
      toast({
        title: "Error",
        description: mensaje || "Inicia sesión nuevamente",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (transactionType === "apertura") {
        const descripcionFinal =
          description.trim() ||
          `Apertura de caja con Bs. ${montoApertura.toFixed(2)}`;
        await openCashRegister(
          assignedCashRegister,
          montoApertura,
          userId,
          descripcionFinal,
          qrConfirmadoNum
        );
        toast({
          title: "Caja abierta",
          description:
            `Efectivo: Bs. ${montoApertura.toFixed(2)} · QR confirmado: Bs. ${qrConfirmadoNum.toFixed(2)}` +
            (diferenciaQr !== 0
              ? ` (diferencia Bs. ${diferenciaQr.toFixed(2)})`
              : ""),
        });
      } else if (transactionType === "cierre") {
        const descripcionFinal =
          description.trim() ||
          `Cierre de caja con Bs. ${totalEfectivo.toFixed(2)}`;
        await closeCashRegister(
          assignedCashRegister,
          totalEfectivo,
          userId,
          descripcionFinal,
          qrConfirmadoNum
        );
        toast({
          title: "Caja cerrada",
          description:
            `Efectivo: Bs. ${totalEfectivo.toFixed(2)} · QR confirmado: Bs. ${qrConfirmadoNum.toFixed(2)}` +
            (diferenciaQr !== 0
              ? ` (diferencia Bs. ${diferenciaQr.toFixed(2)})`
              : ""),
        });
      } else {
        const montoNumero = parseFloat(amount);
        const transactionRequest: TransactionRequest = {
          tipo: transactionType,
          descripcion: description.trim(),
          monto: montoNumero,
          idCaja: assignedCashRegister,
          idUsuario: userId,
          metodo: metodo as MetodoCaja,
        };

        await createTransaction(transactionRequest);
        toast({
          title: "Transacción registrada",
          description: `${
            transactionType.charAt(0).toUpperCase() + transactionType.slice(1)
          } ${etiquetaMetodo(metodo)} de Bs. ${montoNumero.toFixed(
            2
          )} registrado correctamente`,
        });
      }

      setAmount("");
      setDescription("");
      setQrConfirmado("");
      setMetodo(null);
      setConfirmOpen(false);

      await loadData(userId);
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Error al registrar la transacción";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAvailableTransactionTypes = () => {
    if (!cashRegisterStatus) return [];

    if (cashRegisterStatus.estado === "abierta") {
      return [
        { value: "ingreso", label: "Ingreso" },
        { value: "egreso", label: "Egreso" },
        { value: "cierre", label: "Cierre de Caja (Efectivo + QR)" },
      ];
    } else {
      return [{ value: "apertura", label: "Apertura de Caja (Efectivo + QR)" }];
    }
  };

  const getTransactionIcon = (tipo: string) => {
    switch (tipo) {
      case "ingreso":
        return <PlusCircle className="h-4 w-4 text-green-500" />;
      case "egreso":
        return <MinusCircle className="h-4 w-4 text-red-500" />;
      case "apertura":
        return <DollarSign className="h-4 w-4 text-blue-500" />;
      case "cierre":
        return <Calculator className="h-4 w-4 text-orange-500" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  const getTransactionBadgeVariant = (tipo: string) => {
    switch (tipo) {
      case "ingreso":
        return "default";
      case "egreso":
        return "destructive";
      case "apertura":
        return "secondary";
      case "cierre":
        return "outline";
      default:
        return "default";
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "—";

    try {
      const match = dateString.match(
        /(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/
      );

      if (match) {
        const [, year, month, day, hour, minute] = match;
        return `${day}/${month}/${year}, ${hour}:${minute}`;
      }

      return dateString;
    } catch {
      return dateString;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-primary mb-2">Error</h2>
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button
          onClick={() => {
            const userId = getUserId();
            if (userId) loadData(userId);
          }}
          variant="outline"
        >
          Reintentar
        </Button>
      </div>
    );
  }

  if (!assignedCashRegister) {
    return (
      <div className="text-center py-12">
        <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-primary mb-2">
          No tienes caja asignada
        </h2>
        <p className="text-muted-foreground">
          Contacta con un administrador para asignarte una caja.
        </p>
      </div>
    );
  }

  const availableTransactionTypes = getAvailableTransactionTypes();
  const transaccionesFiltradas =
    filtroMetodo === "todos"
      ? transactions
      : transactions.filter((t) => t.metodo === filtroMetodo);

  const resumenConfirmacion = () => {
    if (transactionType === "apertura") {
      return `Se abrirá la caja con Efectivo Bs. ${montoApertura.toFixed(
        2
      )} y QR confirmado Bs. ${
        qrConfirmadoValido ? qrConfirmadoNum.toFixed(2) : "0.00"
      } (sistema: Bs. ${totalQr.toFixed(2)}).`;
    }
    if (transactionType === "cierre") {
      return `Se cerrará la caja con Efectivo Bs. ${totalEfectivo.toFixed(
        2
      )} y QR confirmado Bs. ${
        qrConfirmadoValido ? qrConfirmadoNum.toFixed(2) : "0.00"
      } (sistema: Bs. ${totalQr.toFixed(2)}).`;
    }
    return `Se registrará un ${transactionType} de Bs. ${
      amount || "0"
    } en la caja ${etiquetaMetodo(metodo)}.`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-primary">Nueva Transacción</h1>
          <p className="text-muted-foreground">
            Registra ingresos, egresos, apertura y cierre de tu caja (efectivo y
            QR)
          </p>
          {cashRegisterStatus && (
            <Badge
              variant={
                cashRegisterStatus.estado === "abierta"
                  ? "default"
                  : "destructive"
              }
              className="mt-2"
            >
              Caja {cashRegisterStatus.estado} - {cashRegisterStatus.nombreCaja}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                  <Banknote className="h-4 w-4" /> Caja Efectivo
                </p>
                <p className="text-2xl font-bold text-primary">
                  Bs. {totalEfectivo.toFixed(2)}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                  <QrCode className="h-4 w-4" /> Caja QR
                </p>
                <p className="text-2xl font-bold text-primary">
                  Bs. {totalQr.toFixed(2)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5" />
              Registrar Transacción
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleOpenConfirm();
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="type">Tipo de Transacción</Label>
                <Select
                  value={transactionType}
                  onValueChange={(value: any) => {
                    setTransactionType(value);
                    setAmount("");
                    setQrConfirmado("");
                  }}
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTransactionTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!isAperturaOCierre && (
                <div className="space-y-2">
                  <Label>Caja</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={metodo === "efectivo" ? "default" : "outline"}
                      onClick={() => setMetodo("efectivo")}
                    >
                      <Banknote className="h-4 w-4 mr-2" /> Efectivo
                    </Button>
                    <Button
                      type="button"
                      variant={metodo === "qr" ? "default" : "outline"}
                      onClick={() => setMetodo("qr")}
                    >
                      <QrCode className="h-4 w-4 mr-2" /> QR
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {metodo
                      ? `Saldo actual caja ${etiquetaMetodo(metodo)}: Bs. ${(
                          metodo === "qr" ? totalQr : totalEfectivo
                        ).toFixed(2)}`
                      : "Selecciona en qué caja se registra la transacción"}
                  </p>
                </div>
              )}

              {transactionType === "apertura" && (
                <div className="space-y-2">
                  <Label>
                    Montos de apertura
                    <span className="text-sm text-muted-foreground ml-2">
                      (automático)
                    </span>
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 bg-muted rounded-lg text-center">
                      <p className="text-xs text-muted-foreground">Efectivo</p>
                      <p className="text-lg font-semibold">
                        Bs. {montoApertura.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Monto del último cierre
                      </p>
                    </div>
                    <div className="p-3 bg-muted rounded-lg text-center">
                      <p className="text-xs text-muted-foreground">QR</p>
                      <p className="text-lg font-semibold">
                        Bs. {totalQr.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Monto del último cierre
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {transactionType === "cierre" && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>
                      Efectivo que queda en caja
                      <span className="text-sm text-muted-foreground ml-2">
                        (automático)
                      </span>
                    </Label>
                    <div className="p-3 bg-muted rounded-lg text-center">
                      <p className="text-lg font-semibold">
                        Bs. {totalEfectivo.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Si retiraste efectivo, registra antes un egreso
                        en Efectivo
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {isAperturaOCierre && (
                <div className="space-y-2">
                  <Label htmlFor="qrConfirmado">
                    Monto QR que aparece en tu app (Bs.)
                    <span className="text-red-500 ml-1">*</span>
                  </Label>
                  <Input
                    id="qrConfirmado"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={qrConfirmado}
                    onChange={(e) => {
                      if (DECIMAL_REGEX.test(e.target.value)) {
                        setQrConfirmado(e.target.value);
                      }
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Registrado en el sistema: Bs. {totalQr.toFixed(2)}
                    {qrConfirmadoValido && diferenciaQr !== 0 && (
                      <span className="text-orange-600 font-medium ml-1">
                        · Diferencia: Bs. {diferenciaQr > 0 ? "+" : ""}
                        {diferenciaQr.toFixed(2)}
                      </span>
                    )}
                    {qrConfirmadoValido && diferenciaQr === 0 && (
                      <span className="text-green-600 font-medium ml-1">
                        · Coincide
                      </span>
                    )}
                  </p>
                </div>
              )}

              {!isAperturaOCierre && (
                <div className="space-y-2">
                  <Label htmlFor="amount">Monto (Bs.)</Label>
                  <Input
                    id="amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => {
                      if (DECIMAL_REGEX.test(e.target.value)) {
                        setAmount(e.target.value);
                      }
                    }}
                    className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="description">
                  Descripción
                  {!isAperturaOCierre && (
                    <span className="text-red-500 ml-1">*</span>
                  )}
                  {isAperturaOCierre && (
                    <span className="text-sm text-muted-foreground ml-2">
                      (opcional)
                    </span>
                  )}
                </Label>
                <Textarea
                  id="description"
                  placeholder={
                    isAperturaOCierre
                      ? "Si lo dejas vacío, se generará automáticamente..."
                      : "Describe el motivo de la transacción..."
                  }
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required={!isAperturaOCierre}
                />
                <p className="text-xs text-muted-foreground">
                  {isAperturaOCierre
                    ? "La apertura y el cierre se aplican a la vez a la caja de efectivo y a la de QR."
                    : `La transacción se registrará en la caja ${etiquetaMetodo(
                        metodo
                      )}.`}
                </p>
              </div>

              <Button
                type="submit"
                className="w-full gym-gradient"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Procesando...
                  </>
                ) : (
                  "Registrar Transacción"
                )}
              </Button>

              <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirmar Transacción</DialogTitle>
                    <DialogDescription>
                      {resumenConfirmacion()}
                      {description.trim() && (
                        <span className="block mt-2 text-xs text-muted-foreground">
                          Descripción: {description.trim()}
                        </span>
                      )}
                      {!description.trim() && isAperturaOCierre && (
                        <span className="block mt-2 text-xs text-muted-foreground italic">
                          Se usará una descripción automática
                        </span>
                      )}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={() => setConfirmOpen(false)}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Procesando...
                        </>
                      ) : (
                        "Confirmar Registro"
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="space-y-3">
            <CardTitle>Mis Transacciones del Día</CardTitle>
            <div className="flex gap-2 flex-wrap">
              {(["todos", "efectivo", "qr"] as FiltroMetodo[]).map((f) => (
                <Button
                  key={f}
                  type="button"
                  size="sm"
                  variant={filtroMetodo === f ? "default" : "outline"}
                  onClick={() => setFiltroMetodo(f)}
                >
                  {f === "todos" ? "Todos" : f === "qr" ? "QR" : "Efectivo"}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {transaccionesFiltradas.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="h-8 w-8 mx-auto mb-2" />
                  <p>No hay transacciones hoy</p>
                </div>
              ) : (
                transaccionesFiltradas.map((transaction) => (
                  <div
                    key={transaction.idTransaccion}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {getTransactionIcon(transaction.tipo)}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm break-words">
                            {transaction.descripcion}
                          </p>
                          <Badge
                            variant={getTransactionBadgeVariant(
                              transaction.tipo
                            )}
                            className="text-xs"
                          >
                            {transaction.tipo}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {transaction.metodo === "qr" ? (
                              <QrCode className="h-3 w-3 mr-1" />
                            ) : (
                              <Landmark className="h-3 w-3 mr-1" />
                            )}
                            {etiquetaMetodo(transaction.metodo)}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(transaction.fecha)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-bold ${
                          transaction.tipo === "ingreso" ||
                          transaction.tipo === "apertura"
                            ? "text-green-600"
                            : transaction.tipo === "egreso"
                            ? "text-red-600"
                            : "text-blue-600"
                        }`}
                      >
                        {transaction.tipo === "egreso" ? "-" : "+"}Bs.{" "}
                        {transaction.monto.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1; border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #c1c1c1; border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }
      `}</style>
    </div>
  );
}
