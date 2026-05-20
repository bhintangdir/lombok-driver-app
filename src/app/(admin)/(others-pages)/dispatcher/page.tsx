"use client";

import React, { useEffect, useState } from "react";
import { dataService, Order, Driver, Service, PaymentMethod } from "@/utils/dataService";
import Button from "@/components/ui/button/Button";

export default function DispatcherManagement() {
  // Database assets state
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [appName, setAppName] = useState("Lombok Driver");
  const [appThemeColor, setAppThemeColor] = useState("preset_green");
  const [isLoading, setIsLoading] = useState(true);

  // Manual Driver Assignment Modal State
  const [activeOrderToAssign, setActiveOrderToAssign] = useState<Order | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState("");

  // WhatsApp Review Modal State
  const [activeOrderToDispatch, setActiveOrderToDispatch] = useState<Order | null>(null);
  const [customWAMessage, setCustomWAMessage] = useState("");

  // UI Toasts notifications
  const [successToast, setSuccessToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  // Load database assets
  const loadDispatcherAssets = async () => {
    setIsLoading(true);
    try {
      const allOrders = await dataService.getOrders();
      setOrders(allOrders);

      const allDrivers = await dataService.getDrivers();
      setDrivers(allDrivers);

      const allServices = await dataService.getServices();
      setServices(allServices);

      const allPaymentMethods = await dataService.getPaymentMethods();
      setPaymentMethods(allPaymentMethods);

      const settings = await dataService.getAppSettings();
      const name = settings.find((s) => s.key === "app_name")?.value || "Lombok Driver";
      const logo = settings.find((s) => s.key === "app_logo")?.value || "preset_green";
      setAppName(name);
      setAppThemeColor(logo);
    } catch (e) {
      console.error(e);
      setErrorToast("Gagal memuat data transaksi dispatcher.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDispatcherAssets();
  }, []);

  // Filter orders into corresponding queues
  const pendingOrders = orders.filter((o) => o.status === "pending");
  const activeOrders = orders.filter((o) => ["assigned", "picked_up", "en_route"].includes(o.status));

  // Determine available drivers for manual assignment
  const availableDrivers = drivers.filter(
    (d) => d.status === "active" && d.is_available
  );

  // Handle Driver Assignment Selection
  const handleOpenAssignModal = (order: Order) => {
    setActiveOrderToAssign(order);
    
    // Suggest first matching vehicle type driver
    const orderServ = services.find((s) => s.id === order.service_id);
    let matchedDriver = "";
    
    const pool = availableDrivers.filter((d) => {
      if (orderServ?.code === "ride" || orderServ?.code === "delivery") {
        return d.vehicle_type === "motorcycle";
      }
      if (orderServ?.code === "car") {
        return d.vehicle_type === "car";
      }
      return true;
    });

    if (pool.length > 0) {
      matchedDriver = pool[0].id;
    } else if (availableDrivers.length > 0) {
      matchedDriver = availableDrivers[0].id;
    }
    
    setSelectedDriverId(matchedDriver);
  };

  const handleConfirmAssignment = async () => {
    if (!activeOrderToAssign || !selectedDriverId) {
      setErrorToast("Silakan pilih driver terlebih dahulu.");
      return;
    }

    try {
      await dataService.updateOrderStatus(activeOrderToAssign.id, "assigned", selectedDriverId);
      setSuccessToast(`Driver berhasil ditunjuk untuk pesanan #${activeOrderToAssign.id.split("-").pop()}`);
      setTimeout(() => setSuccessToast(""), 3000);
      
      // Close modal & reload list
      setActiveOrderToAssign(null);
      loadDispatcherAssets();
    } catch (err) {
      setErrorToast("Gagal mengalokasikan driver.");
    }
  };

  // Compile WhatsApp formatted text message template
  const handleOpenWhatsAppDispatch = (order: Order, driver: Driver) => {
    setActiveOrderToDispatch(order);
    
    const orderServ = services.find((s) => s.id === order.service_id);
    const payment = paymentMethods.find((p) => p.id === order.payment_method_id);
    const orderIdShort = order.id.split("-").pop()?.toUpperCase() || order.id;

    let itemDetailsText = "";
    if (orderServ?.code === "delivery" && order.item_description) {
      itemDetailsText = `\n📦 RINCIAN PAKET:\n- ${order.item_description}\n`;
    } else if (orderServ?.code === "shopping" && order.shopping_notes) {
      itemDetailsText = `\n🛒 DAFTAR BELANJA JASTIP:\n- ${order.shopping_notes}\n💰 Uang Talangan: Rp ${(order.estimated_goods_price || 0).toLocaleString()}\n`;
    }

    const messageTemplate = 
`🚀 DISPATCH ORDER [${appName.toUpperCase()}]
----------------------------------
🆔 ID ORDER: #${orderIdShort}
🛠️ LAYANAN: ${orderServ ? orderServ.name : "Layanan Driver"}

🟢 PENJEMPUTAN:
📍 Alamat: ${order.pickup_address}
${order.pickup_map_link ? `🗺️ Peta Jemput: ${order.pickup_map_link}` : ""}

🎯 PENGANTARAN:
📍 Alamat: ${order.destination_address}
${order.destination_map_link ? `🗺️ Peta Antar: ${order.destination_map_link}` : ""}
${itemDetailsText}
💵 ONGKIR TARIF: Rp ${(order.fare || 0).toLocaleString()}
💳 CARA BAYAR: ${payment ? payment.name : "Tunai"} (${order.payment_status === "paid" ? "Lunas" : "Belum Lunas"})
${order.notes ? `\n💬 CATATAN CUSTOMER:\n"${order.notes}"` : ""}
----------------------------------
Harap konfirmasi ke dispatcher jika siap meluncur. Utamakan keselamatan berkendara! 🌴`;

    setCustomWAMessage(messageTemplate);
  };

  const handleSendWhatsAppAPI = (driverPhone: string) => {
    if (!customWAMessage) return;
    
    // Format Indonesian number 08xxx to international 628xxx
    let formattedPhone = driverPhone.replace(/\D/g, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "62" + formattedPhone.substring(1);
    }
    
    const encodedText = encodeURIComponent(customWAMessage);
    const waUrl = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodedText}`;
    
    window.open(waUrl, "_blank");
    setActiveOrderToDispatch(null);
    setSuccessToast("Membuka chat WhatsApp Driver...");
    setTimeout(() => setSuccessToast(""), 3000);
  };

  // Modify order lifecycle status inside dispatcher
  const handleTransitionStatus = async (id: string, nextStatus: Order["status"]) => {
    try {
      await dataService.updateOrderStatus(id, nextStatus);
      setSuccessToast(`Status pesanan diperbarui menjadi ${nextStatus.replace("_", " ")}`);
      setTimeout(() => setSuccessToast(""), 3000);
      loadDispatcherAssets();
    } catch (err) {
      setErrorToast("Gagal memperbarui status orderan.");
    }
  };

  // Administrative order deletion
  const handleDeleteOrder = async (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
      try {
        await dataService.deleteOrder(id);
        setSuccessToast("Pesanan berhasil dihapus.");
        setTimeout(() => setSuccessToast(""), 3000);
        loadDispatcherAssets();
      } catch (err) {
        setErrorToast("Gagal menghapus pesanan.");
      }
    }
  };

  // Helper theme styling mapper
  const getThemeTextClass = () => {
    if (appThemeColor === "preset_blue") return "text-blue-600 dark:text-blue-400";
    if (appThemeColor === "preset_orange") return "text-orange-500 dark:text-orange-400";
    if (appThemeColor === "preset_purple") return "text-purple-600 dark:text-purple-400";
    return "text-emerald-500 dark:text-emerald-400"; // default preset_green
  };

  const getThemeBgClass = () => {
    if (appThemeColor === "preset_blue") return "bg-blue-600 hover:bg-blue-700";
    if (appThemeColor === "preset_orange") return "bg-orange-500 hover:bg-orange-600";
    if (appThemeColor === "preset_purple") return "bg-purple-600 hover:bg-purple-700";
    return "bg-emerald-600 hover:bg-emerald-700"; // default preset_green
  };

  const getServiceBadgeClass = (code: string) => {
    switch (code) {
      case "ride":
        return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900";
      case "car":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900";
      case "delivery":
        return "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/20 dark:text-cyan-400 dark:border-cyan-900";
      case "shopping":
        return "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/20 dark:text-orange-400 dark:border-orange-900";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-6 space-y-6">
      
      {/* Header Info */}
      <div>
        <h1 className="text-xl font-bold text-gray-800 dark:text-white/90 sm:text-2xl flex items-center gap-2">
          📞 Panel Dispatcher & WhatsApp Notifikasi (Lean Dispatch)
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Kelola rute penugasan driver lokal secara instan. Tunjuk pengemudi secara manual, susun notifikasi WhatsApp terformat rapi dengan koordinat Google Maps, dan pantau siklus transaksi secara real-time.
        </p>
      </div>

      {/* Dynamic Mini-Toasts */}
      {errorToast && (
        <div className="p-4 text-sm text-error-800 bg-error-50 dark:bg-error-950/20 dark:text-error-400 rounded-2xl border border-error-200 dark:border-error-800">
          <strong>Peringatan:</strong> {errorToast}
        </div>
      )}
      {successToast && (
        <div className="p-4 text-sm text-success-800 bg-success-50 dark:bg-success-950/20 dark:text-success-400 rounded-2xl border border-success-200 dark:border-success-800 animate-pulse">
          <strong>Sukses:</strong> {successToast}
        </div>
      )}

      {/* Main Two-Queue grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* COLUMN 1 (5 cols): WAITING QUEUE (PENDING ORDERS) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-850 px-4 py-3 rounded-2xl border border-gray-200/50 dark:border-gray-800/50">
            <h2 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
              ⏳ Menunggu Driver (Pending)
              <span className="bg-amber-500 text-white rounded-full px-2 py-0.5 text-[9px] font-bold">
                {pendingOrders.length}
              </span>
            </h2>
            <span className="text-[10px] text-gray-400 font-medium">Lombok Driver Pool</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-gray-400 text-xs">Memuat orderan masuk...</div>
          ) : pendingOrders.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl space-y-2">
              <span className="text-3xl block">🚴</span>
              <strong className="text-[11px] font-bold block text-gray-700 dark:text-gray-300">Antrean Pending Bersih</strong>
              <p className="text-[9px] text-gray-400 max-w-[200px] mx-auto leading-relaxed">
                Semua pesanan yang masuk telah dialokasikan ke driver. Buat pesanan baru tanpa driver di PWA Simulator!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => {
                const orderServ = services.find((s) => s.id === order.service_id);
                return (
                  <div
                    key={order.id}
                    className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-4 relative overflow-hidden transition hover:border-gray-300 dark:hover:border-gray-700"
                  >
                    {/* Top Header Card */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <strong className="text-gray-800 dark:text-white block text-sm">
                          #{order.id.split("-").pop()?.toUpperCase()}
                        </strong>
                        <span className="text-[8px] text-gray-400 block mt-0.5">
                          Masuk: {order.created_at ? new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-"}
                        </span>
                      </div>
                      
                      {orderServ && (
                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border ${getServiceBadgeClass(orderServ.code)}`}>
                          {orderServ.name.split(" ")[0]}
                        </span>
                      )}
                    </div>

                    {/* Routing Details */}
                    <div className="space-y-2 text-[10px]">
                      <div className="flex gap-2">
                        <span className="text-xs">🟢</span>
                        <div className="min-w-0">
                          <strong className="text-gray-500 block text-[9px] font-bold uppercase tracking-wide">Titik Jemput</strong>
                          <span className="text-gray-800 dark:text-white/80 block truncate" title={order.pickup_address}>
                            {order.pickup_address}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-xs">🎯</span>
                        <div className="min-w-0">
                          <strong className="text-gray-500 block text-[9px] font-bold uppercase tracking-wide">Titik Antar</strong>
                          <span className="text-gray-800 dark:text-white/80 block truncate" title={order.destination_address}>
                            {order.destination_address}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Adaptive content specs */}
                    {order.item_description && (
                      <div className="p-2.5 bg-cyan-50/40 dark:bg-cyan-950/10 border border-cyan-100 dark:border-cyan-900/30 rounded-xl text-[9px] text-cyan-800 dark:text-cyan-400">
                        <strong>📦 Paket:</strong> {order.item_description}
                      </div>
                    )}
                    {order.shopping_notes && (
                      <div className="p-2.5 bg-orange-50/40 dark:bg-orange-950/10 border border-orange-100 dark:border-orange-900/30 rounded-xl text-[9px] text-orange-800 dark:text-orange-400 space-y-1">
                        <div><strong>🛒 Belanja:</strong> {order.shopping_notes}</div>
                        <div><strong>💰 Uang Talangan:</strong> Rp {(order.estimated_goods_price || 0).toLocaleString()}</div>
                      </div>
                    )}

                    {/* Footer Info */}
                    <div className="pt-3 border-t border-gray-100 dark:border-gray-850 flex justify-between items-center text-[10px]">
                      <div>
                        <span className="text-gray-400 block text-[8px] uppercase font-bold">Total Ongkir</span>
                        <strong className="text-gray-850 dark:text-white text-xs font-black">
                          Rp {order.fare?.toLocaleString()}
                        </strong>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => handleOpenAssignModal(order)}
                        className={`px-3 py-1.5 rounded-xl text-white text-[10px] font-bold shadow-theme-xs transition active:scale-95 cursor-pointer ${getThemeBgClass()}`}
                      >
                        👤 Alokasikan Driver
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* COLUMN 2 (7 cols): DISPATCH CONTROL & ACTIVE ORDERS QUEUE */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-850 px-4 py-3 rounded-2xl border border-gray-200/50 dark:border-gray-800/50">
            <h2 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
              🚴 Driver Ditunjuk & Di Jalan (Assigned / Active)
              <span className="bg-emerald-500 text-white rounded-full px-2 py-0.5 text-[9px] font-bold">
                {activeOrders.length}
              </span>
            </h2>
            <span className="text-[10px] text-gray-400 font-medium">Control Center</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-gray-400 text-xs">Memuat orderan berjalan...</div>
          ) : activeOrders.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl space-y-2">
              <span className="text-3xl block">📡</span>
              <strong className="text-[11px] font-bold block text-gray-700 dark:text-gray-300">Belum Ada Pengiriman Aktif</strong>
              <p className="text-[9px] text-gray-400 max-w-[250px] mx-auto leading-relaxed">
                Tidak ada pesanan aktif berstatus assigned atau di jalan. Alokasikan driver dari antrean pending di sebelah kiri untuk meluncur!
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {activeOrders.map((order) => {
                const orderServ = services.find((s) => s.id === order.service_id);
                const driver = drivers.find((d) => d.id === order.driver_id);
                const payment = paymentMethods.find((p) => p.id === order.payment_method_id);
                
                return (
                  <div
                    key={order.id}
                    className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-4 hover:border-gray-200 dark:hover:border-gray-800 transition"
                  >
                    
                    {/* Upper bar: Order Specs & Status */}
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-850">
                      <div>
                        <strong className="text-gray-800 dark:text-white text-sm">
                          #{order.id.split("-").pop()?.toUpperCase()}
                        </strong>
                        <span className="text-[9px] text-gray-400 ml-2">
                          Jarak: <strong className="font-black text-gray-700 dark:text-white">{order.distance_km} Km</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {orderServ && (
                          <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border ${getServiceBadgeClass(orderServ.code)}`}>
                            {orderServ.name.split(" ")[0]}
                          </span>
                        )}
                        {order.status === "assigned" && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400">
                            👤 Menunggu Penjemputan
                          </span>
                        )}
                        {order.status === "picked_up" && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-blue-50 border border-blue-200 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400">
                            📦 Dijemput
                          </span>
                        )}
                        {order.status === "en_route" && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-purple-50 border border-purple-200 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400 animate-pulse">
                            🚴 Di Jalan
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Routing Coordinates Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px]">
                      <div>
                        <strong className="text-gray-400 block text-[8px] font-extrabold uppercase tracking-wide">Penjemputan</strong>
                        <span className="text-gray-800 dark:text-white/80 font-medium block truncate mt-1">
                          🟢 {order.pickup_address}
                        </span>
                        {order.pickup_map_link && (
                          <a
                            href={order.pickup_map_link}
                            target="_blank"
                            className="text-[8px] text-brand-500 hover:underline block mt-1"
                          >
                            🗺️ Peta Navigasi Jemput
                          </a>
                        )}
                      </div>
                      <div>
                        <strong className="text-gray-400 block text-[8px] font-extrabold uppercase tracking-wide">Pengantaran</strong>
                        <span className="text-gray-800 dark:text-white/80 font-medium block truncate mt-1">
                          🎯 {order.destination_address}
                        </span>
                        {order.destination_map_link && (
                          <a
                            href={order.destination_map_link}
                            target="_blank"
                            className="text-[8px] text-blue-500 hover:underline block mt-1"
                          >
                            🗺️ Peta Navigasi Antar
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Jastip/Courier details */}
                    {order.item_description && (
                      <div className="p-2.5 bg-cyan-50/40 dark:bg-cyan-950/10 border border-cyan-100 dark:border-cyan-900/30 rounded-xl text-[9px] text-cyan-800 dark:text-cyan-400">
                        <strong>📦 Paket:</strong> {order.item_description}
                      </div>
                    )}
                    {order.shopping_notes && (
                      <div className="p-2.5 bg-orange-50/40 dark:bg-orange-950/10 border border-orange-100 dark:border-orange-900/30 rounded-xl text-[9px] text-orange-800 dark:text-orange-400 space-y-1">
                        <div><strong>🛒 Belanja:</strong> {order.shopping_notes}</div>
                        <div><strong>💰 Uang Talangan:</strong> Rp {(order.estimated_goods_price || 0).toLocaleString()}</div>
                      </div>
                    )}

                    {/* Driver details Card & WHATSAPP TRIGGER */}
                    {driver && (
                      <div className="p-3 bg-gray-50 dark:bg-gray-850/50 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        
                        {/* Driver profile */}
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-brand-500/10 text-lg flex items-center justify-center font-bold">
                            👨🏻‍✈️
                          </div>
                          <div>
                            <strong className="text-gray-800 dark:text-white text-[11px] block leading-snug">
                              {driver.name}
                            </strong>
                            <span className="text-[9px] text-gray-400 block mt-0.5">
                              {driver.vehicle_brand} {driver.vehicle_model} •{" "}
                              <strong className="text-[8px] font-bold border border-gray-300 dark:border-gray-700 px-1 rounded uppercase tracking-wider">
                                {driver.license_plate}
                              </strong>
                            </span>
                          </div>
                        </div>

                        {/* WhatsApp Push Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsAppDispatch(order, driver)}
                          className="px-3.5 py-2 rounded-xl text-white text-[10px] font-bold shadow-md bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center gap-1.5 cursor-pointer select-none transition"
                        >
                          <svg className="w-4.5 h-4.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.458L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.413 9.863-9.847.001-2.63-1.019-5.101-2.871-6.957C16.611 1.994 14.135.98 11.513.98c-5.444 0-9.866 4.417-9.87 9.852-.001 1.924.52 3.803 1.505 5.5l-.994 3.628 3.738-.98c1.61.879 3.079 1.274 4.755 1.274zM17.472 14.382c-.32-.16-1.89-.93-2.185-1.04-.294-.11-.51-.16-.723.16-.214.32-.83.1.04-1.024.11-.19.214-.294.51-.16.3.13 1.192.44 2.274 1.402.833.746 1.373 1.67 1.533 1.94-.16.27-.017.417-.152.551-.122.12-.27.32-.405.48-.135.16-.275.32-.55.16-.275-.16-1.74-.64-3.32-2.05-1.23-1.09-2.06-2.45-2.3-2.87-.24-.42-.025-.647.11-.78.12-.12.275-.32.413-.48.137-.16.183-.27.275-.45.09-.18.046-.34-.023-.5-.07-.16-.51-1.23-.7-1.69-.185-.45-.37-.39-.51-.39-.13 0-.28 0-.425.02-.14.02-.375.08-.57.29-.195.21-.745.73-.745 1.77s.76 2.05.865 2.19c.105.14 1.5 2.29 3.635 3.21.506.218.9.35 1.21.448.51.162.97.14 1.33.085.405-.06 1.24-.51 1.41-1 .17-.49.17-.91.12-1-.05-.09-.2-.14-.52-.3zm0 0" />
                          </svg>
                          <span>Kirim WA ke Driver 🚀</span>
                        </button>
                      </div>
                    )}

                    {/* Operational Lifecycle simulator Buttons */}
                    <div className="pt-3 border-t border-gray-100 dark:border-gray-850 flex flex-wrap gap-2 justify-between items-center text-[10px]">
                      <div>
                        <span className="text-gray-400 block text-[8px] uppercase font-bold">Bayar via</span>
                        <strong className="text-gray-850 dark:text-white">
                          {payment ? payment.name.split(" ")[0] : "Tunai"} ({order.payment_status === "paid" ? "Lunas" : "Unpaid"})
                        </strong>
                      </div>

                      <div className="flex gap-1.5">
                        
                        {/* Transition: Assigned to Picked Up / En Route */}
                        {order.status === "assigned" && (
                          <button
                            type="button"
                            onClick={() => handleTransitionStatus(order.id, orderServ?.code === "delivery" ? "picked_up" : "en_route")}
                            className="px-2.5 py-1.5 rounded-xl font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-750 dark:bg-indigo-950/20 dark:text-indigo-300 dark:hover:bg-indigo-950/40 border border-indigo-200/50 dark:border-indigo-900/30 transition cursor-pointer"
                          >
                            🚴 Mulai Jalan
                          </button>
                        )}

                        {/* Transition: Active to Completed */}
                        {(order.status === "picked_up" || order.status === "en_route") && (
                          <button
                            type="button"
                            onClick={() => handleTransitionStatus(order.id, "completed")}
                            className="px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-850 dark:bg-emerald-950/20 dark:text-emerald-300 dark:hover:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/30 transition cursor-pointer animate-pulse"
                          >
                            ✅ Selesaikan
                          </button>
                        )}

                        {/* Cancel order */}
                        <button
                          type="button"
                          onClick={() => handleTransitionStatus(order.id, "cancelled")}
                          className="px-2.5 py-1.5 rounded-xl font-bold bg-rose-50 hover:bg-rose-100 text-rose-750 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-950/40 border border-rose-200/50 dark:border-rose-900/30 transition cursor-pointer"
                        >
                          Batalkan
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          className="px-2.5 py-1.5 rounded-xl font-bold bg-gray-100 hover:bg-gray-200 text-gray-600 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-400 transition cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: MANUAL DRIVER ASSIGNMENT SELECTOR (GLASSMORPHIC OVERLAY) */}
      {/* ========================================================================= */}
      {activeOrderToAssign && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[999999] p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-2xl relative animate-scale-up">
            
            {/* Title */}
            <div className="pb-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-bold text-gray-800 dark:text-white">
                👤 Alokasikan Driver Manual
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                Tunjuk driver aktif untuk mengantarkan Pesanan #{activeOrderToAssign.id.split("-").pop()?.toUpperCase()}
              </p>
            </div>

            {/* Content Selection */}
            <div className="py-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">
                  Pilih Driver yang Tersedia & Aktif
                </label>
                
                {availableDrivers.length === 0 ? (
                  <div className="p-4 text-center text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 rounded-2xl text-xs font-semibold">
                    ⚠️ Tidak ada driver aktif yang berstatus SIAGA (Available).
                    <p className="text-[9px] text-gray-400 font-normal mt-1 leading-relaxed">
                      Aktifkan ketersediaan driver di menu <strong>"Manajemen Driver"</strong> terlebih dahulu agar pengemudi muncul di pilihan.
                    </p>
                  </div>
                ) : (
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full h-11 px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-xs text-gray-800 dark:text-white outline-none focus:border-brand-500"
                  >
                    {availableDrivers.map((drv) => (
                      <option key={drv.id} value={drv.id} className="dark:bg-gray-900 text-gray-800 dark:text-white">
                        {drv.name} ({drv.vehicle_brand} {drv.vehicle_model} • {drv.license_plate}) - Saldo: Rp {drv.balance.toLocaleString()}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Modal action bar */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setActiveOrderToAssign(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 transition font-bold"
              >
                Kembali
              </button>
              
              <button
                type="button"
                disabled={availableDrivers.length === 0 || !selectedDriverId}
                onClick={handleConfirmAssignment}
                className={`px-4 py-2.5 rounded-xl text-white font-bold transition ${
                  availableDrivers.length === 0 || !selectedDriverId
                    ? "bg-gray-300 dark:bg-gray-800 cursor-not-allowed text-gray-400"
                    : getThemeBgClass()
                }`}
              >
                Konfirmasi Penugasan
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: WHATSAPP NOTIFICATION REVIEW & DISPATCH PREVIEW */}
      {/* ========================================================================= */}
      {activeOrderToDispatch && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[999999] p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-2xl relative flex flex-col animate-scale-up max-h-[90vh]">
            
            {/* Title */}
            <div className="pb-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2">
                💬 Review Notifikasi WhatsApp Dispatcher
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                Tinjau atau edit isi pesan teks di bawah ini sebelum mempublikasikannya ke aplikasi WhatsApp Driver.
              </p>
            </div>

            {/* Message Editing Sandbox */}
            <div className="py-4 flex-1 overflow-y-auto space-y-3">
              <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">
                Pesan Teks WhatsApp Terformat (Bisa Diedit Manual)
              </label>
              
              <textarea
                value={customWAMessage}
                onChange={(e) => setCustomWAMessage(e.target.value)}
                className="w-full min-h-[260px] p-4 rounded-2xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-[10px] leading-relaxed text-gray-750 dark:text-gray-300 outline-none focus:border-emerald-500"
              />
            </div>

            {/* Footer triggers */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-xs">
              <span className="text-[9px] text-gray-400 max-w-[200px] leading-tight block">
                ⚡ Sistem akan langsung membuka ruang chat nomor Driver terdaftar di WhatsApp.
              </span>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveOrderToDispatch(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 transition font-bold"
                >
                  Kembali
                </button>
                
                <button
                  type="button"
                  onClick={() => {
                    const drv = drivers.find((d) => d.id === activeOrderToDispatch.driver_id);
                    if (drv) handleSendWhatsAppAPI(drv.phone_number);
                  }}
                  className="px-4 py-2.5 rounded-xl text-white font-bold bg-emerald-600 hover:bg-emerald-700 transition shadow-md flex items-center gap-1.5"
                >
                  🚀 Push WhatsApp Chat
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
