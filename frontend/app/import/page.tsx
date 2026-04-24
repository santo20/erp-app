// ============================================
// Frontend - Página de Importación Excel (CORREGIDA)
// Archivo: frontend/app/import/page.tsx
// ============================================

'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';

interface ProductRow {
  name: string;
  price: string | number;
  cost?: string | number;
  stock_quantity: string | number;
  sku?: string;
  category?: string;
  description?: string;
}

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

export default function ImportPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [preview, setPreview] = useState<ProductRow[]>([]);
  const [allProducts, setAllProducts] = useState<ProductRow[]>([]); // GUARDAR TODOS
  const [fileName, setFileName] = useState('');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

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

        // Parsear CSV
        const rows = parseFile(data as string);
        
        if (rows.length === 0) {
          setError('El archivo está vacío o no tiene formato correcto');
          return;
        }

        // GUARDAR TODOS los productos
        setAllProducts(rows);
        // Mostrar solo los primeros 5 en preview
        setPreview(rows.slice(0, 5));
      };
      reader.readAsText(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al leer archivo');
    }
  };

  const parseFile = (content: string): ProductRow[] => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    const nameIndex = headers.indexOf('nombre');
    const priceIndex = headers.indexOf('precio');
    const stockIndex = headers.indexOf('stock');

    if (nameIndex === -1 || priceIndex === -1 || stockIndex === -1) {
      throw new Error('El archivo debe tener columnas: Nombre, Precio, Stock');
    }

    const costIndex = headers.indexOf('costo');
    const skuIndex = headers.indexOf('sku');
    const categoryIndex = headers.indexOf('categoria');
    const descIndex = headers.indexOf('descripcion');

    const products: ProductRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      
      if (values[nameIndex] && values[priceIndex] && values[stockIndex]) {
        products.push({
          name: values[nameIndex],
          price: parseFloat(values[priceIndex]) || 0,
          cost: costIndex !== -1 ? parseFloat(values[costIndex]) || undefined : undefined,
          stock_quantity: parseInt(values[stockIndex]) || 0,
          sku: skuIndex !== -1 ? values[skuIndex] : undefined,
          category: categoryIndex !== -1 ? values[categoryIndex] : undefined,
          description: descIndex !== -1 ? values[descIndex] : undefined,
        });
      }
    }

    return products;
  };

  const handleImport = async () => {
    // IMPORTAR TODOS los productos, no solo los 5 de preview
    if (allProducts.length === 0) {
      setError('No hay productos para importar');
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

      // Importar CADA producto de allProducts (no solo preview)
      for (let i = 0; i < allProducts.length; i++) {
        const product = allProducts[i];

        try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify({
                name: product.name,
                description: product.description || null,
                price: parseFloat(String(product.price)),
                cost: product.cost ? parseFloat(String(product.cost)) : null,
                stock_quantity: parseInt(String(product.stock_quantity)),
                sku: product.sku || null,
                category: product.category || null,
              }),
            }
          );

          if (response.ok) {
            successCount++;
          } else {
            failedCount++;
            errors.push(`Fila ${i + 2}: ${product.name} - Error al guardar`);
          }
        } catch (err) {
          failedCount++;
          errors.push(`Fila ${i + 2}: ${product.name} - ${err}`);
        }
      }

      setImportResult({
        success: successCount,
        failed: failedCount,
        errors: errors,
      });

      if (successCount > 0) {
        setSuccess(`✅ ${successCount} producto(s) importado(s) correctamente`);
      }
      if (failedCount > 0) {
        setError(`❌ ${failedCount} producto(s) fallaron`);
      }

      setPreview([]);
      setAllProducts([]);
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
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">📥 Importar Productos</h1>
          <p className="text-gray-500 mt-1">Carga múltiples productos desde Excel o CSV</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Instrucciones */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-blue-900 mb-4">📋 Instrucciones</h2>
          <div className="text-blue-800 space-y-2 text-sm">
            <p><strong>1. Crea un archivo Excel o CSV con estas columnas:</strong></p>
            <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
              Nombre | Precio | Stock | Costo (opcional) | SKU (opcional) | Categoria (opcional) | Descripcion (opcional)
            </div>
            <p><strong>2. Ejemplo de datos:</strong></p>
            <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
              Laptop Dell | 1500 | 10 | 800 | SKU-001 | Electrónica | Laptop 15 pulgadas
              <br />
              Mouse Logitech | 50 | 50 | 20 | SKU-002 | Accesorios | Mouse inalámbrico
            </div>
            <p><strong>3. Sube el archivo aquí abajo</strong></p>
            <p><strong>4. Revisa la vista previa (primeros 5)</strong></p>
            <p><strong>5. Click en [Importar] para guardar TODOS</strong></p>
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
              📊 Vista Previa (primeros {preview.length} de {allProducts.length} productos)
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Se importarán TODOS los {allProducts.length} productos cuando hagas click en [Importar]
            </p>

            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      Nombre
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">
                      Precio
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">
                      Stock
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">
                      Costo
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      SKU
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">
                      Categoría
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {preview.map((product, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="text-right px-4 py-3 text-green-600 font-semibold">
                        ${parseFloat(String(product.price)).toFixed(2)}
                      </td>
                      <td className="text-right px-4 py-3 font-semibold">
                        {product.stock_quantity}
                      </td>
                      <td className="text-right px-4 py-3 text-gray-600">
                        {product.cost ? `$${parseFloat(String(product.cost)).toFixed(2)}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">
                        {product.sku || '-'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {product.category || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Botones de Acción */}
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
                    Importando {allProducts.length} productos...
                  </span>
                ) : (
                  `✓ Importar ${allProducts.length} Productos`
                )}
              </button>

              <button
                onClick={() => {
                  setPreview([]);
                  setAllProducts([]);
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
                <div className="text-sm text-gray-600 mb-2">Exitosos</div>
                <div className="text-3xl font-bold text-green-600">
                  {importResult.success}
                </div>
              </div>

              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <div className="text-sm text-gray-600 mb-2">Fallidos</div>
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
                    <li>... y {importResult.errors.length - 10} más</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Acciones */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              href="/inventory"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📦</div>
              <div className="text-sm font-medium text-gray-900">Inventario</div>
            </Link>

            <Link
              href="/dashboard"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📊</div>
              <div className="text-sm font-medium text-gray-900">Dashboard</div>
            </Link>

            <Link
              href="/sales"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">💰</div>
              <div className="text-sm font-medium text-gray-900">Ventas</div>
            </Link>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">➕</div>
              <div className="text-sm font-medium text-gray-900">Cargar Otro</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
