-- ============================================================
-- Caja QR (cada caja tiene parte efectivo y parte QR) - 2026-11-24
-- ============================================================

-- cajas: saldo QR y estado (estado lo usa el listado de cajas por sucursal)
ALTER TABLE cajas
    ADD COLUMN IF NOT EXISTS total_qr DECIMAL(10,2) DEFAULT 0;

ALTER TABLE cajas
    ADD COLUMN IF NOT EXISTS estado SMALLINT DEFAULT 1 CHECK (estado IN (0, 1, 2));

-- movimientos_caja: método del movimiento (efectivo | qr)
ALTER TABLE movimientos_caja
    ADD COLUMN IF NOT EXISTS metodo VARCHAR(10) NOT NULL DEFAULT 'efectivo'
    CHECK (metodo IN ('efectivo', 'qr'));

CREATE INDEX IF NOT EXISTS idx_movimientos_caja_caja_metodo
    ON movimientos_caja(caja_id, metodo);

-- ============================================================
-- Seguridad: cerrar el acceso público a las tablas (Supabase)
-- ============================================================
-- La clave "anon" viaja en la página web. Sin esto, cualquiera puede leer
-- las tablas (personas, usuarios con sus hash, ventas...) sin iniciar sesión.
-- El back y el servicio de huella entran con el usuario postgres, dueño de
-- las tablas, así que no les afecta.
-- IMPORTANTE: publicar primero el front nuevo. El anterior lee personas y
-- servicios con la clave pública y mostraría accesos sin nombre.
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
    END LOOP;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
       AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;

        FOR r IN
            SELECT p.oid::regprocedure AS firma
            FROM pg_proc p
            JOIN pg_namespace n ON n.oid = p.pronamespace
            WHERE n.nspname = 'public' AND p.proname LIKE 'sp\_%'
        LOOP
            EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.firma);
        END LOOP;

        -- Control de Acceso en tiempo real: solo se avisa el id y la sucursal
        GRANT SELECT (id, sucursal_id) ON registros_acceso TO anon;
        DROP POLICY IF EXISTS registros_acceso_aviso ON registros_acceso;
        CREATE POLICY registros_acceso_aviso ON registros_acceso
            FOR SELECT TO anon USING (true);
    END IF;
END $$;

-- ============================================
-- Rendimiento: índices
-- En Wellness "fecha" es TIMESTAMPTZ: PostgreSQL no permite indexar
-- "fecha::date". Las consultas del día usan rangos
-- (fecha >= hoy AND fecha < hoy + 1), que usan estos índices.
-- ============================================
CREATE INDEX IF NOT EXISTS idx_producto_sucursal_sucursal ON producto_sucursal(sucursal_id, producto_id);
CREATE INDEX IF NOT EXISTS idx_inscripciones_sucursal_persona ON inscripciones(sucursal_id, persona_id);
CREATE INDEX IF NOT EXISTS idx_empleados_persona_estado ON empleados(persona_id, estado);
CREATE INDEX IF NOT EXISTS idx_empleado_caja_empleado_estado ON empleado_caja(empleado_id, estado);
CREATE INDEX IF NOT EXISTS idx_registros_acceso_sucursal_fecha ON registros_acceso(sucursal_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_registros_acceso_persona_fecha ON registros_acceso(persona_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_ventas_productos_sucursal_fecha ON ventas_productos(sucursal_id, fecha);
CREATE INDEX IF NOT EXISTS idx_ventas_servicios_sucursal_fecha ON ventas_servicios(sucursal_id, fecha);
CREATE INDEX IF NOT EXISTS idx_detalle_venta_productos_venta ON detalle_venta_productos(venta_producto_id);
CREATE INDEX IF NOT EXISTS idx_detalle_venta_servicios_venta ON detalle_venta_servicios(venta_servicio_id);
CREATE INDEX IF NOT EXISTS idx_detalle_venta_servicios_inscripcion ON detalle_venta_servicios(inscripcion_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_caja_caja_fecha ON movimientos_caja(caja_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_movimientos_caja_venta_producto ON movimientos_caja(venta_producto_id) WHERE venta_producto_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_movimientos_caja_venta_servicio ON movimientos_caja(venta_servicio_id) WHERE venta_servicio_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pagos_pendientes_venta ON pagos_pendientes(venta_servicio_id);

-- ============================================
-- Cambio de fechas de inscripción: motivo obligatorio (ya aplicado en Supabase)
-- ============================================
ALTER TABLE movimientos_fechas_inscripcion ADD COLUMN IF NOT EXISTS motivo TEXT;

-- ============================================
-- Wellness: filtro de estado (activo/inactivo) en la lista de miembros
-- Busca si la persona tiene una inscripción vigente en la sucursal; con este
-- índice parcial la búsqueda solo recorre inscripciones activas.
-- ============================================
CREATE INDEX IF NOT EXISTS idx_inscripciones_activas_persona_sucursal
    ON inscripciones(persona_id, sucursal_id)
    WHERE estado = 1 AND estado_inscripcion = 'activo';
