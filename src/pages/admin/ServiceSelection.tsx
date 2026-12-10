import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, AlertCircle, Users, Lock, Search, X } from "lucide-react";
import {
  format,
  addDays,
  addMonths,
  isBefore,
  isAfter,
  isSameDay,
  differenceInDays,
  subDays,
} from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { Service, ActiveSubscription } from "../../api/RegisterMemberApi";

interface ServiceSelectionProps {
  services: Service[];
  resetTrigger?: number;
  selectedServices: Service[];
  serviceDates: Record<number, { startDate: Date; endDate: Date }>;
  onServiceSelect: (service: Service, startDate: Date) => void;
  onDateChange: (serviceId: number, startDate: Date) => void;
  activeSubscriptions: ActiveSubscription[];
  futureSubscriptions: ActiveSubscription[];
  disabled?: boolean;
  selectedPersonId?: number | null;
  totalPersonsSelected?: number;
  requiredPersonsForPlan?: number;
  renderPersonDates?: (service: Service) => React.ReactNode;
  lockedServiceIds?: number[];
}

// ============================================
// HELPERS DE SUSCRIPCIÓN
// ============================================
const isSubscriptionActive = (subscription: ActiveSubscription): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expirationDate = new Date(subscription.fechaVencimiento);
  expirationDate.setHours(0, 0, 0, 0);
  return (
    subscription.estadoInscripcion === "activo" &&
    !isBefore(expirationDate, today)
  );
};

const hasFutureSubscriptionOfSameType = (
  subscriptions: ActiveSubscription[],
  tipo: string
): boolean => {
  return subscriptions.some((sub) => sub.tipo === tipo);
};

export default function ServiceSelection({
  services,
  resetTrigger = 0,
  selectedServices,
  serviceDates,
  onServiceSelect,
  onDateChange,
  activeSubscriptions,
  futureSubscriptions,
  disabled = false,
  selectedPersonId = null,
  totalPersonsSelected = 0,
  requiredPersonsForPlan = 0,
  renderPersonDates,
  lockedServiceIds = [],
}: ServiceSelectionProps) {
  const [serviceSearch, setServiceSearch] = useState("");
  useEffect(() => { setServiceSearch(""); }, [resetTrigger]);
  const normalizeSearch = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const searchWords = normalizeSearch(serviceSearch).split(/\s+/).filter(Boolean);
  const matchesSearch = (service: Service) => searchWords.every((word) => normalizeSearch(`${service.nombre} ${service.tipo}`).includes(word));
  // Las selecciones siguen visibles para poder editar fechas o desmarcarlas.
  const filteredServices = services.filter((service) => matchesSearch(service) || selectedServices.some((s) => s.idServicio === service.idServicio));
  const [refreshKey, setRefreshKey] = useState(0);
  const [prevPersonId, setPrevPersonId] = useState(selectedPersonId);

  useEffect(() => {
    if (prevPersonId !== null && selectedPersonId === null) {
      const servicesToRemove = selectedServices.filter(
        (service) => service.requierePersonas >= 1
      );
      servicesToRemove.forEach((service) => {
        onServiceSelect(service, new Date());
      });
    }
    setPrevPersonId(selectedPersonId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPersonId, prevPersonId]);

  useEffect(() => {
    setRefreshKey((prev) => prev + 1);
  }, [selectedPersonId, totalPersonsSelected]);

  const isServiceTypeSelected = (tipo: string): boolean => {
    return selectedServices.some((s) => s.tipo === tipo);
  };

  const hasGroupServiceSelected = (): boolean => {
    return selectedServices.some((s) => s.requierePersonas >= 2);
  };

  const isServiceActiveForPerson = (
    service: Service
  ): { active: boolean; subscription?: ActiveSubscription } => {
    const activeSub = activeSubscriptions.find(
      (sub) => sub.tipo === service.tipo && isSubscriptionActive(sub)
    );
    return { active: !!activeSub, subscription: activeSub };
  };

  const hasFutureSameType = (service: Service): boolean => {
    return hasFutureSubscriptionOfSameType(futureSubscriptions, service.tipo);
  };

  const handleServiceToggle = (service: Service) => {
    if (selectedServices.some((s) => s.idServicio === service.idServicio)) {
      onServiceSelect(service, new Date());
    } else {
      const { active, subscription } = isServiceActiveForPerson(service);

      if (active && subscription) {
        onServiceSelect(service, new Date());
        return;
      }

      if (hasFutureSameType(service)) {
        return;
      }

      const isOneDay =
        service.tipoDuracion === "dias" && service.cantidadDuracion === 1;
      const startDate = isOneDay ? new Date() : new Date();
      onServiceSelect(service, startDate);
    }
  };

  const getActiveSubscriptionEndDate = (tipo: string): Date | null => {
    const activeSub = activeSubscriptions.find(
      (sub) => sub.tipo === tipo && isSubscriptionActive(sub)
    );
    if (activeSub) {
      return new Date(activeSub.fechaVencimiento);
    }
    return null;
  };

  const isServiceDisabledByPersonCount = (service: Service): boolean => {
    if (
      totalPersonsSelected > 0 &&
      service.requierePersonas < totalPersonsSelected &&
      service.requierePersonas !== 0
    ) {
      return true;
    }
    if (
      service.requierePersonas > totalPersonsSelected &&
      service.requierePersonas !== 0
    ) {
      return true;
    }
    return false;
  };

  const getPersonCountMessage = (service: Service): string | null => {
    if (
      totalPersonsSelected > 0 &&
      service.requierePersonas < totalPersonsSelected &&
      service.requierePersonas !== 0
    ) {
      return `Ya seleccionó ${totalPersonsSelected} personas. Este servicio requiere solo ${service.requierePersonas} persona(s).`;
    }
    if (
      service.requierePersonas > totalPersonsSelected &&
      service.requierePersonas !== 0
    ) {
      return `Este servicio requiere ${service.requierePersonas} personas.`;
    }
    return null;
  };

  const getServiceStatus = (
    service: Service
  ): {
    disabled: boolean;
    reason: string | null;
    isActive: boolean;
    hasActiveSubscription: boolean;
    daysLeft: number | null;
  } => {
    if (disabled) {
      return {
        disabled: true,
        reason: null,
        isActive: false,
        hasActiveSubscription: false,
        daysLeft: null,
      };
    }

    const personCountMessage = getPersonCountMessage(service);
    if (personCountMessage) {
      return {
        disabled: true,
        reason: personCountMessage,
        isActive: false,
        hasActiveSubscription: false,
        daysLeft: null,
      };
    }

    if (
      hasGroupServiceSelected() &&
      !selectedServices.some((s) => s.idServicio === service.idServicio)
    ) {
      return {
        disabled: true,
        reason: `Ya ha seleccionado un servicio grupal. No puede seleccionar más servicios.`,
        isActive: false,
        hasActiveSubscription: false,
        daysLeft: null,
      };
    }

    if (
      isServiceTypeSelected(service.tipo) &&
      !selectedServices.some((s) => s.idServicio === service.idServicio)
    ) {
      return {
        disabled: true,
        reason: `Ya ha seleccionado un servicio de tipo ${service.tipo}`,
        isActive: false,
        hasActiveSubscription: false,
        daysLeft: null,
      };
    }

    const { active, subscription } = isServiceActiveForPerson(service);

    if (active && subscription) {
      const expirationDate = new Date(subscription.fechaVencimiento);
      const daysLeft = differenceInDays(expirationDate, new Date());
      return {
        disabled: false,
        reason: null,
        isActive: true,
        hasActiveSubscription: true,
        daysLeft,
      };
    }

    if (hasFutureSameType(service)) {
      return {
        disabled: true,
        reason: `Ya tiene una suscripción futura programada para ${service.tipo}`,
        isActive: false,
        hasActiveSubscription: false,
        daysLeft: null,
      };
    }

    return {
      disabled: false,
      reason: null,
      isActive: false,
      hasActiveSubscription: false,
      daysLeft: null,
    };
  };

  const isOneDayService = (service: Service): boolean => {
    return service.tipoDuracion === "dias" && service.cantidadDuracion === 1;
  };

  const isDateDisabledForNormalSelection = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);

    const oneWeekAgo = subDays(today, 7);
    const oneWeekFuture = addDays(today, 7);

    if (isBefore(d, oneWeekAgo)) {
      return true;
    }
    if (isAfter(d, oneWeekFuture)) {
      return true;
    }

    return false;
  };

  const isDateDisabled = (date: Date, _service: Service): boolean => {
    return isDateDisabledForNormalSelection(date);
  };

  const getVisitsText = (visitas: number | null): string => {
    if (visitas === null) return "Ingresos ilimitados";
    return `${visitas} ${visitas === 1 ? "ingreso" : "ingresos"}`;
  };

  const isGroupService = (service: Service): boolean => {
    return service.requierePersonas > 1;
  };

  return (
    <Card className="border-0 bg-transparent shadow-none rounded-none min-w-0 flex flex-col h-full min-h-0">
      <style>{`
        .wellness-service-list { container: wellness-service / inline-size; display: flex; flex-direction: column; min-height: 0; flex: 1; }
        .wellness-service-scroll { min-height: 0; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: thin; max-height: clamp(260px, 58dvh, 650px); }
        @container wellness-register (min-width: 760px) { .wellness-service-scroll { flex: 1; max-height: none; } }
        .wellness-service-row {
          display: grid;
          grid-template-columns: 20px minmax(0, 1fr) auto;
          grid-template-areas: "check name price" ". details visits";
          align-items: center;
          gap: 3px 10px;
        }
        .wellness-service-head { display: none; }
        .wellness-service-check { grid-area: check; }
        .wellness-service-name { grid-area: name; min-width: 0; }
        .wellness-service-details { grid-area: details; min-width: 0; }
        .wellness-service-visits { grid-area: visits; min-width: 0; }
        .wellness-service-price { grid-area: price; text-align: right; }
        @container wellness-service (min-width: 520px) {
          .wellness-service-row, .wellness-service-head {
            display: grid;
            grid-template-columns: 18px minmax(0, 1.8fr) minmax(65px, .7fr) minmax(65px, .65fr) minmax(70px, auto);
            grid-template-areas: "check name details visits price";
            align-items: center;
            gap: 0 8px;
          }
        }
      `}</style>
      <CardHeader className="px-4 pt-3 pb-2 shrink-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <CardTitle className="shrink-0 text-base font-semibold text-foreground">
            Servicios disponibles
          </CardTitle>
          <div className="relative flex-1 min-w-[132px] max-w-[220px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={serviceSearch} onChange={(e) => setServiceSearch(e.target.value)} placeholder="Buscar servicio..." aria-label="Buscar servicio" className="h-8 pl-8 pr-8 text-sm" />
            {serviceSearch && <button type="button" aria-label="Limpiar búsqueda de servicios" onClick={() => setServiceSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X size={14} /></button>}
          </div>
          <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground tabular-nums">{selectedServices.length} seleccionados</span>
        </div>
        {totalPersonsSelected === 0 && !disabled && (
          <p className="text-sm text-muted-foreground">
            Selecciona un cliente para habilitar los planes que requieren personas. Los servicios sin persona siguen disponibles.
          </p>
        )}
      </CardHeader>
      <CardContent className="wellness-service-list px-4 pb-4 pt-0 min-w-0">
        <div className="wellness-service-head px-2 py-2 bg-muted/30 rounded-t-md border-b border-border text-xs font-medium text-muted-foreground">
          <span className="wellness-service-name">Servicio</span>
          <span className="wellness-service-details">Duración</span>
          <span className="wellness-service-visits">Ingresos</span>
          <span className="wellness-service-price">Precio (Bs.)</span>
        </div>
        <div className="wellness-service-scroll divide-y divide-border">
          {filteredServices.map((service) => {
            const isSelected = selectedServices.some(
              (s) => s.idServicio === service.idServicio
            );
            const {
              disabled: isDisabled,
              reason: disabledReason,
              hasActiveSubscription,
              daysLeft,
            } = getServiceStatus(service);
            const dates = serviceDates[service.idServicio];
            const oneDay = isOneDayService(service);
            const activeEndDate = getActiveSubscriptionEndDate(service.tipo);
            const isGrupal = isGroupService(service);

            const canScheduleFuture =
              hasActiveSubscription && daysLeft !== null && daysLeft <= 7;

            const isDateLocked = lockedServiceIds.includes(service.idServicio);

            const personCountReason = getPersonCountMessage(service);
            const countBlocked = !!disabledReason && disabledReason === personCountReason;

            return (
              <div
                key={`${service.idServicio}-${refreshKey}`}
                className={cn("px-2 py-2 transition-colors", isSelected ? "bg-primary/10" : "hover:bg-muted/20")}
              >
                <div className="wellness-service-row">
                  <Checkbox
                    id={`service-${service.idServicio}`}
                    checked={isSelected}
                    onCheckedChange={() => handleServiceToggle(service)}
                    disabled={isDisabled}
                    className="wellness-service-check border-primary data-[state=checked]:bg-primary data-[state=checked]:text-black"
                  />
                  <div className="wellness-service-name">
                    <Label
                      htmlFor={`service-${service.idServicio}`}
                      className={cn(
                        "text-sm leading-snug font-medium break-words",
                        isDisabled ? "text-muted-foreground cursor-not-allowed" : "text-foreground cursor-pointer",
                        isSelected && "text-primary"
                      )}
                    >
                      {service.nombre}
                    </Label>
                    {service.requierePersonas !== 1 && (
                      <span className="block text-xs text-muted-foreground" title={countBlocked ? disabledReason ?? undefined : undefined}>
                        {service.requierePersonas === 0 ? "Sin persona requerida" : `Plan grupal · ${service.requierePersonas} personas`}
                      </span>
                    )}
                    {service.multisucursal && (
                      <span className="block text-xs text-muted-foreground">Multisucursal</span>
                    )}
                  </div>
                  <div className="wellness-service-details text-xs leading-snug text-muted-foreground">
                    <span>{service.cantidadDuracion} {service.tipoDuracion === "dias" ? (service.cantidadDuracion === 1 ? "día" : "días") : (service.cantidadDuracion === 1 ? "mes" : "meses")}</span>
                  </div>
                  <div className="wellness-service-visits text-xs leading-snug text-muted-foreground">
                    {getVisitsText(service.visitas)}
                  </div>
                  <span className={cn("wellness-service-price whitespace-nowrap text-sm font-semibold tabular-nums", isSelected ? "text-primary" : "text-foreground")}>Bs. {service.precio}</span>
                </div>
                {hasActiveSubscription && !isDisabled && activeEndDate && !isGrupal && (
                  <div className={cn("ml-7 mt-1.5 flex items-start gap-1.5 text-xs", canScheduleFuture ? "text-orange-500" : "text-destructive")}>
                    <AlertCircle size={12} className="mt-0.5 shrink-0" />
                    {canScheduleFuture
                      ? `Suscripción activa hasta ${format(activeEndDate, "dd/MM/yyyy")} · Puede programar la nueva.`
                      : `Suscripción activa hasta ${format(activeEndDate, "dd/MM/yyyy")} · Se reemplazará al confirmar.`}
                  </div>
                )}
                {disabledReason && (!countBlocked || totalPersonsSelected > 0) && (
                  <div className="ml-7 mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
                    <AlertCircle size={12} className="mt-0.5 shrink-0" />
                    {disabledReason}
                  </div>
                )}

                {isSelected && !isGrupal && (
                  <div className="ml-7 mt-2 space-y-2 rounded-md border border-border bg-card/60 p-2">
                    {oneDay ? (
                      <div className="space-y-2">
                        <Label className="text-sm text-foreground">
                          Fecha del Servicio{" "}
                          <span className="text-destructive">*</span>
                        </Label>
                        <div className="p-2 border border-border rounded-md bg-muted/30 text-sm text-foreground">
                          {format(new Date(), "PPP", { locale: es })}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Este servicio es válido únicamente para el día de hoy
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-2">
                            <Label className="text-sm text-foreground flex items-center gap-1">
                              Fecha de Inicio{" "}
                              <span className="text-destructive">*</span>
                              {isDateLocked && (
                                <Lock size={12} className="text-orange-500" />
                              )}
                            </Label>

                            {isDateLocked ? (
                              <div className="px-2 py-1.5 border border-border rounded-md bg-muted/30 text-xs text-foreground min-h-9 flex flex-wrap items-center gap-1">
                                <CalendarIcon className="h-4 w-4 text-orange-500" />
                                {dates?.startDate
                                  ? format(dates.startDate, "dd/MM/yyyy")
                                  : "Fecha fijada"}
                              </div>
                            ) : (
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    className="w-full h-auto min-h-9 justify-start whitespace-normal text-left text-xs font-normal border-border bg-input text-foreground hover:bg-muted px-2"
                                    disabled={disabled}
                                  >
                                    <CalendarIcon className="mr-1 h-3.5 w-3.5 shrink-0 text-primary" />
                                    {dates?.startDate
                                      ? format(dates.startDate, "dd/MM/yyyy")
                                      : "Seleccionar fecha"}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                  className="w-auto p-0 bg-card border-border"
                                  align="start"
                                >
                                  <Calendar
                                    mode="single"
                                    selected={dates?.startDate}
                                    onSelect={(date) =>
                                      date &&
                                      onDateChange(service.idServicio, date)
                                    }
                                    disabled={(date) =>
                                      isDateDisabled(date, service)
                                    }
                                    locale={es}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                            )}

                            {isDateLocked && (
                              <p className="text-xs text-orange-500">
                                La fecha fue fijada automáticamente y no puede
                                modificarse.
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm text-foreground">
                              Fecha de Vencimiento
                            </Label>
                            <div className="px-2 py-1.5 border border-border rounded-md bg-muted/30 text-xs text-foreground min-h-9 flex items-center break-words">
                              {dates?.endDate
                                ? format(dates.endDate, "dd/MM/yyyy")
                                : "Se calculará automáticamente"}
                            </div>
                          </div>
                        </div>
                        {!isDateLocked && (
                          <p className="text-xs text-muted-foreground">
                            Puede seleccionar fechas desde 1 semana atrás hasta
                            1 semana en el futuro
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}

                {isSelected &&
                  isGrupal &&
                  renderPersonDates &&
                  renderPersonDates(service)}
              </div>
            );
          })}

          {services.length > 0 && searchWords.length > 0 && !services.some(matchesSearch) && (
            <div className="text-center text-muted-foreground py-6 text-sm">No se encontraron servicios.{selectedServices.length > 0 ? " Se conservan los seleccionados." : ""}</div>
          )}
          {services.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No hay servicios disponibles en esta sucursal
            </div>
          )}
        </div>
      </CardContent>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </Card>
  );
}

// ============================================
// CALENDAR
// ============================================
function Calendar({
  mode,
  selected,
  onSelect,
  disabled,
  locale,
  initialFocus,
  className,
}: any) {
  const [currentDate, setCurrentDate] = useState(selected || new Date());

  const months = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];
  const weekDays = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"];

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handlePrevMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    );
  };

  const handleDateClick = (day: number) => {
    const newDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    if (!disabled || !disabled(newDate)) {
      onSelect(newDate);
    }
  };

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const isSelectedDate = (day: number) => {
    if (!selected) return false;
    return (
      selected.getDate() === day &&
      selected.getMonth() === currentDate.getMonth() &&
      selected.getFullYear() === currentDate.getFullYear()
    );
  };

  const isDisabledDate = (day: number) => {
    if (!disabled) return false;
    const date = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    return disabled(date);
  };

  return (
    <div className={cn("p-3 bg-card", className)}>
      <div className="flex items-center justify-between mb-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handlePrevMonth}
          className="border-border text-foreground"
        >
          {"<"}
        </Button>
        <span className="font-medium text-foreground">
          {months[currentDate.getMonth()]} {currentDate.getFullYear()}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleNextMonth}
          className="border-border text-foreground"
        >
          {">"}
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {weekDays.map((day) => (
          <div key={day} className="text-xs font-medium text-muted-foreground">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day, index) => (
          <div key={index} className="text-center">
            {day !== null ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={cn(
                  "h-8 w-8 p-0 font-normal",
                  isSelectedDate(day) &&
                    "bg-primary text-black hover:bg-primary/90",
                  isDisabledDate(day) &&
                    "opacity-50 cursor-not-allowed text-muted-foreground",
                  !isSelectedDate(day) &&
                    !isDisabledDate(day) &&
                    "text-foreground hover:bg-muted"
                )}
                onClick={() => !isDisabledDate(day) && handleDateClick(day)}
                disabled={isDisabledDate(day)}
              >
                {day}
              </Button>
            ) : (
              <div className="h-8 w-8" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}