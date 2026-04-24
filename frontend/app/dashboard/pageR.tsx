// ============================================
// Frontend - Dashboard Principal
// Archivo: app/dashboard/page.tsx
// ============================================

'use client';
import Navbar from '@/components/Navbar';
import { useState, useEffect } from 'react';
import Link from 'next/link';

interface DashboardData {
  revenue: {
    total_sales: number;
    total_revenue: number;
    avg_sale: number;
    total_discounts: number;
  };
  stock: {
    total_products: number;
    total_stock: number;
    low_stock_items: number;
  };
  top_products: Array<{
    id: string;
    name: string;
    total_sold: number;
  }>;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/daily`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) throw new Error('Error al obtener datos');

      const dashboardData = await response.json();
      setData(dashboardData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-red-50 p-4">
        <div className="max-w-md mx-auto mt-20 bg-white rounded-lg shadow p-6">
          <p className="text-red-600 font-semibold">Error: {error}</p>
          <button
            onClick={fetchDashboardData}
            className="mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }


  return (
     <div>
       <Navbar />
       {
            <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Resumen del día</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tarjetas de Resumen */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total de Ventas */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="text-sm text-gray-600 font-medium">Total de Ventas</div>
            <div className="text-3xl font-bold text-blue-600 mt-2">
              {data?.revenue.total_sales || 0}
            </div>
            <div className="text-xs text-gray-500 mt-2">Hoy</div>
          </div>

          {/* Ingresos */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="text-sm text-gray-600 font-medium">Ingresos</div>
            <div className="text-3xl font-bold text-green-600 mt-2">
              ${(Number(data?.revenue.total_revenue) || 0).toFixed(2)}
            </div>
            <div className="text-xs text-gray-500 mt-2">Hoy</div>
          </div>

          {/* Promedio por Venta */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
            <div className="text-sm text-gray-600 font-medium">Promedio/Venta</div>
            <div className="text-3xl font-bold text-yellow-600 mt-2">
              ${(Number(data?.revenue.avg_sale) || 0).toFixed(2)}
            </div>
            <div className="text-xs text-gray-500 mt-2">Hoy</div>
          </div>

          {/* Descuentos Aplicados */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
            <div className="text-sm text-gray-600 font-medium">Descuentos</div>
            <div className="text-3xl font-bold text-red-600 mt-2">
              ${(Number(data?.revenue.total_discounts) || 0).toFixed(2)}
            </div>
            <div className="text-xs text-gray-500 mt-2">Hoy</div>
          </div>
        </div>

        {/* Sección de Inventario */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Inventario */}
          <div className="bg-white rounded-lg shadow p-6 lg:col-span-1">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Inventario</h2>
            
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="text-sm text-gray-600">Total de Productos</div>
                <div className="text-2xl font-bold text-blue-600 mt-1">
                  {data?.stock.total_products || 0}
                </div>
              </div>

              <div className="p-4 bg-green-50 rounded-lg">
                <div className="text-sm text-gray-600">Stock Total</div>
                <div className="text-2xl font-bold text-green-600 mt-1">
                  {data?.stock.total_stock || 0} unidades
                </div>
              </div>

              <div className="p-4 bg-orange-50 rounded-lg">
                <div className="text-sm text-gray-600">Stock Bajo (&lt;10)</div>
                <div className="text-2xl font-bold text-orange-600 mt-1">
                  {data?.stock.low_stock_items || 0} productos
                </div>
              </div>
            </div>

            <Link
              href="/inventory"
              className="w-full mt-6 bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 transition text-center block"
            >
              Ir a Inventario
            </Link>
          </div>

          {/* Productos Más Vendidos */}
          <div className="bg-white rounded-lg shadow p-6 lg:col-span-2">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Productos Más Vendidos Hoy
            </h2>

            {data?.top_products && data.top_products.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-gray-600">
                        Producto
                      </th>
                      <th className="text-right px-4 py-3 text-sm font-semibold text-gray-600">
                        Vendidas
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.top_products.map((product) => (
                      <tr key={product.id} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{product.name}</td>
                        <td className="text-right px-4 py-3 text-sm font-semibold text-gray-900">
                          {product.total_sold} unid.
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No hay ventas hoy</p>
            )}

            <Link
              href="/sales"
              className="w-full mt-6 bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600 transition text-center block"
            >
              Nueva Venta
            </Link>
          </div>
        </div>

        {/* Acciones Rápidas */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              href="/inventory"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📦</div>
              <div className="text-sm font-medium text-gray-900">Ver Inventario</div>
            </Link>

            <Link
              href="/sales"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">💰</div>
              <div className="text-sm font-medium text-gray-900">Nueva Venta</div>
            </Link>

            <Link
              href="/reports"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📊</div>
              <div className="text-sm font-medium text-gray-900">Reportes</div>
            </Link>

            <button
              onClick={fetchDashboardData}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">🔄</div>
              <div className="text-sm font-medium text-gray-900">Actualizar</div>
            </button>
          </div>
        </div>
      </div>
    </div>
       }
     </div>
   );
}
