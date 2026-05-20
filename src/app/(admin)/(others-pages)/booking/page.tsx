"use client";

import React, { useEffect, useState } from "react";
import { dataService, Order, Service, PaymentMethod, Driver } from "@/utils/dataService";
import { parseGoogleMapsLink, calculateDistance, ParsedLocation } from "@/utils/mapsParser";
import Button from "@/components/ui/button/Button";
import CustomDropdown from "@/components/ui/dropdown/CustomDropdown";
import PriceInput from "@/components/form/input/PriceInput";
import { 
  Bike, 
  Car, 
  Package, 
  ShoppingCart, 
  Map, 
  FileText, 
  MapPin, 
  ListOrdered, 
  Compass, 
  CreditCard,
  Trash2,
  XCircle,
  TrendingUp,
  Users,
  CheckCircle,
  Clock,
  AlertCircle
} from "lucide-react";

export default function BookingManagement() {
  // Services, Payment Methods, Drivers, and Orders States
  const [services, setServices] = useState<Service[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form Fields States
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [pickupLink, setPickupLink] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupLat, setPickupLat] = useState<number | null>(null);
  const [pickupLng, setPickupLng] = useState<number | null>(null);
  const [parsedPickup, setParsedPickup] = useState<ParsedLocation | null>(null);

  const [destinationLink, setDestinationLink] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [destinationLat, setDestinationLat] = useState<number | null>(null);
  const [destinationLng, setDestinationLng] = useState<number | null>(null);
  const [parsedDestination, setParsedDestination] = useState<ParsedLocation | null>(null);

  const [distance, setDistance] = useState(0);
  const [fare, setFare] = useState(0);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState("");
  const [customNotes, setCustomNotes] = useState("");

  // Dynamic conditional fields based on service code
  const [itemDescription, setItemDescription] = useState("");
  const [shoppingNotes, setShoppingNotes] = useState("");
  const [estimatedGoodsPrice, setEstimatedGoodsPrice] = useState<number | null>(null);

  // Application Settings
  const [appName, setAppName] = useState("Lombok Driver");
  const [appThemeColor, setAppThemeColor] = useState("preset_green");

  // Interaction / Matching Simulator States
  const [isSearchingDriver, setIsSearchingDriver] = useState(false);
  const [searchStep, setSearchStep] = useState<"idle" | "radar" | "success" | "pending_success">("idle");
  const [matchedDriver, setMatchedDriver] = useState<Driver | null>(null);
  const [searchCountdown, setSearchCountdown] = useState(3);

  // UI Toast notification states
  const [successToast, setSuccessToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  // Copy-to-Clipboard animation tracking
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Predefined demo location links for easy testing
  const demoLinks = [
    {
      name: "Epicentrum Mall Mataram",
      url: "https://maps.app.goo.gl/EpicentrumMall",
      locationName: "Lombok Epicentrum Mall",
    },
    {
      name: "Senggigi Beach Lombok",
      url: "https://maps.app.goo.gl/SenggigiBeach",
      locationName: "Pantai Senggigi",
    },
    {
      name: "Lombok International Airport",
      url: "https://maps.app.goo.gl/LombokAirport",
      locationName: "Bandara Internasional Lombok (BIL)",
    },
    {
      name: "RS Harapan Keluarga Mataram",
      url: "https://maps.app.goo.gl/MataramHarapanKeluarga",
      locationName: "RS Harapan Keluarga",
    },
    {
      name: "Gili Trawangan Port",
      url: "https://maps.app.goo.gl/GiliTrawangan",
      locationName: "Pelabuhan Gili Trawangan",
    },
    {
      name: "Kuta Mandalika Beach",
      url: "https://maps.app.goo.gl/KutaMandalika",
      locationName: "Pantai Kuta Mandalika",
    },
  ];

  // Load essential database assets
  const loadDatabaseAssets = async () => {
    setIsLoading(true);
    try {
      const allServices = await dataService.getServices();
      // Keep only active services
      const activeServices = allServices.filter((s) => s.is_active);
      setServices(activeServices);
      if (activeServices.length > 0) {
        setSelectedServiceId(activeServices[0].id);
      }

      const allPaymentMethods = await dataService.getPaymentMethods();
      // Keep only active payment methods
      const activePaymentMethods = allPaymentMethods.filter((p) => p.is_active);
      setPaymentMethods(activePaymentMethods);
      if (activePaymentMethods.length > 0) {
        setSelectedPaymentMethodId(activePaymentMethods[0].id);
      }

      const activeDrivers = await dataService.getDrivers();
      // Filter drivers that are active and available
      const availableDrivers = activeDrivers.filter(
        (d) => d.status === "active" && d.is_available
      );
      setDrivers(availableDrivers);

      const allOrders = await dataService.getOrders();
      setOrders(allOrders);

      // Load Settings branding
      const settings = await dataService.getAppSettings();
      const name = settings.find((s) => s.key === "app_name")?.value || "Lombok Driver";
      const logo = settings.find((s) => s.key === "app_logo")?.value || "preset_green";
      setAppName(name);
      setAppThemeColor(logo);
    } catch (e) {
      console.error("Error seeding or loading assets:", e);
      setErrorToast("Gagal memuat beberapa layanan pendukung.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDatabaseAssets();
  }, []);

  // Sync details for active selected service
  const selectedService = services.find((s) => s.id === selectedServiceId);

  // Monitor coordinates to evaluate real-time Haversine distance
  useEffect(() => {
    if (pickupLat !== null && pickupLng !== null && destinationLat !== null && destinationLng !== null) {
      const dist = calculateDistance(pickupLat, pickupLng, destinationLat, destinationLng);
      setDistance(dist);
    } else {
      setDistance(0);
    }
  }, [pickupLat, pickupLng, destinationLat, destinationLng]);

  // Compute live dynamic fare breakdown
  useEffect(() => {
    if (selectedService) {
      if (selectedService.per_km_fare === 0) {
        setFare(Math.round(selectedService.base_fare));
      } else {
        const computedFare = selectedService.base_fare + (selectedService.per_km_fare * distance);
        setFare(Math.round(computedFare));
      }
    } else {
      setFare(0);
    }
  }, [selectedService, distance]);

  // Auto Parse Pickup Links
  const handlePickupLinkChange = (url: string) => {
    setPickupLink(url);
    if (!url.trim()) {
      setParsedPickup(null);
      setPickupAddress("");
      setPickupLat(null);
      setPickupLng(null);
      return;
    }

    const parsed = parseGoogleMapsLink(url);
    setParsedPickup(parsed);
    if (parsed.success) {
      setPickupAddress(parsed.address);
      setPickupLat(parsed.lat);
      setPickupLng(parsed.lng);
    }
  };

  // Auto Parse Destination Links
  const handleDestinationLinkChange = (url: string) => {
    setDestinationLink(url);
    if (!url.trim()) {
      setParsedDestination(null);
      setDestinationAddress("");
      setDestinationLat(null);
      setDestinationLng(null);
      return;
    }

    const parsed = parseGoogleMapsLink(url);
    setParsedDestination(parsed);
    if (parsed.success) {
      setDestinationAddress(parsed.address);
      setDestinationLat(parsed.lat);
      setDestinationLng(parsed.lng);
    }
  };

  // Helper copy utility
  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setSuccessToast("Tautan Maps disalin! Tempelkan di kolom input.");
    setTimeout(() => {
      setCopiedIndex(null);
      setSuccessToast("");
    }, 2000);
  };

  // Dispatch orders into the database
  const handleOrderSubmission = (e: React.FormEvent) => {
    e.preventDefault();

    if (!pickupAddress || !destinationAddress) {
      setErrorToast("Mohon masukkan alamat penjemputan dan tujuan dengan benar.");
      setTimeout(() => setErrorToast(""), 3000);
      return;
    }

    if (!selectedServiceId || !selectedPaymentMethodId) {
      setErrorToast("Mohon pilih layanan dan metode pembayaran yang aktif.");
      setTimeout(() => setErrorToast(""), 3000);
      return;
    }

    // Trigger driver match animation
    setIsSearchingDriver(true);
    setSearchStep("radar");
    setSearchCountdown(3);
    setMatchedDriver(null);
  };

  // Control driver matching simulation lifecycle
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isSearchingDriver && searchStep === "radar") {
      interval = setInterval(() => {
        setSearchCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            // Decide Driver allocation
            const pool = drivers.filter((d) => {
              if (selectedService?.code === "ride" || selectedService?.code === "delivery") {
                return d.vehicle_type === "motorcycle";
              }
              if (selectedService?.code === "car") {
                return d.vehicle_type === "car";
              }
              return true;
            });

            if (pool.length > 0) {
              const luckyDriver = pool[Math.floor(Math.random() * pool.length)];
              setMatchedDriver(luckyDriver);
              setSearchStep("success");
              
              setTimeout(() => {
                finalizeAndSaveOrder(luckyDriver);
              }, 2500);
            } else {
              setSearchStep("pending_success");
              setTimeout(() => {
                finalizeAndSaveOrder(null);
              }, 2500);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isSearchingDriver, searchStep, drivers, selectedService]);

  // Finalize order variables and commit
  const finalizeAndSaveOrder = async (driver: Driver | null) => {
    try {
      const activePaymentMethod = paymentMethods.find((p) => p.id === selectedPaymentMethodId);
      
      const newOrder: Order = {
        id: `o-${crypto.randomUUID().substring(0, 8)}`,
        pickup_address: pickupAddress,
        pickup_lat: pickupLat,
        pickup_lng: pickupLng,
        pickup_map_link: pickupLink || null,
        destination_address: destinationAddress,
        destination_lat: destinationLat,
        destination_lng: destinationLng,
        destination_map_link: destinationLink || null,
        distance_km: distance || 0.1,
        fare: fare || (selectedService ? selectedService.base_fare : 5000),
        service_id: selectedServiceId,
        payment_method_id: selectedPaymentMethodId,
        payment_status: activePaymentMethod?.code === "wallet" ? "paid" : "unpaid",
        item_description: selectedService?.code === "delivery" ? itemDescription : null,
        shopping_notes: selectedService?.code === "shopping" ? shoppingNotes : null,
        estimated_goods_price: selectedService?.code === "shopping" ? estimatedGoodsPrice : null,
        notes: customNotes || null,
        status: driver ? "assigned" : "pending",
        driver_id: driver ? driver.id : null,
        assigned_at: driver ? new Date().toISOString() : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await dataService.saveOrder(newOrder);

      // Reload tables
      const freshOrders = await dataService.getOrders();
      setOrders(freshOrders);

      // Trigger state reset
      setPickupLink("");
      setPickupAddress("");
      setPickupLat(null);
      setPickupLng(null);
      setParsedPickup(null);
      setDestinationLink("");
      setDestinationAddress("");
      setDestinationLat(null);
      setDestinationLng(null);
      setParsedDestination(null);
      setDistance(0);
      setFare(0);
      setCustomNotes("");
      setItemDescription("");
      setShoppingNotes("");
      setEstimatedGoodsPrice(null);

      // Trigger success notifications
      setSuccessToast(
        driver 
          ? `Pemesanan berhasil! Driver ${driver.name} telah dialokasikan.` 
          : "Driver belum tersedia. Pesanan dimasukkan ke daftar antrean."
      );
      setTimeout(() => setSuccessToast(""), 4500);

    } catch (e) {
      console.error(e);
      setErrorToast("Gagal menyimpan pesanan baru.");
      setTimeout(() => setErrorToast(""), 3000);
    } finally {
      setIsSearchingDriver(false);
      setSearchStep("idle");
      setMatchedDriver(null);
    }
  };

  // Cancel order
  const handleCancelOrder = async (id: string) => {
    if (confirm("Apakah Anda yakin ingin membatalkan pesanan ini?")) {
      try {
        await dataService.updateOrderStatus(id, "cancelled", null);
        setSuccessToast("Pesanan berhasil dibatalkan.");
        setTimeout(() => setSuccessToast(""), 3000);
        
        const freshOrders = await dataService.getOrders();
        setOrders(freshOrders);
      } catch (err) {
        setErrorToast("Gagal membatalkan pesanan.");
      }
    }
  };

  // Delete order
  const handleDeleteOrder = async (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus catatan pesanan ini secara permanen?")) {
      try {
        await dataService.deleteOrder(id);
        setSuccessToast("Pesanan berhasil dihapus secara permanen.");
        setTimeout(() => setSuccessToast(""), 3000);
        
        const freshOrders = await dataService.getOrders();
        setOrders(freshOrders);
      } catch (err) {
        setErrorToast("Gagal menghapus pesanan.");
      }
    }
  };

  const getThemeTextClass = () => {
    if (appThemeColor === "preset_blue") return "text-blue-600 dark:text-blue-400";
    if (appThemeColor === "preset_orange") return "text-orange-500 dark:text-orange-400";
    if (appThemeColor === "preset_purple") return "text-purple-600 dark:text-purple-400";
    return "text-brand-500 dark:text-brand-450"; // default preset_green
  };

  const getThemeBgClass = () => {
    if (appThemeColor === "preset_blue") return "bg-blue-600 hover:bg-blue-700";
    if (appThemeColor === "preset_orange") return "bg-orange-500 hover:bg-orange-600";
    if (appThemeColor === "preset_purple") return "bg-purple-600 hover:bg-purple-700";
    return "bg-brand-500 hover:bg-brand-600"; // default preset_green
  };

  const getThemeBorderClass = () => {
    if (appThemeColor === "preset_blue") return "border-blue-200 bg-blue-50/20 dark:border-blue-900/30 dark:bg-blue-950/10";
    if (appThemeColor === "preset_orange") return "border-orange-200 bg-orange-50/20 dark:border-orange-900/30 dark:bg-orange-950/10";
    if (appThemeColor === "preset_purple") return "border-purple-200 bg-purple-50/20 dark:border-purple-900/30 dark:bg-purple-950/10";
    return "border-brand-200 bg-brand-50/10 dark:border-brand-900/20 dark:bg-brand-950/10"; // default preset_green
  };

  const renderStatusBadge = (status: Order["status"]) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
      case "assigned":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900">
            <Users className="w-3 h-3" /> Driver Cocok
          </span>
        );
      case "picked_up":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900">
            <Package className="w-3 h-3" /> Dijemput
          </span>
        );
      case "en_route":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900">
            <Bike className="w-3 h-3" /> Di Jalan
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-success-50 text-success-700 border border-success-200 dark:bg-success-950/20 dark:text-success-400 dark:border-success-900">
            <CheckCircle className="w-3 h-3" /> Selesai
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-error-50 text-error-700 border border-error-200 dark:bg-error-950/20 dark:text-error-400 dark:border-error-900">
            <XCircle className="w-3 h-3" /> Batal
          </span>
        );
      default:
        return null;
    }
  };

  const renderServiceIcon = (code: string) => {
    switch (code) {
      case "ride":
        return <Bike className="w-6 h-6 stroke-current" />;
      case "car":
        return <Car className="w-6 h-6 stroke-current" />;
      case "delivery":
        return <Package className="w-6 h-6 stroke-current" />;
      case "shopping":
        return <ShoppingCart className="w-6 h-6 stroke-current" />;
      default:
        return <Car className="w-6 h-6 stroke-current" />;
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      
      {/* Header Info */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl flex items-center gap-2">
          <Map className="w-8 h-8 text-brand-500" /> Pemesanan Layanan Customer & Google Maps Parser
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Buat pesanan baru dari sisi pelanggan secara instan, urai link share Google Maps secara otomatis untuk kalkulasi tarif, dan kelola tugas di papan antrean Admin.
        </p>
      </div>

      {/* Quick Stats Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Total Pemesanan</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white mt-1 block">{orders.length}</span>
        </div>
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Antrean Pending</span>
          <span className="text-2xl font-bold text-amber-500 mt-1 block">
            {orders.filter((o) => o.status === "pending").length}
          </span>
        </div>
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Sedang Berjalan</span>
          <span className="text-2xl font-bold text-indigo-500 mt-1 block">
            {orders.filter((o) => ["assigned", "picked_up", "en_route"].includes(o.status)).length}
          </span>
        </div>
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Selesai / Batal</span>
          <span className="text-2xl font-bold text-gray-500 mt-1 block">
            {orders.filter((o) => ["completed", "cancelled"].includes(o.status)).length}
          </span>
        </div>
      </div>

      {/* Toasts / Notifications */}
      {errorToast && (
        <div className="p-4 text-sm text-red-800 bg-red-50 dark:bg-red-950/20 dark:text-red-400 rounded-xl border border-red-200 dark:border-red-800 font-medium">
          ⚠️ {errorToast}
        </div>
      )}
      {successToast && (
        <div className="p-4 text-sm text-green-800 bg-green-50 dark:bg-green-950/20 dark:text-green-400 rounded-xl border border-green-200 dark:border-green-800 font-medium">
          ✓ {successToast}
        </div>
      )}

      {/* Main Grid: Responsive web panels without mobile phone frame simulation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN (7 cols): BOOKING FORM */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-850 p-6 rounded-3xl space-y-6 shadow-theme-xs relative">
            
            {/* Dynamic Driver Matching Radar Panel */}
            {isSearchingDriver && (
              <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md z-40 rounded-3xl p-8 flex flex-col items-center justify-center text-white text-center space-y-6">
                {searchStep === "radar" && (
                  <>
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full bg-brand-500/20 animate-ping"></div>
                      <div className="absolute inset-4 rounded-full bg-brand-500/35 animate-ping"></div>
                      <div className="absolute inset-8 rounded-full bg-brand-500/50 animate-ping"></div>
                      <div className="w-14 h-14 rounded-full bg-brand-500 flex items-center justify-center text-white font-extrabold text-2xl shadow-lg relative">
                        🛰️
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-extrabold text-lg tracking-wide">Mencari Mitra Driver Terdekat...</h4>
                      <p className="text-xs text-gray-400 leading-relaxed max-w-[280px]">
                        Sistem sedang mencari pengemudi online terdekat di area Lombok untuk Anda.
                      </p>
                    </div>
                    <div className="px-4 py-1.5 bg-white/10 rounded-full text-xs font-bold">
                      Sisa Waktu Pencarian: {searchCountdown} detik
                    </div>
                  </>
                )}

                {searchStep === "success" && matchedDriver && (
                  <div className="space-y-5 flex flex-col items-center w-full max-w-sm">
                    <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center text-3xl text-white shadow-lg relative">
                      🎉
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-extrabold text-lg text-emerald-400">Driver Ditemukan!</h4>
                      <p className="text-xs text-gray-400">Mitra pengemudi Lombok Driver telah dialokasikan.</p>
                    </div>
                    
                    {/* Matched Driver Info */}
                    <div className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center gap-4 text-left">
                      <div className="w-12 h-12 rounded-full bg-brand-500/20 text-2xl flex items-center justify-center font-bold">
                        👨🏻‍✈️
                      </div>
                      <div className="flex-1 min-w-0">
                        <strong className="text-white block truncate text-sm">{matchedDriver.name}</strong>
                        <span className="text-xs text-gray-400 block mt-0.5">{matchedDriver.vehicle_brand} {matchedDriver.vehicle_model}</span>
                        <span className="inline-block mt-1.5 px-2 py-0.5 bg-brand-500/20 text-brand-300 font-bold rounded text-[10px] uppercase tracking-wider">{matchedDriver.license_plate}</span>
                      </div>
                    </div>
                  </div>
                )}

                {searchStep === "pending_success" && (
                  <div className="space-y-4 flex flex-col items-center w-full max-w-sm">
                    <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-500 flex items-center justify-center text-3xl text-white shadow-lg">
                      ⏳
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-extrabold text-lg text-amber-400">Dimasukkan ke Antrean Admin</h4>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        Pengemudi online di sekitar sedang penuh. Pemesanan Anda akan dimasukkan ke antrean utama untuk diselesaikan secara manual oleh Operator.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <FileText className="w-5 h-5 text-gray-500" /> Formulir Pemesanan Customer
              </h2>
              <span className="text-xs text-gray-400 font-medium">Buku Order Baru</span>
            </div>

            <form onSubmit={handleOrderSubmission} className="space-y-4">
              
              {/* SERVICE SELECTOR */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">Pilih Jenis Layanan <span className="text-red-500">*</span></label>
                {services.length === 0 ? (
                  <div className="p-3 text-center text-xs text-gray-400 bg-white dark:bg-gray-850 rounded-xl border border-gray-200">
                    Tidak ada layanan aktif.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {services.map((service) => (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => setSelectedServiceId(service.id)}
                        className={`p-3 rounded-xl border text-left transition relative flex flex-col items-start gap-2 shadow-sm ${
                          selectedServiceId === service.id
                            ? `border-brand-500 dark:border-brand-500 bg-brand-500/10 text-brand-700 dark:text-white font-bold`
                            : "border-gray-250 dark:border-gray-800 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {renderServiceIcon(service.code)}
                        <div className="min-w-0">
                          <span className="block text-xs truncate leading-tight">{service.name.split("(")[0]}</span>
                          <span className="block text-[10px] text-gray-400 font-normal mt-0.5">
                            {service.per_km_fare === 0 
                              ? `Rp ${service.base_fare.toLocaleString()} (Flat)` 
                              : `Rp ${service.base_fare.toLocaleString()} + Rp ${service.per_km_fare.toLocaleString()}/Km`}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* PICKUP LINK INPUT */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                  Link Share Google Maps Jemput <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  placeholder="Tempelkan link share Google Maps lokasi jemput (misal: https://maps.app.goo.gl/...)"
                  value={pickupLink}
                  onChange={(e) => handlePickupLinkChange(e.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-brand-500 transition shadow-sm placeholder:text-gray-400 dark:text-white"
                />
                
                {pickupLink && parsedPickup && (
                  <div className={`p-3 rounded-xl border text-xs leading-relaxed transition mt-1.5 ${
                    parsedPickup.success 
                      ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-400"
                      : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900 text-red-800 dark:text-red-400"
                  }`}>
                    {parsedPickup.success ? (
                      <>
                        <span className="font-bold">✓ Terurai ({parsedPickup.method === "preset_short" ? "Preset Demo" : "Link maps"}):</span>
                        <span className="block mt-0.5 italic">"{pickupAddress}"</span>
                        <span className="block text-[10px] text-gray-400 mt-1">Lat: {pickupLat?.toFixed(6)} | Lng: {pickupLng?.toFixed(6)}</span>
                      </>
                    ) : (
                      <span>✗ Format link Google Maps tidak valid / gagal diurai.</span>
                    )}
                  </div>
                )}
              </div>

              {/* DESTINATION LINK INPUT */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                  Link Share Google Maps Tujuan <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  placeholder="Tempelkan link share Google Maps lokasi tujuan pengantaran..."
                  value={destinationLink}
                  onChange={(e) => handleDestinationLinkChange(e.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-brand-500 transition shadow-sm placeholder:text-gray-400 dark:text-white"
                />
                
                {destinationLink && parsedDestination && (
                  <div className={`p-3 rounded-xl border text-xs leading-relaxed transition mt-1.5 ${
                    parsedDestination.success 
                      ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-400"
                      : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900 text-red-800 dark:text-red-400"
                  }`}>
                    {parsedDestination.success ? (
                      <>
                        <span className="font-bold">✓ Terurai ({parsedDestination.method === "preset_short" ? "Preset Demo" : "Link maps"}):</span>
                        <span className="block mt-0.5 italic">"{destinationAddress}"</span>
                        <span className="block text-[10px] text-gray-400 mt-1">Lat: {destinationLat?.toFixed(6)} | Lng: {destinationLng?.toFixed(6)}</span>
                      </>
                    ) : (
                      <span>✗ Format link Google Maps tidak valid / gagal diurai.</span>
                    )}
                  </div>
                )}
              </div>

              {/* Courier Delivery: Item Description */}
              {selectedService?.code === "delivery" && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                    Deskripsi Barang Bawaan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    placeholder="Tulis jenis barang (e.g. Dokumen Kantor, Makanan Basah, Pakaian)..."
                    value={itemDescription}
                    onChange={(e) => setItemDescription(e.target.value)}
                    required
                    className="w-full min-h-[60px] rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-brand-500 transition shadow-sm placeholder:text-gray-400 dark:text-white"
                  />
                </div>
              )}

              {/* Shopping Jastip: Shopping notes and estimated goods price */}
              {selectedService?.code === "shopping" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                      Daftar Belanja / Catatan Belanja <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      placeholder="Tulis barang belanjaan (e.g. 2 Bungkus Nasi Puyung, Sabun mandi)..."
                      value={shoppingNotes}
                      onChange={(e) => setShoppingNotes(e.target.value)}
                      required
                      className="w-full min-h-[60px] rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-brand-500 transition shadow-sm placeholder:text-gray-400 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <PriceInput
                      label="Perkiraan Uang Talangan (Rupiah) *"
                      placeholder="50.000"
                      value={estimatedGoodsPrice || 0}
                      onChange={(val) => setEstimatedGoodsPrice(val || null)}
                      hint="Uang belanja yang ditalangi driver."
                    />
                  </div>
                </div>
              )}

              {/* NOTES & PAYMENT */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                    Catatan Tambahan (Notes)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Jemput dekat patung kuda..."
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    className="h-11 w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-brand-500 transition shadow-sm placeholder:text-gray-400 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                    Metode Pembayaran <span className="text-red-500">*</span>
                  </label>
                  {paymentMethods.length === 0 ? (
                    <div className="p-3 text-center text-xs text-gray-400 bg-white dark:bg-gray-800 rounded-xl border border-gray-250">
                      Tidak ada opsi pembayaran aktif.
                    </div>
                  ) : (
                    <CustomDropdown
                      options={paymentMethods}
                      value={selectedPaymentMethodId}
                      onChange={setSelectedPaymentMethodId}
                      placeholder="Pilih Metode Pembayaran"
                      appThemeColor={appThemeColor}
                    />
                  )}
                </div>
              </div>

              {/* DYNAMIC FARE & PRICE PANEL */}
              {selectedService && (
                <div className={`p-4 rounded-2xl border text-xs space-y-2 animate-slide-down ${getThemeBorderClass()}`}>
                  <div className="flex justify-between items-center font-bold">
                    <span>Detail Estimasi Tarif</span>
                    <span className={getThemeTextClass()}>
                      {selectedService.per_km_fare === 0 ? "🏷️ Tarif Flat" : "📈 Tarif Dinamis"}
                    </span>
                  </div>
                  
                  <div className="h-px bg-gray-200/50 dark:bg-gray-850/50 my-1"></div>
                  
                  {selectedService.per_km_fare === 0 ? (
                    <div className="space-y-1 font-light text-gray-500 dark:text-gray-400 text-xs">
                      <div className="flex justify-between">
                        <span>Skema Perhitungan:</span>
                        <strong className="text-emerald-500 font-bold uppercase text-[10px]">Bebas Jarak (Flat Rate)</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Tarif Tetap (Flat):</span>
                        <span className="text-gray-800 dark:text-white font-medium">Rp {selectedService.base_fare.toLocaleString()}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1 font-light text-gray-500 dark:text-gray-400 text-xs">
                      <div className="flex justify-between">
                        <span>Jarak Estimasi:</span>
                        {distance > 0 ? (
                          <strong className="text-gray-800 dark:text-white font-bold">{distance.toFixed(2)} Km</strong>
                        ) : (
                          <span className="text-gray-450 dark:text-gray-550 italic">Urai Link Maps dahulu</span>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <span>Tarif Dasar Awal:</span>
                        <span className="text-gray-800 dark:text-white font-medium">Rp {selectedService.base_fare.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tarif per Kilometer:</span>
                        <span className="text-gray-800 dark:text-white font-medium">Rp {selectedService.per_km_fare.toLocaleString()} / Km</span>
                      </div>
                    </div>
                  )}

                  <div className="h-px bg-gray-200/50 dark:bg-gray-850/50 my-1"></div>
                  
                  <div className="flex justify-between items-center text-sm font-bold text-gray-800 dark:text-white pt-1">
                    <span>Estimasi Total Bayar:</span>
                    <span className={`text-base font-black ${getThemeTextClass()}`}>
                      Rp {fare.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={!selectedServiceId || !selectedPaymentMethodId || isSearchingDriver}
                className={`w-full py-3.5 text-white text-sm font-extrabold rounded-xl shadow-md transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer ${
                  (!selectedServiceId || !selectedPaymentMethodId || isSearchingDriver)
                    ? "bg-gray-300 dark:bg-gray-800 cursor-not-allowed text-gray-400 shadow-none scale-100"
                    : getThemeBgClass()
                }`}
              >
                <Bike className="w-5 h-5" />
                <span>Buat Pemesanan Customer</span>
              </button>

            </form>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): MANUAL TESTS PRESETS */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-3xl p-6 shadow-theme-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-gray-800 dark:text-white/95 flex items-center gap-1.5">
                <Compass className="w-5 h-5 text-brand-500" /> Pengurai Link Google Maps (Demo Presets)
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mt-1">
                Gunakan preset lokasi Google Maps di Pulau Lombok di bawah ini untuk mengisi alamat koordinat penjemputan atau tujuan secara instan tanpa perlu menyalin manual.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {demoLinks.map((link, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-gray-50 dark:bg-gray-800/40 border border-gray-250 dark:border-gray-800 rounded-xl flex flex-col justify-between hover:border-brand-500/20 transition relative"
                >
                  <div className="pr-10 min-w-0">
                    <strong className="text-xs font-bold text-gray-850 dark:text-gray-300 block truncate">{link.locationName}</strong>
                    <span className="text-[10px] text-gray-400 block mt-0.5 truncate">{link.url}</span>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => copyToClipboard(link.url, idx)}
                    className="absolute right-2 top-2.5 p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                    title="Salin Link Google Maps"
                  >
                    {copiedIndex === idx ? (
                      <span className="text-[10px] text-emerald-500 font-bold block px-0.5">Tersalin</span>
                    ) : (
                      <svg className="w-3.5 h-3.5 text-gray-450" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                      </svg>
                    )}
                  </button>

                  <div className="flex gap-2 mt-2 pt-2 border-t border-gray-200/50 dark:border-gray-800/50">
                    <button
                      type="button"
                      onClick={() => handlePickupLinkChange(link.url)}
                      className="text-[10px] font-bold text-brand-500 hover:underline flex items-center gap-0.5 bg-brand-500/10 dark:bg-brand-500/20 px-2.5 py-1 rounded-lg"
                    >
                      Jadikan Jemput
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDestinationLinkChange(link.url)}
                      className="text-[10px] font-bold text-blue-500 hover:underline flex items-center gap-0.5 bg-blue-500/10 dark:bg-blue-500/20 px-2.5 py-1 rounded-lg"
                    >
                      Jadikan Tujuan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Row 3: Admin order list rekap board */}
      <div className="grid grid-cols-1">
        
        {/* ADMIN BOARD: ORDER MANAGEMENT TABLE */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-theme-xs">
          
          <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <ListOrdered className="w-5 h-5 text-brand-500" /> Admin Board: Rekap Antrean Pemesanan
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Semua transaksi pesanan terurai masuk di daftar penugasan admin ini secara real-time.
              </p>
            </div>
            <button
              type="button"
              onClick={loadDatabaseAssets}
              className="px-4 py-2 rounded-xl border border-gray-250 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 transition"
            >
              🔄 Refresh Antrean
            </button>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-gray-400 text-xs">
              Sedang memuat data transaksi order...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <span className="text-3xl block mb-2">🚗</span>
              <span className="text-xs font-medium">Belum ada pemesanan masuk. Buat pesanan baru lewat formulir customer diatas!</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800/40 text-gray-400 font-extrabold border-b border-gray-200 dark:border-gray-800 uppercase tracking-wider text-[10px]">
                    <th className="px-4 py-3.5">Order ID</th>
                    <th className="px-4 py-3.5">Layanan</th>
                    <th className="px-4 py-3.5">Rute (Jemput & Antar)</th>
                    <th className="px-4 py-3.5">Metrik Jarak</th>
                    <th className="px-4 py-3.5">Total Tarif</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                  {orders.map((order) => {
                    const orderServ = services.find((s) => s.id === order.service_id);
                    const payment = paymentMethods.find((p) => p.id === order.payment_method_id);
                    
                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 text-gray-700 dark:text-white/80 transition"
                      >
                        {/* ID & Date */}
                        <td className="px-4 py-3.5">
                          <span className="font-bold text-gray-900 dark:text-white">#{order.id.split("-").pop()}</span>
                          <span className="block text-[9px] text-gray-400 mt-1">
                            {order.created_at ? new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-"}
                          </span>
                        </td>

                        {/* Service ID */}
                        <td className="px-4 py-3.5">
                          <span className="font-bold block">
                            {orderServ ? orderServ.name.split(" ")[0] : "Layanan"}
                          </span>
                          
                          {/* Conditional badge labels */}
                          {order.item_description && (
                            <span className="block text-[10px] text-brand-500 font-semibold truncate max-w-[120px] mt-0.5">
                              📦 {order.item_description}
                            </span>
                          )}
                          
                          {order.shopping_notes && (
                            <span className="block text-[10px] text-orange-500 font-semibold truncate max-w-[120px] mt-0.5">
                              🛒 {order.shopping_notes}
                            </span>
                          )}
                          
                          {order.estimated_goods_price && (
                            <span className="block text-[9px] text-gray-400 mt-0.5">
                              Talangan: Rp {order.estimated_goods_price.toLocaleString()}
                            </span>
                          )}
                        </td>

                        {/* Routes */}
                        <td className="px-4 py-3.5 max-w-[180px]">
                          <div className="space-y-0.5">
                            <span className="block truncate text-gray-800 dark:text-white font-medium" title={order.pickup_address}>
                              🟢 {order.pickup_address}
                            </span>
                            <span className="block truncate text-gray-500 dark:text-gray-400" title={order.destination_address}>
                              🎯 {order.destination_address}
                            </span>
                          </div>
                        </td>

                        {/* Distance */}
                        <td className="px-4 py-3.5">
                          <span className="font-bold block">{(order.distance_km ?? 0).toFixed(2)} Km</span>
                          <span className="text-[9px] text-gray-400 block mt-0.5">Haversine</span>
                        </td>

                        {/* Price & Payment */}
                        <td className="px-4 py-3.5">
                          <span className="font-bold text-gray-800 dark:text-white block font-black">
                            Rp {order.fare?.toLocaleString() || "0"}
                          </span>
                          <span className="block text-[9px] text-gray-450 mt-0.5">
                            💳 {payment ? payment.name : "Tunai"} ({order.payment_status === "paid" ? "Lunas" : "Unpaid"})
                          </span>
                        </td>

                        {/* Order Status */}
                        <td className="px-4 py-3.5">
                          {renderStatusBadge(order.status)}
                        </td>

                        {/* Administrative Actions */}
                        <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                          {order.status !== "cancelled" && order.status !== "completed" && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(order.id)}
                              className="px-2 py-1.5 rounded-lg text-[10px] font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition cursor-pointer"
                            >
                              Batalkan
                            </button>
                          )}
                          
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            className="px-2 py-1.5 rounded-lg text-[10px] font-bold text-gray-500 bg-gray-500/10 hover:bg-gray-500/20 dark:bg-gray-850 dark:hover:bg-gray-800 transition cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
