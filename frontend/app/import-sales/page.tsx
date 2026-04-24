// ============================================
// Frontend - Importación de Ventas Históricas
// Descuento en PORCENTAJE
// Archivo: frontend/app/import-sales/page.tsx
// ============================================

'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

interface SaleRow {
  fecha: string;
  producto: string;
  cantidad: string | number;
  descuento_porcentaje: string | number;
  cliente: string;
  celular: string;
}

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

interface Product {
  id: string;
  name: string;
  price: number | string;
}

export default function ImportSalesPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [preview, setPreview] = useState<SaleRow[]>([]);
  const [allSales, setAllSales] = useState<SaleRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  // Cargar productos al iniciar
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (err) {
      console.error('Error al cargar productos:', err);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');
    setPreview([]);
    setImportResult(null);
    setFileName(file.name);

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const data = event.target?.result;
        if (!data) return;

        const rows = parseFile(data as string);

        if (rows.length === 0) {
          setError(
            'El archivo está vacío o no tiene formato correcto'
          );
          return;
        }

        setAllSales(rows);
        setPreview(rows.slice(0, 5));
      };
      reader.readAsText(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al leer archivo');
    }
  };

  const parseFile = (content: string): SaleRow[] => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());

    const fechaIndex = headers.indexOf('fecha');
    const productoIndex = headers.indexOf('producto');
    const cantidadIndex = headers.indexOf('cantidad');
    const clienteIndex = headers.indexOf('cliente');
    const celularIndex = headers.indexOf('celular');
    const descuentoIndex = headers.indexOf('descuento');

    if (
      fechaIndex === -1 ||
      productoIndex === -1 ||
      cantidadIndex === -1 ||
      clienteIndex === -1 ||
      celularIndex === -1
    ) {
      throw new Error(
        'El archivo debe tener columnas: Fecha, Producto, Cantidad, Cliente, Celular'
      );
    }

    const sales: SaleRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim());

      if (
        values[fechaIndex] &&
        values[productoIndex] &&
        values[cantidadIndex] &&
        values[clienteIndex] &&
        values[celularIndex]
      ) {
        sales.push({
          fecha: values[fechaIndex],
          producto: values[productoIndex],
          cantidad: parseInt(values[cantidadIndex]) || 0,
          descuento_porcentaje: descuentoIndex !== -1 ? parseFloat(values[descuentoIndex]) || 0 : 0,
          cliente: values[clienteIndex],
          celular: values[celularIndex],
        });
      }
    }

    return sales;
  };

  const calcularDescuentoMonto = (producto: string, cantidad: number, porcentaje: number): number => {
    const prod = products.find(
      (p) => p.name.toLowerCase() === producto.toLowerCase()
    );
    
    if (!prod) return 0;
    
    const precioUnitario = Number(prod.price) || 0;
    const subtotal = precioUnitario * cantidad;
    const descuentoMonto = (subtotal * porcentaje) / 100;
    
    return descuentoMonto;
  };

  const handleImport = async () => {
    if (allSales.length === 0) {
      setError('No hay ventas para importar');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      let successCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (let i = 0; i < allSales.length; i++) {
        const sale = allSales[i];

        try {
          // Buscar el producto por nombre
          const product = products.find(
            (p) =>
              p.name.toLowerCase() === sale.producto.toLowerCase()
          );

          if (!product) {
            failedCount++;
            errors.push(
              `Fila ${i + 2}: Producto "${sale.producto}" no encontrado`
            );
            continue;
          }

          // Calcular descuento en monto (PORCENTAJE)
          const precioUnitario = Number(product.price) || 0;
          const subtotal = precioUnitario * Number(sale.cantidad);
          const descuentoMonto = (subtotal * Number(sale.descuento_porcentaje)) / 100;

          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/sales`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify({
                product_id: product.id,
                quantity: parseInt(String(sale.cantidad)),
                discount: descuentoMonto, // Envía el descuento en monto
                sale_date: sale.fecha,
                customer_name: sale.cliente,
                customer_phone: sale.celular,
              }),
            }
          );

          if (response.ok) {
            successCount++;
          } else {
            failedCount++;
            errors.push(`Fila ${i + 2}: Error al guardar venta`);
          }
        } catch (err) {
          failedCount++;
          errors.push(`Fila ${i + 2}: ${err}`);
        }
      }

      setImportResult({
        success: successCount,
        failed: failedCount,
        errors: errors,
      });

      if (successCount > 0) {
        setSuccess(
          `✅ ${successCount} venta(s) importada(s) correctamente`
        );
      }
      if (failedCount > 0) {
        setError(`❌ ${failedCount} venta(s) fallaron`);
      }

      setPreview([]);
      setAllSales([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error en importación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            📥 Importar Ventas Históricas
          </h1>
          <p className="text-gray-500 mt-1">
            Carga tus ventas anteriores con datos del cliente
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Instrucciones */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-blue-900 mb-4">
            📋 Instrucciones
          </h2>
          <div className="text-blue-800 space-y-2 text-sm">
            <p>
              <strong>1. Crea un archivo Excel o CSV con estas columnas:</strong>
            </p>
            <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
              Fecha | Producto | Cantidad | Descuento | Cliente | Celular
            </div>

            <p>
              <strong>2. El descuento es en PORCENTAJE (%):</strong>
            </p>
            <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
              Ejemplo: Laptop $1000, Cantidad 1, Descuento 10%
              <br />
              → Se calcula: $1000 × 10% = $100 de descuento
            </div>

            <p>
              <strong>3. Ejemplo de datos:</strong>
            </p>
            <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
              2025-01-15 | Laptop Dell | 1 | 10 | Juan García | 0987654321
              <br />
              2025-01-16 | Mouse Logitech | 2 | 5 | María López | 0987654322
            </div>

            <p>
              <strong>4. Formato de fecha: YYYY-MM-DD (2025-01-15)</strong>
            </p>
            <p>
              <strong>5. Sube el archivo aquí abajo</strong>
            </p>
            <p>
              <strong>6. Revisa la vista previa</strong>
            </p>
            <p>
              <strong>
                7. Click en [Importar] para guardar TODAS las ventas
              </strong>
            </p>
          </div>
        </div>

        {/* Zona de carga */}
        <div className="bg-white rounded-lg shadow p-8 mb-8">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition"
          >
            <div className="text-4xl mb-4">📁</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Arrastra un archivo aquí o click para seleccionar
            </h3>
            <p className="text-gray-600 text-sm">
              Formatos soportados: CSV, Excel (.xlsx, .xls)
            </p>
            {fileName && (
              <p className="text-blue-600 text-sm mt-3">
                📄 Archivo seleccionado: {fileName}
              </p>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {/* Mensajes */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-8">
            <p className="text-green-700 font-medium">{success}</p>
          </div>
        )}

        {/* Vista Previa */}
        {preview.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              📊 Vista Previa (primeros {preview.length} de {allSales.length}{' '}
              registros)
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Se importarán TODOS los {allSales.length} registros cuando hagas
              click en [Importar]
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      Fecha
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      Producto
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">
                      Cantidad
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">
                      Desc. %
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">
                      Desc. $
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      Cliente
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      Celular
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {preview.map((sale, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-900">{sale.fecha}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {sale.producto}
                      </td>
                      <td className="text-right px-4 py-3 font-semibold">
                        {sale.cantidad}
                      </td>
                      <td className="text-right px-4 py-3 text-gray-600">
                        {parseFloat(String(sale.descuento_porcentaje)).toFixed(1)}%
                      </td>
                      <td className="text-right px-4 py-3 text-green-600 font-semibold">
                        $
                        {calcularDescuentoMonto(
                          sale.producto,
                          Number(sale.cantidad),
                          Number(sale.descuento_porcentaje)
                        ).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {sale.cliente}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {sale.celular}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Botones */}
            <div className="flex gap-4">
              <button
                onClick={handleImport}
                disabled={loading}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold text-white transition ${
                  loading
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 active:scale-95'
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <span className="animate-spin mr-2">⏳</span>
                    Importando {allSales.length} ventas...
                  </span>
                ) : (
                  `✓ Importar ${allSales.length} Ventas`
                )}
              </button>

              <button
                onClick={() => {
                  setPreview([]);
                  setAllSales([]);
                  setFileName('');
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-lg font-semibold text-gray-700 border border-gray-300 hover:bg-gray-50 transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Resultados */}
        {importResult && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              📈 Resultados de Importación
            </h2>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <div className="text-sm text-gray-600 mb-2">Exitosas</div>
                <div className="text-3xl font-bold text-green-600">
                  {importResult.success}
                </div>
              </div>

              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <div className="text-sm text-gray-600 mb-2">Fallidas</div>
                <div className="text-3xl font-bold text-red-600">
                  {importResult.failed}
                </div>
              </div>

              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="text-sm text-gray-600 mb-2">Total</div>
                <div className="text-3xl font-bold text-blue-600">
                  {importResult.success + importResult.failed}
                </div>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h3 className="font-semibold text-yellow-900 mb-2">
                  ⚠️ Errores ({importResult.errors.length})
                </h3>
                <ul className="text-sm text-yellow-800 space-y-1">
                  {importResult.errors.slice(0, 10).map((err, idx) => (
                    <li key={idx}>• {err}</li>
                  ))}
                  {importResult.errors.length > 10 && (
                    <li>
                      ... y {importResult.errors.length - 10} más
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Acciones */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Acciones Rápidas
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              href="/sales"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">💰</div>
              <div className="text-sm font-medium text-gray-900">
                Nueva Venta
              </div>
            </Link>

            <Link
              href="/dashboard"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📊</div>
              <div className="text-sm font-medium text-gray-900">Dashboard</div>
            </Link>

            <Link
              href="/reports"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📈</div>
              <div className="text-sm font-medium text-gray-900">Reportes</div>
            </Link>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">➕</div>
              <div className="text-sm font-medium text-gray-900">
                Cargar Otro
              </div>
            </button>
          </div>
        </div>

        {/* Ejemplo */}
        <div className="mt-8 bg-gray-100 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📄 Ejemplo de Archivo
          </h3>
          <p className="text-gray-600 mb-4">
            Así debe verse tu archivo CSV o Excel (DESCUENTO EN PORCENTAJE):
          </p>

          <div className="bg-white rounded p-4 font-mono text-xs overflow-x-auto">
            {`Fecha,Producto,Cantidad,Descuento,Cliente,Celular
2025-01-10,Laptop Dell,1,10,Juan García,0987654321
2025-01-11,Mouse Logitech,2,5,María López,0987654322
2025-01-12,Teclado Mecánico,1,0,Carlos Rodríguez,0987654323
2025-01-13,Monitor LG,1,15,Ana Martínez,0987654324
2025-01-14,Webcam Logitech,3,20,Pedro Sánchez,0987654325`}
          </div>

          <p className="text-gray-600 mt-4 text-sm">
            <strong>Nota:</strong> La columna "Descuento" es en PORCENTAJE (%).
            El sistema calcula automáticamente el monto en dinero.
          </p>
        </div>
      </div>
    </div>
  );
}
