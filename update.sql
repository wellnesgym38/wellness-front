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
