// ============================================
// Frontend - Página de Clientes
// Archivo: frontend/app/clients/page.tsx
// ============================================

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

interface Client {
  customer_name: string;
  customer_phone: string;
  total_purchases: number;
  total_spent: number;
  last_purchase_date: string;
  purchase_count: number;
}

interface ClientDetail extends Client {
  purchases: Array<{
    id: string;
    sale_date: string;
    total_amount: number;
    items_count: number;
    discount_percentage: number;
  }>;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<ClientDetail | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/clients`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setClients(data);
      } else {
        setError('Error al cargar clientes');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (client: Client) => {
    setLoadingDetails(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/clients/${encodeURIComponent(client.customer_name)}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setSelectedClient(data);
        setShowModal(true);
      }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const filteredClients = clients.filter(
    (client) =>
      client.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.customer_phone.includes(searchTerm)
  );

  const sortedClients = [...filteredClients].sort(
    (a, b) => b.total_spent - a.total_spent
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">👥 Clientes</h1>
          <p className="text-gray-500 mt-1">
            Gestiona tu cartera de clientes y visualiza su historial de compras
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="text-sm text-gray-600 font-medium">Total de Clientes</div>
            <div className="text-3xl font-bold text-blue-600 mt-2">
              {clients.length}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="text-sm text-gray-600 font-medium">Ingresos Totales</div>
            <div className="text-3xl font-bold text-green-600 mt-2">
              ${clients
                .reduce((sum, c) => sum + (Number(c.total_spent) || 0), 0)
                .toFixed(2)}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
            <div className="text-sm text-gray-600 font-medium">Promedio por Cliente</div>
            <div className="text-3xl font-bold text-purple-600 mt-2">
              ${
                clients.length > 0
                  ? (
                      clients.reduce((sum, c) => sum + (Number(c.total_spent) || 0), 0) /
                      clients.length
                    ).toFixed(2)
                  : 0
              }
            </div>
          </div>
        </div>

        {/* Búsqueda */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <input
            type="text"
            placeholder="Buscar por nombre o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Mensajes */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-700">❌ {error}</p>
          </div>
        )}

        {/* Tabla de Clientes */}
        {loading ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-600">Cargando clientes...</p>
          </div>
        ) : sortedClients.length > 0 ? (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-6 py-4 font-semibold text-gray-700">
                      Nombre
                    </th>
                    <th className="text-left px-6 py-4 font-semibold text-gray-700">
                      Teléfono
                    </th>
                    <th className="text-right px-6 py-4 font-semibold text-gray-700">
                      Compras
                    </th>
                    <th className="text-right px-6 py-4 font-semibold text-gray-700">
                      Total Gastado
                    </th>
                    <th className="text-left px-6 py-4 font-semibold text-gray-700">
                      Última Compra
                    </th>
                    <th className="text-center px-6 py-4 font-semibold text-gray-700">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sortedClients.map((client, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        👤 {client.customer_name}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        <a
                          href={`https://wa.me/${client.customer_phone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:text-green-800 font-semibold"
                        >
                          📱 {client.customer_phone}
                        </a>
                      </td>
                      <td className="text-right px-6 py-4 font-semibold text-blue-600">
                        {client.purchase_count}
                      </td>
                      <td className="text-right px-6 py-4 font-semibold text-green-600">
                        ${(Number(client.total_spent) || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-gray-600 text-sm">
                        {new Date(client.last_purchase_date).toLocaleDateString('es-EC')}
                      </td>
                      <td className="text-center px-6 py-4">
                        <button
                          onClick={() => handleViewDetails(client)}
                          disabled={loadingDetails}
                          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm transition font-semibold"
                        >
                          📋 Detalles
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-600">
              {searchTerm ? 'No hay clientes que coincidan' : 'No hay clientes registrados'}
            </p>
          </div>
        )}

        {/* Modal de Detalles */}
        {showModal && selectedClient && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-screen overflow-y-auto">
              {/* Header Modal */}
              <div className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center sticky top-0">
                <div>
                  <h2 className="text-2xl font-bold">👤 {selectedClient.customer_name}</h2>
                  <p className="text-blue-100 text-sm mt-1">📱 {selectedClient.customer_phone}</p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-2xl hover:bg-blue-700 p-2 rounded transition"
                >
                  ✕
                </button>
              </div>

              <div className="p-6">
                {/* Estadísticas del Cliente */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <div className="text-sm text-gray-600 mb-2">Total de Compras</div>
                    <div className="text-2xl font-bold text-blue-600">
                      {selectedClient.purchase_count}
                    </div>
                  </div>

                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <div className="text-sm text-gray-600 mb-2">Monto Total</div>
                    <div className="text-2xl font-bold text-green-600">
                      ${(Number(selectedClient.total_spent) || 0).toFixed(2)}
                    </div>
                  </div>

                  <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                    <div className="text-sm text-gray-600 mb-2">Ticket Promedio</div>
                    <div className="text-2xl font-bold text-purple-600">
                      $
                      {selectedClient.purchase_count > 0
                        ? (
                            (Number(selectedClient.total_spent) || 0) /
                            selectedClient.purchase_count
                          ).toFixed(2)
                        : 0}
                    </div>
                  </div>
                </div>

                {/* Historial de Compras */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    📋 Historial de Compras
                  </h3>

                  {selectedClient.purchases && selectedClient.purchases.length > 0 ? (
                    <div className="space-y-3">
                      {selectedClient.purchases.map((purchase) => (
                        <div
                          key={purchase.id}
                          className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="text-sm text-gray-500">
                                📅{' '}
                                {new Date(purchase.sale_date).toLocaleDateString('es-EC', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })}
                              </p>
                            </div>
                            <span className="font-semibold text-green-600">
                              ${(Number(purchase.total_amount) || 0).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm text-gray-600">
                            <span>📦 {purchase.items_count} producto(s)</span>
                            {purchase.discount_percentage > 0 && (
                              <span className="text-red-600">
                                Descuento: {purchase.discount_percentage}%
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No hay historial de compras</p>
                  )}
                </div>

                {/* Botones */}
                <div className="mt-6 pt-6 border-t border-gray-200 flex gap-4">
                  <a
                    href={`https://wa.me/${selectedClient.customer_phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition font-semibold text-center"
                  >
                    💬 Enviar WhatsApp
                  </a>
                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-lg transition font-semibold"
                  >
                    ✕ Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Acciones Rápidas */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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

            <Link
              href="/dashboard"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">📈</div>
              <div className="text-sm font-medium text-gray-900">Dashboard</div>
            </Link>

            <button
              onClick={fetchClients}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
            >
              <div className="text-2xl mb-2">🔄</div>
              <div className="text-sm font-medium text-gray-900">Recargar</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
