"use client";

import React, { useEffect, useState } from "react";
import { dataService, Driver } from "@/utils/dataService";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import PriceInput from "@/components/form/input/PriceInput";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import Switch from "@/components/form/switch/Switch";

export default function DriversManagement() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [vehicleFilter, setVehicleFilter] = useState("all");

  // Wizard Registrasi Driver State
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardErrors, setWizardErrors] = useState<Record<string, string>>({});
  
  const initialFormState: Omit<Driver, "id" | "balance" | "created_at" | "updated_at"> = {
    name: "",
    phone_number: "",
    nik: "",
    birth_date: "",
    address: "",
    sim_number: "",
    sim_type: "C",
    sim_expiry_date: "",
    license_plate: "",
    vehicle_type: "motorcycle",
    vehicle_brand: "",
    vehicle_model: "",
    vehicle_year: new Date().getFullYear(),
    vehicle_color: "",
    vehicle_engine_number: "",
    vehicle_chassis_number: "",
    vehicle_registration_number: "",
    status: "active",
    is_available: true,
  };
  const [formData, setFormData] = useState(initialFormState);

  // Selected Driver Details
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  // Balance Adjustment State
  const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);
  const [balanceDriver, setBalanceDriver] = useState<Driver | null>(null);
  const [balanceAmount, setBalanceAmount] = useState<number>(0);
  const [balanceAction, setBalanceAction] = useState<"topup" | "deduct">("topup");
  const [balanceReason, setBalanceReason] = useState("");

  // Load Drivers
  const fetchDrivers = async () => {
    setIsLoading(true);
    try {
      const data = await dataService.getDrivers();
      setDrivers(data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Gagal memuat data pengemudi.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const triggerToast = (msg: string, type: "success" | "error" = "success") => {
    if (type === "success") {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(""), 4000);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  // Quick Action Toggles
  const handleToggleAvailable = async (driver: Driver) => {
    try {
      const updated = await dataService.updateDriverStatus(driver.id, driver.status, !driver.is_available);
      if (updated) {
        setDrivers(prev => prev.map(d => d.id === driver.id ? updated : d));
        triggerToast(`Status ketersediaan ${driver.name} berhasil diperbarui!`);
      }
    } catch (e) {
      triggerToast("Gagal memperbarui status ketersediaan.", "error");
    }
  };

  const handleChangeStatus = async (id: string, newStatus: "active" | "inactive" | "suspended", isAvailable: boolean) => {
    try {
      const updated = await dataService.updateDriverStatus(id, newStatus, isAvailable);
      if (updated) {
        setDrivers(prev => prev.map(d => d.id === id ? updated : d));
        triggerToast(`Status akun driver berhasil diubah menjadi ${newStatus.toUpperCase()}`);
      }
    } catch (e) {
      triggerToast("Gagal merubah status akun.", "error");
    }
  };

  const handleDeleteDriver = async (driver: Driver) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data pengemudi ${driver.name}?`)) {
      try {
        await dataService.deleteDriver(driver.id);
        setDrivers(prev => prev.filter(d => d.id !== driver.id));
        triggerToast(`Data pengemudi ${driver.name} berhasil dihapus.`);
        if (selectedDriver?.id === driver.id) setSelectedDriver(null);
      } catch (e) {
        triggerToast("Gagal menghapus driver.", "error");
      }
    }
  };

  // Balance Adjustment
  const handleBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceDriver || balanceAmount <= 0) {
      alert("Masukkan nominal saldo yang valid.");
      return;
    }

    const amount = balanceAmount;
    const finalAmount = balanceAction === "topup" ? amount : -amount;

    try {
      const updated = await dataService.adjustDriverBalance(balanceDriver.id, finalAmount, balanceReason);
      if (updated) {
        setDrivers(prev => prev.map(d => d.id === balanceDriver.id ? updated : d));
        triggerToast(
          `Berhasil ${balanceAction === "topup" ? "menambahkan" : "mengurangi"} saldo ${balanceDriver.name} sebesar Rp ${amount.toLocaleString("id-ID")}`
        );
        setIsBalanceModalOpen(false);
        setBalanceDriver(null);
        setBalanceAmount(0);
        setBalanceReason("");
      }
    } catch (e) {
      triggerToast("Gagal menyesuaikan saldo.", "error");
    }
  };

  // Wizard Validation & Steps
  const validateStep = (step: number) => {
    const errors: Record<string, string> = {};
    if (step === 1) {
      if (!formData.name.trim()) errors.name = "Nama wajib diisi";
      if (!formData.phone_number.trim()) {
        errors.phone_number = "Nomor HP wajib diisi";
      } else if (!/^(08|62)\d{8,12}$/.test(formData.phone_number)) {
        errors.phone_number = "Nomor HP harus berformat valid (08xx/62xx) minimal 10 digit";
      }
      if (!formData.nik.trim()) {
        errors.nik = "NIK wajib diisi";
      } else if (formData.nik.length !== 16) {
        errors.nik = "NIK wajib 16 digit angka";
      }
      if (!formData.birth_date) errors.birth_date = "Tanggal Lahir wajib diisi";
      if (!formData.address.trim()) errors.address = "Alamat domisili wajib diisi";
    } else if (step === 2) {
      if (!formData.sim_number.trim()) errors.sim_number = "Nomor SIM wajib diisi";
      if (!formData.sim_expiry_date) errors.sim_expiry_date = "Masa berlaku SIM wajib diisi";
    } else if (step === 3) {
      if (!formData.license_plate.trim()) {
        errors.license_plate = "Plat Nomor wajib diisi";
      } else if (!/^[A-Z]{1,2}\s\d{1,4}\s[A-Z]{1,3}$/i.test(formData.license_plate.trim())) {
        errors.license_plate = "Plat Nomor tidak valid. Contoh format: DR 1234 AA";
      }
      if (!formData.vehicle_brand.trim()) errors.vehicle_brand = "Merk kendaraan wajib diisi";
      if (!formData.vehicle_model.trim()) errors.vehicle_model = "Model kendaraan wajib diisi";
      if (!formData.vehicle_color.trim()) errors.vehicle_color = "Warna kendaraan wajib diisi";
      const year = Number(formData.vehicle_year);
      if (!formData.vehicle_year || isNaN(year) || year < 1990 || year > new Date().getFullYear() + 1) {
        errors.vehicle_year = "Tahun kendaraan tidak valid (1990 - " + (new Date().getFullYear() + 1) + ")";
      }
    } else if (step === 4) {
      if (!formData.vehicle_registration_number.trim()) errors.vehicle_registration_number = "Nomor STNK wajib diisi";
      if (!formData.vehicle_chassis_number.trim()) errors.vehicle_chassis_number = "Nomor Rangka wajib diisi";
      if (!formData.vehicle_engine_number.trim()) errors.vehicle_engine_number = "Nomor Mesin wajib diisi";
    }

    setWizardErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(wizardStep)) {
      setWizardStep(prev => prev + 1);
    }
  };

  const handlePrevStep = () => {
    setWizardStep(prev => Math.max(1, prev - 1));
  };

  const handleWizardSubmit = async () => {
    if (!validateStep(4)) return;

    try {
      const newDriver: Driver = {
        ...formData,
        id: "", // dataService auto-generates
        balance: 0, // start with empty balance
      };
      const saved = await dataService.saveDriver(newDriver);
      setDrivers(prev => [saved, ...prev]);
      triggerToast(`Mitra Driver ${saved.name} berhasil terdaftar secara KYC!`);
      setIsWizardOpen(false);
      setFormData(initialFormState);
      setWizardStep(1);
    } catch (e) {
      triggerToast("Gagal mendaftarkan driver baru.", "error");
    }
  };

  // Filtered drivers list
  const filteredDrivers = drivers.filter(d => {
    const matchesSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.phone_number.includes(searchQuery) ||
      d.nik.includes(searchQuery) ||
      d.license_plate.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    const matchesVehicle = vehicleFilter === "all" || d.vehicle_type === vehicleFilter;

    return matchesSearch && matchesStatus && matchesVehicle;
  });

  // Summary Metrics calculation
  const totalCount = drivers.length;
  const activeCount = drivers.filter(d => d.status === "active").length;
  const suspendedCount = drivers.filter(d => d.status === "suspended").length;
  const availableCount = drivers.filter(d => d.is_available && d.status === "active").length;

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-white/90 sm:text-2xl flex items-center gap-2">
            🚗 Manajemen Driver (Accountless KYC)
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Registrasi kemitraan ojek, verifikasi dokumen KYC lengkap, dan kontrol operasional pengemudi.
          </p>
        </div>
        <Button
          onClick={() => {
            setFormData(initialFormState);
            setWizardStep(1);
            setWizardErrors({});
            setIsWizardOpen(true);
          }}
          className="flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg self-start bg-brand-500 text-white hover:bg-brand-600 shadow-lg"
          variant="primary"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Registrasi Driver Baru
        </Button>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 text-sm text-error-800 bg-error-50 dark:bg-error-950/20 dark:text-error-400 rounded-lg border border-error-200 dark:border-error-800 animate-pulse">
          <span className="font-bold">Gagal:</span> {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-4 text-sm text-success-800 bg-success-50 dark:bg-success-950/20 dark:text-success-400 rounded-lg border border-success-200 dark:border-success-800">
          <span className="font-bold">Sukses:</span> {successMsg}
        </div>
      )}

      {/* METRIC COUNTER CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Drivers */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Mitra</span>
            <div className="text-2xl font-bold text-gray-800 dark:text-white">{totalCount}</div>
          </div>
          <div className="p-3.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        </div>

        {/* Active Drivers */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Mitra Aktif</span>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{activeCount}</div>
          </div>
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>

        {/* Available Drivers */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Siaga (On-Duty)</span>
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{availableCount}</div>
          </div>
          <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>

        {/* Suspended Drivers */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Ditangguhkan</span>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{suspendedCount}</div>
          </div>
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        </div>

      </div>

      {/* FILTER & SEARCH PANEL */}
      <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Search bar */}
          <div className="md:col-span-2 relative">
            <input
              type="text"
              placeholder="Cari driver berdasarkan Nama, HP, NIK, atau Plat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 hover:bg-white focus:bg-white dark:bg-gray-900 dark:text-white text-sm focus:ring-3 focus:ring-brand-500/10 focus:border-brand-500 outline-none transition"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3.5 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Vehicle Filter */}
          <div>
            <select
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 text-sm dark:bg-gray-900 dark:text-white outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-500 transition"
            >
              <option value="all">Semua Tipe Kendaraan</option>
              <option value="motorcycle">🏍️ Ojek Motor</option>
              <option value="car">🚗 Taksi Mobil</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 text-sm dark:bg-gray-900 dark:text-white outline-none focus:ring-3 focus:ring-brand-500/10 focus:border-brand-500 transition"
            >
              <option value="all">Semua Status Akun</option>
              <option value="active">🟢 Aktif</option>
              <option value="inactive">🟡 Non-aktif</option>
              <option value="suspended">🔴 Ditangguhkan</option>
            </select>
          </div>

        </div>
      </div>

      {/* DRIVERS TABLE LIST */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-12 space-y-3">
            <svg className="animate-spin h-10 w-10 text-brand-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-gray-400 text-sm">Menghubungkan data driver...</span>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400 flex flex-col items-center justify-center space-y-3">
            <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>Tidak ada mitra driver yang cocok dengan pencarian Anda.</div>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-400 uppercase">
                  <th className="px-6 py-4">Nama & HP</th>
                  <th className="px-6 py-4">Plat Nomor (Lombok)</th>
                  <th className="px-6 py-4">Kendaraan</th>
                  <th className="px-6 py-4">Saldo Pendapatan</th>
                  <th className="px-6 py-4 text-center">Tersedia</th>
                  <th className="px-6 py-4">Status Akun</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                {filteredDrivers.map((driver) => {
                  const initials = driver.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
                  const isSuspended = driver.status === "suspended";
                  
                  return (
                    <tr key={driver.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                      {/* Name & Phone */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shadow-inner ${
                            driver.vehicle_type === "car" 
                              ? "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400" 
                              : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                          }`}>
                            {initials}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-800 dark:text-white">{driver.name}</div>
                            <div className="text-xs text-gray-400 mt-0.5">{driver.phone_number}</div>
                          </div>
                        </div>
                      </td>

                      {/* INDONESIAN LICENSE PLATE DISPLAY (Aesthetic WOW Factor) */}
                      <td className="px-6 py-4">
                        <div className="inline-flex flex-col items-center bg-gray-950 border border-gray-800 rounded px-3 py-1 font-mono text-white shadow-md text-xs relative select-none">
                          <div className="flex items-center gap-1.5 border-b border-white/20 pb-0.5 tracking-widest font-bold">
                            {driver.license_plate}
                          </div>
                          <span className="text-[7px] text-white/50 tracking-widest font-sans mt-0.5">LOMBOK NKRI</span>
                        </div>
                      </td>

                      {/* Vehicle Brand & Model */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span>{driver.vehicle_type === "car" ? "🚗" : "🏍️"}</span>
                          <div>
                            <span className="font-medium text-gray-700 dark:text-gray-300">{driver.vehicle_brand}</span>
                            <span className="text-xs text-gray-400 ml-1">({driver.vehicle_model})</span>
                          </div>
                        </div>
                      </td>

                      {/* Balance */}
                      <td className="px-6 py-4 font-semibold text-gray-800 dark:text-white">
                        Rp {driver.balance.toLocaleString("id-ID")}
                      </td>

                      {/* Available Toggle */}
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex justify-center w-full">
                          <input
                            type="checkbox"
                            checked={driver.is_available}
                            disabled={isSuspended}
                            onChange={() => handleToggleAvailable(driver)}
                            className={`h-4.5 w-4.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer ${
                              isSuspended ? "cursor-not-allowed opacity-40" : ""
                            }`}
                          />
                        </div>
                      </td>

                      {/* Account Status Selection */}
                      <td className="px-6 py-4">
                        <select
                          value={driver.status}
                          onChange={(e) => handleChangeStatus(driver.id, e.target.value as any, driver.is_available)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border-none bg-opacity-10 cursor-pointer outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-500 transition ${
                            driver.status === "active"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400"
                              : driver.status === "inactive"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/20 dark:text-rose-400"
                          }`}
                        >
                          <option value="active" className="bg-white dark:bg-gray-900 text-emerald-600">🟢 Aktif</option>
                          <option value="inactive" className="bg-white dark:bg-gray-900 text-amber-600">🟡 Non-Aktif</option>
                          <option value="suspended" className="bg-white dark:bg-gray-900 text-rose-600">🔴 Suspend</option>
                        </select>
                      </td>

                      {/* Action buttons */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View details */}
                          <button
                            onClick={() => setSelectedDriver(driver)}
                            title="Lihat Detail Profil & Dokumen"
                            className="p-2 text-gray-500 hover:text-brand-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>

                          {/* Adjust Balance */}
                          <button
                            onClick={() => {
                              setBalanceDriver(driver);
                              setBalanceAction("topup");
                              setBalanceAmount(0);
                              setBalanceReason("");
                              setIsBalanceModalOpen(true);
                            }}
                            title="Kelola Keuangan / Dompet Driver"
                            className="p-2 text-gray-500 hover:text-indigo-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                            </svg>
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteDriver(driver)}
                            title="Hapus Kemitraan"
                            className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          WIZARD MULTI-STEP MODAL FORM (KYC REGISTRATION)
          ======================================================== */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-8 animate-zoom-in max-h-[90vh] flex flex-col">
            
            {/* Wizard Header & Glow Progress Bar */}
            <div className="relative p-6 bg-gray-50 dark:bg-gray-800/30 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white">Registrasi & KYC Driver Baru</h3>
                  <p className="text-xs text-gray-400">Silakan ikuti instruksi 4 langkah untuk penginputan legalitas</p>
                </div>
                <button
                  onClick={() => setIsWizardOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Progress Steps Indicators with glowing gradient lines */}
              <div className="relative flex items-center justify-between w-full mt-6 px-4">
                {/* Background Line */}
                <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gray-200 dark:bg-gray-800 -translate-y-1/2 z-0"></div>
                {/* Active Glowing Progress Line */}
                <div 
                  className="absolute top-1/2 left-4 h-0.5 bg-brand-500 dark:bg-brand-400 -translate-y-1/2 z-0 shadow-lg shadow-brand-500/50 transition-all duration-300"
                  style={{ width: `${((wizardStep - 1) / 3) * 92}%` }}
                ></div>

                {/* Steps Nodes */}
                {[1, 2, 3, 4].map((step) => {
                  const isActive = wizardStep === step;
                  const isDone = wizardStep > step;
                  return (
                    <div key={step} className="z-10 flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition duration-200 ${
                        isActive
                          ? "bg-brand-500 text-white shadow-lg ring-4 ring-brand-500/20"
                          : isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600"
                      }`}>
                        {isDone ? "✓" : step}
                      </div>
                      <span className={`text-[10px] mt-1.5 font-medium transition ${
                        isActive ? "text-brand-500 font-bold" : isDone ? "text-emerald-500" : "text-gray-400"
                      }`}>
                        {step === 1 ? "Pribadi" : step === 2 ? "SIM" : step === 3 ? "Kendaraan" : "Legalitas"}
                      </span>
                    </div>
                  );
                })}
              </div>

            </div>

            {/* Wizard Body Form */}
            <div className="p-6 overflow-y-auto flex-1 no-scrollbar">
              
              {/* STEP 1: INFORMASI PRIBADI */}
              {wizardStep === 1 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 border-l-3 border-brand-500 pl-2 mb-3">Langkah 1: Profil & Kontak Pribadi</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Nama Lengkap Driver <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: Lalu Muhammad"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        error={!!wizardErrors.name}
                        hint={wizardErrors.name}
                      />
                    </div>
                    <div>
                      <Label>Nomor HP (WhatsApp) <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: 0812345678"
                        value={formData.phone_number}
                        onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                        error={!!wizardErrors.phone_number}
                        hint={wizardErrors.phone_number || "Format 08 / 62"}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Nomor Induk Kependudukan (NIK) <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="16 Digit NIK KTP"
                        maxLength={16}
                        value={formData.nik}
                        onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, "") })}
                        error={!!wizardErrors.nik}
                        hint={wizardErrors.nik}
                      />
                    </div>
                    <div>
                      <Label>Tanggal Lahir <span className="text-error-500">*</span></Label>
                      <Input
                        type="date"
                        value={formData.birth_date}
                        onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                        error={!!wizardErrors.birth_date}
                        hint={wizardErrors.birth_date}
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Alamat Lengkap KTP <span className="text-error-500">*</span></Label>
                    <textarea
                      placeholder="Masukkan alamat lengkap sesuai KTP"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className={`w-full min-h-[70px] rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 ${
                        wizardErrors.address
                          ? "text-error-800 border-error-500 focus:ring-error-500/10 dark:text-error-400"
                          : "bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700"
                      }`}
                    />
                    {wizardErrors.address && <p className="mt-1.5 text-xs text-error-500">{wizardErrors.address}</p>}
                  </div>
                </div>
              )}

              {/* STEP 2: LISENSI MENGEMUDI (SIM) */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 border-l-3 border-brand-500 pl-2 mb-3">Langkah 2: Surat Izin Mengemudi (SIM)</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Nomor Registrasi SIM <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: 9208xxxxxxxx"
                        value={formData.sim_number}
                        onChange={(e) => setFormData({ ...formData, sim_number: e.target.value })}
                        error={!!wizardErrors.sim_number}
                        hint={wizardErrors.sim_number}
                      />
                    </div>
                    <div>
                      <Label>Tipe SIM <span className="text-error-500">*</span></Label>
                      <select
                        value={formData.sim_type}
                        onChange={(e) => setFormData({ ...formData, sim_type: e.target.value })}
                        className="h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-theme-xs focus:border-brand-500 outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option value="C">SIM C (Motorcycle)</option>
                        <option value="A">SIM A (Car)</option>
                        <option value="B1">SIM B1</option>
                        <option value="B2">SIM B2</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <Label>Masa Berlaku SIM <span className="text-error-500">*</span></Label>
                    <Input
                      type="date"
                      value={formData.sim_expiry_date}
                      onChange={(e) => setFormData({ ...formData, sim_expiry_date: e.target.value })}
                      error={!!wizardErrors.sim_expiry_date}
                      hint={wizardErrors.sim_expiry_date}
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: INFORMASI KENDARAAN */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 border-l-3 border-brand-500 pl-2 mb-3">Langkah 3: Identitas & Tipe Kendaraan</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Kategori Kendaraan <span className="text-error-500">*</span></Label>
                      <select
                        value={formData.vehicle_type}
                        onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                        className="h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-theme-xs focus:border-brand-500 outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option value="motorcycle">🏍️ Ojek Sepeda Motor</option>
                        <option value="car">🚗 Taksi Mobil Penumpang</option>
                      </select>
                    </div>
                    <div>
                      <Label>Plat Nomor Kendaraan <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: DR 1234 AA (Gunakan Spasi)"
                        value={formData.license_plate}
                        onChange={(e) => setFormData({ ...formData, license_plate: e.target.value.toUpperCase() })}
                        error={!!wizardErrors.license_plate}
                        hint={wizardErrors.license_plate || "Contoh format: DR 1234 AA"}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Merk Kendaraan (Brand) <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: Honda / Toyota"
                        value={formData.vehicle_brand}
                        onChange={(e) => setFormData({ ...formData, vehicle_brand: e.target.value })}
                        error={!!wizardErrors.vehicle_brand}
                        hint={wizardErrors.vehicle_brand}
                      />
                    </div>
                    <div>
                      <Label>Model/Tipe Kendaraan <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: Vario 150 / Avanza Veloz"
                        value={formData.vehicle_model}
                        onChange={(e) => setFormData({ ...formData, vehicle_model: e.target.value })}
                        error={!!wizardErrors.vehicle_model}
                        hint={wizardErrors.vehicle_model}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Tahun Pembuatan Kendaraan <span className="text-error-500">*</span></Label>
                      <Input
                        type="number"
                        placeholder="Contoh: 2021"
                        value={formData.vehicle_year}
                        onChange={(e) => setFormData({ ...formData, vehicle_year: parseInt(e.target.value) || 0 })}
                        error={!!wizardErrors.vehicle_year}
                        hint={wizardErrors.vehicle_year}
                      />
                    </div>
                    <div>
                      <Label>Warna Kendaraan <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Contoh: Hitam Matte"
                        value={formData.vehicle_color}
                        onChange={(e) => setFormData({ ...formData, vehicle_color: e.target.value })}
                        error={!!wizardErrors.vehicle_color}
                        hint={wizardErrors.vehicle_color}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: LEGALITAS FISIK KENDARAAN (STNK, RANGKA, MESIN) */}
              {wizardStep === 4 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 border-l-3 border-brand-500 pl-2 mb-3">Langkah 4: Legalitas Fisik & Dokumen Kendaraan</h4>
                  
                  <div>
                    <Label>Nomor Registrasi STNK <span className="text-error-500">*</span></Label>
                    <Input
                      placeholder="Masukkan Nomor STNK Kendaraan"
                      value={formData.vehicle_registration_number}
                      onChange={(e) => setFormData({ ...formData, vehicle_registration_number: e.target.value })}
                      error={!!wizardErrors.vehicle_registration_number}
                      hint={wizardErrors.vehicle_registration_number}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Nomor Rangka Kendaraan <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Masukkan No Rangka Fisik"
                        value={formData.vehicle_chassis_number}
                        onChange={(e) => setFormData({ ...formData, vehicle_chassis_number: e.target.value.toUpperCase() })}
                        error={!!wizardErrors.vehicle_chassis_number}
                        hint={wizardErrors.vehicle_chassis_number}
                      />
                    </div>
                    <div>
                      <Label>Nomor Mesin Kendaraan <span className="text-error-500">*</span></Label>
                      <Input
                        placeholder="Masukkan No Mesin Fisik"
                        value={formData.vehicle_engine_number}
                        onChange={(e) => setFormData({ ...formData, vehicle_engine_number: e.target.value.toUpperCase() })}
                        error={!!wizardErrors.vehicle_engine_number}
                        hint={wizardErrors.vehicle_engine_number}
                      />
                    </div>
                  </div>

                  {/* Summary Notice before submitting */}
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900 rounded-xl mt-4">
                    <div className="flex gap-2">
                      <span className="text-lg">🛡️</span>
                      <div className="text-xs text-emerald-800 dark:text-emerald-400 space-y-1">
                        <span className="font-bold">Konfirmasi Validitas Data:</span>
                        <p>Dengan menekan tombol simpan, data kemitraan driver di atas dinyatakan telah memenuhi standar KYC Lombok Driver secara legal dan dinon-autentikasi (Accountless).</p>
                      </div>
                    </div>
                  </div>

                </div>
              )}

            </div>

            {/* Wizard Footer Controls */}
            <div className="p-6 bg-gray-50 dark:bg-gray-800/30 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <Button
                onClick={handlePrevStep}
                disabled={wizardStep === 1}
                className="px-4 py-2.5 text-xs font-semibold rounded-lg"
                variant="outline"
              >
                Kembali
              </Button>
              
              {wizardStep < 4 ? (
                <Button
                  onClick={handleNextStep}
                  className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-brand-500 text-white hover:bg-brand-600"
                  variant="primary"
                >
                  Selanjutnya
                </Button>
              ) : (
                <Button
                  onClick={handleWizardSubmit}
                  className="px-6 py-2.5 text-xs font-semibold rounded-lg bg-emerald-500 text-white hover:bg-emerald-600"
                  variant="primary"
                >
                  Simpan & Daftarkan
                </Button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ========================================================
          DETAILED PROFILE CARD MODAL VIEW (DRIVER DETAILS)
          =========      {selectedDriver && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden my-8 animate-zoom-in max-h-[90vh] flex flex-col">
            
            {/* Card Header & Color theme banner */}
            <div className={`h-24 relative shrink-0 ${selectedDriver.vehicle_type === 'car' ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-gradient-to-r from-emerald-600 to-teal-600'}`}>
              <button
                onClick={() => setSelectedDriver(null)}
                className="absolute top-4 right-4 p-1.5 bg-black/20 text-white hover:bg-black/40 rounded-full transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Avatar & Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 pt-0 no-scrollbar relative">
              <div className="flex items-end justify-between -mt-10 mb-4 bg-transparent">
                <div className="w-20 h-20 rounded-full border-4 border-white dark:border-gray-900 bg-gray-100 flex items-center justify-center font-bold text-2xl shadow-md text-gray-700">
                  {selectedDriver.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                  selectedDriver.status === "active"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400"
                    : selectedDriver.status === "inactive"
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400"
                    : "bg-rose-100 text-rose-800 dark:bg-rose-950/20 dark:text-rose-450"
                }`}>
                  Status: {selectedDriver.status}
                </span>
              </div>

              {/* Core Info */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-white">{selectedDriver.name}</h3>
                  <p className="text-xs text-gray-400">NIK: {selectedDriver.nik} • Tgl Lahir: {selectedDriver.birth_date}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-800/40 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-gray-400 font-semibold uppercase">Nomor HP (WA)</span>
                    <p className="text-sm text-gray-700 dark:text-gray-200 font-medium">{selectedDriver.phone_number}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-gray-400 font-semibold uppercase">Saldo Akun</span>
                    <p className="text-sm text-brand-500 font-bold">Rp {selectedDriver.balance.toLocaleString("id-ID")}</p>
                  </div>
                </div>

                {/* Driver SIM card info */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Lisensi Mengemudi</h4>
                  <div className="grid grid-cols-3 gap-2 bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-xl text-xs">
                    <div>
                      <span className="text-[9px] text-gray-400 font-medium block">Tipe SIM</span>
                      <strong className="text-gray-700 dark:text-gray-300 font-bold">SIM {selectedDriver.sim_type}</strong>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[9px] text-gray-400 font-medium block">Nomor & Kadaluarsa</span>
                      <span className="text-gray-700 dark:text-gray-300 font-semibold">{selectedDriver.sim_number}</span>
                      <span className="text-[10px] text-gray-400 block mt-0.5">Berlaku s/d {selectedDriver.sim_expiry_date}</span>
                    </div>
                  </div>
                </div>

                {/* Vehicle specifications */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Spesifikasi Kendaraan</h4>
                  <div className="grid grid-cols-2 gap-3 bg-gray-50 dark:bg-gray-800/40 p-4 rounded-2xl text-xs">
                    <div className="space-y-1">
                      <div>
                        <span className="text-[9px] text-gray-400 font-medium block">Kendaraan</span>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">{selectedDriver.vehicle_brand} {selectedDriver.vehicle_model}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 font-medium block">Tahun & Warna</span>
                        <span className="text-gray-700 dark:text-gray-300">{selectedDriver.vehicle_year} • {selectedDriver.vehicle_color}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div>
                        <span className="text-[9px] text-gray-400 font-medium block">Plat Nomor</span>
                        <span className="inline-block bg-gray-950 font-mono text-white text-[10px] rounded px-1.5 py-0.5 mt-0.5 border border-gray-800">{selectedDriver.license_plate}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 font-medium block">No STNK</span>
                        <span className="text-gray-700 dark:text-gray-300 font-semibold">{selectedDriver.vehicle_registration_number}</span>
                      </div>
                    </div>
                  </div>

                  {/* Engine and Chassis */}
                  <div className="grid grid-cols-2 gap-3 bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-xl text-[11px]">
                    <div>
                      <span className="text-[9px] text-gray-400 font-medium block">Nomor Rangka</span>
                      <span className="font-mono text-gray-700 dark:text-gray-300 font-semibold">{selectedDriver.vehicle_chassis_number}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 font-medium block">Nomor Mesin</span>
                      <span className="font-mono text-gray-700 dark:text-gray-300 font-semibold">{selectedDriver.vehicle_engine_number}</span>
                    </div>
                  </div>
                </div>

                {/* Driver address */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Alamat Domisili</h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/40 p-3 rounded-xl border border-gray-100 dark:border-gray-800">{selectedDriver.address}</p>
                </div>
              </div>
            </div>

            {/* Pinned Footer */}
            <div className="p-6 border-t border-gray-100 dark:border-gray-800 flex justify-end bg-gray-50 dark:bg-gray-800/20 shrink-0">
              <Button
                onClick={() => setSelectedDriver(null)}
                className="px-5 py-2.5 text-xs font-semibold rounded-lg"
                variant="outline"
              >
                Tutup Detail
              </Button>
            </div>

          </div>
        </div>
      )}        </div>

          </div>
        </div>
      )}

      {/* ========================================================
          BALANCE ADJUSTMENT POPUP MODAL
          ======================================================== */}
      {isBalanceModalOpen && balanceDriver && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-zoom-in">
            
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/30">
              <div>
                <h3 className="text-base font-bold text-gray-800 dark:text-white">Kelola Saldo Driver</h3>
                <p className="text-xs text-gray-400">Driver: <strong className="text-gray-700 dark:text-gray-300">{balanceDriver.name}</strong></p>
              </div>
              <button
                onClick={() => {
                  setIsBalanceModalOpen(false);
                  setBalanceDriver(null);
                }}
                className="p-1 text-gray-400 hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleBalanceSubmit} className="p-6 space-y-4">
              
              {/* Toggle TopUp vs Deduct */}
              <div>
                <Label>Aksi Penyesuaian Saldo</Label>
                <div className="grid grid-cols-2 gap-2 bg-gray-50 dark:bg-gray-800 p-1.5 rounded-xl border border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setBalanceAction("topup")}
                    className={`py-2 text-xs font-semibold rounded-lg transition ${
                      balanceAction === "topup"
                        ? "bg-brand-500 text-white shadow-md"
                        : "text-gray-500 hover:text-gray-700 dark:hover:text-white"
                    }`}
                  >
                    ➕ Top-Up (Tambah)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBalanceAction("deduct")}
                    className={`py-2 text-xs font-semibold rounded-lg transition ${
                      balanceAction === "deduct"
                        ? "bg-rose-500 text-white shadow-md"
                        : "text-gray-500 hover:text-gray-700 dark:hover:text-white"
                    }`}
                  >
                    ➖ Deduct (Potong)
                  </button>
                </div>
              </div>

              {/* Current balance display */}
              <div className="flex justify-between items-center text-xs bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-xl border border-gray-100 dark:border-gray-800">
                <span className="text-gray-400">Saldo Driver Saat Ini:</span>
                <span className="font-bold text-gray-800 dark:text-white">Rp {balanceDriver.balance.toLocaleString("id-ID")}</span>
              </div>

              {/* Nominal input */}
              <PriceInput
                label="Nominal Saldo (Rp) *"
                placeholder="50.000"
                value={balanceAmount}
                onChange={(val) => setBalanceAmount(val)}
              />

              {/* Reason description */}
              <div>
                <Label>Alasan Penyesuaian <span className="text-xs text-gray-400">(Opsional)</span></Label>
                <textarea
                  placeholder="Contoh: Insentif bonus harian atau Pemotongan biaya pendaftaran..."
                  value={balanceReason}
                  onChange={(e) => setBalanceReason(e.target.value)}
                  className="w-full min-h-[70px] rounded-lg border border-gray-300 px-4 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:border-brand-500"
                />
              </div>

              {/* Submit */}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsBalanceModalOpen(false);
                    setBalanceDriver(null);
                  }}
                  className="px-4 py-2.5 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-lg text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                >
                  Batal
                </button>
                <Button
                  type="submit"
                  className={`px-5 py-2.5 text-xs font-semibold rounded-lg text-white ${
                    balanceAction === "topup" ? "bg-brand-500 hover:bg-brand-600" : "bg-rose-500 hover:bg-rose-600"
                  }`}
                >
                  Eksekusi Saldo
                </Button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
