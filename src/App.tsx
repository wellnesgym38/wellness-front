// src/App.tsx
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { UserProvider, useUser } from "./contexts/UserContext";
import { Suspense, useEffect, useState } from "react";
import FaltaPago from "./pages/faltapago";
import ErrorCarga from "./pages/ErrorCarga";
import NotFound from "./pages/NotFound";
import { AccessControl } from "./components/AccessControl";
import { LoginForm } from "./components/LoginForm";
import { AdminLayout } from "./components/AdminLayout";
import { AccessControlAdmin } from "./pages/admin/AccessControlAdmin";
import { MembersList } from "./pages/admin/MembersList";
import { RegisterMember } from "./pages/admin/RegisterMember";
import { Services } from "./pages/admin/Services";
import { EmployeeManagement } from "./pages/admin/EmployeeManagement";
import { Reports } from "./pages/admin/Reports";
import { Products } from "./pages/admin/Products";
import { SellProducts } from "./pages/admin/SellProducts";
import { SalesControl } from "./pages/admin/SalesControl";
import { CashBox } from "./pages/admin/CashBox";
import { CashSelector } from "./pages/admin/CashSelector";
import { NewTransaction } from "./pages/admin/NewTransaction";
import { Pendientes } from "./pages/admin/Pendientes";
import { Home } from "./pages/admin/home";
import { ReporteServicios } from "./pages/admin/ReporteServicios";
import { ReporteProductos } from "./pages/admin/ReporteProductos";
import { ReporteEmpleados } from "./pages/admin/ReporteEmpleados";
import { Cupones } from "./pages/admin/Cupones";
import { Zumba } from "./pages/admin/Zumba";
import { SucursalSelectorDialog } from "@/pages/admin/SucursalSelectorDialog";

const queryClient = new QueryClient();

const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      <p className="text-muted-foreground">Cargando...</p>
    </div>
  </div>
);

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useUser();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [showSucursalSelector, setShowSucursalSelector] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const userData = sessionStorage.getItem("userData");

    if (user) {
      setIsAuthenticated(true);
      // 🆕 Si admin sin sucursal, mostrar selector
      if (user.rol === "admin" && !user.idsucursal) {
        setShowSucursalSelector(true);
      } else {
        setShowSucursalSelector(false);
      }
    } else if (token && userData) {
      setIsAuthenticated(true);
      const parsed = JSON.parse(userData);
      if (parsed.rol === "admin" && !parsed.idsucursal) {
        setShowSucursalSelector(true);
      } else {
        setShowSucursalSelector(false);
      }
    } else {
      setIsAuthenticated(false);
    }
  }, [user]);

  if (isLoading || isAuthenticated === null) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <SucursalSelectorDialog
        open={showSucursalSelector}
        // No se puede cerrar sin elegir: se cierra al guardarse la sucursal
        onOpenChange={() => undefined}
      />
      {!showSucursalSelector && children}
    </>
  );
};

const RoleBasedRedirect = () => {
  const { user } = useUser();

  if (user) {
    if (
      user.userType === "empleado" ||
      user.rol === "admin" ||
      user.rol === "recepcionista" ||
      user.rol === "entrenador" ||
      user.rol === "limpieza"
    ) {
      return <Navigate to="/admin/access" replace />;
    } else if (user.userType === "cliente" || user.rol === "cliente") {
      return <Navigate to="/access" replace />;
    }
  }

  const userData = sessionStorage.getItem("userData");
  if (userData) {
    try {
      const user = JSON.parse(userData);
      if (
        user.userType === "empleado" ||
        user.rol === "admin" ||
        user.rol === "recepcionista" ||
        user.rol === "entrenador" ||
        user.rol === "limpieza"
      ) {
        return <Navigate to="/admin/access" replace />;
      } else if (user.userType === "cliente" || user.rol === "cliente") {
        return <Navigate to="/access" replace />;
      }
    } catch (error) {
      console.error("Error al parsear userData:", error);
    }
  }

  return <Navigate to="/login" replace />;
};

const SoloAdmin = () => {
  const { user } = useUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.rol !== "admin") return <Navigate to="/admin/access" replace />;
  return <Outlet />;
};

const ProtectedAdminLayout = () => {
  return (
    <AuthGuard>
      <AdminLayout />
    </AuthGuard>
  );
};

const AppRoutes = () => {
  const { isLoading } = useUser();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<Home />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/access" element={<AccessControl />} />
      <Route path="/faltapago" element={<FaltaPago />} />
      <Route path="/error" element={<ErrorCarga />} />
      <Route path="/notfound" element={<NotFound />} />

      <Route path="/admin" element={<RoleBasedRedirect />} />
      <Route path="/admin/dashboard" element={<RoleBasedRedirect />} />

      <Route path="/admin" element={<ProtectedAdminLayout />}>
        <Route path="access" element={<AccessControlAdmin />} />
        <Route path="members" element={<MembersList />} />
        <Route path="register" element={<RegisterMember />} />
        <Route path="pending" element={<Pendientes />} />
        <Route path="products" element={<Products />} />
        <Route path="sell" element={<SellProducts />} />
        <Route path="sales" element={<SalesControl />} />
        <Route path="transaction" element={<NewTransaction />} />
        <Route path="zumba" element={<Zumba />} />
        <Route element={<SoloAdmin />}>
          <Route path="services" element={<Services />} />
          <Route path="cash" element={<CashSelector />} />
          <Route path="cash/:cashBoxId" element={<CashBox />} />
          <Route path="reports" element={<Reports />} />
          <Route path="reporte-servicios" element={<ReporteServicios />} />
          <Route path="reporte-productos" element={<ReporteProductos />} />
          <Route path="reporte-empleados" element={<ReporteEmpleados />} />
          <Route path="employees" element={<EmployeeManagement />} />
          <Route path="cupones" element={<Cupones />} />
        </Route>
      </Route>

      <Route path="/redirect-by-role" element={<RoleBasedRedirect />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const MainApp = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner />}>
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <UserProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <MainApp />
      </TooltipProvider>
    </UserProvider>
  </QueryClientProvider>
);

export default App;