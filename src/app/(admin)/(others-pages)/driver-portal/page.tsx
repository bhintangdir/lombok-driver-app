"use client";

import React, { useEffect, useState } from "react";
import { dataService, Driver, DriverMutation, WithdrawalRequest } from "@/utils/dataService";
import PriceInput from "@/components/form/input/PriceInput";

export default function DriverPortalSimulator() {
  // Database states
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [mutations, setMutations] = useState<DriverMutation[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // App settings branding
  const [appName, setAppName] = useState("Lombok Driver");
  const [appThemeColor, setAppThemeColor] = useState("preset_green");

  // Withdrawal form states
  const [withdrawAmount, setWithdrawAmount] = useState<number>(0);
  const [selectedBank, setSelectedBank] = useState("BCA");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  // Toast notifications
  const [successToast, setSuccessToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  // Active simulated driver
  const activeDriver = drivers.find((d) => d.id === selectedDriverId);

  // Load drivers & app settings
  const loadDrivers = async () => {
    setIsLoading(true);
    try {
      const allDrivers = await dataService.getDrivers();
      // Only show active and suspended drivers in selector
      const filtered = allDrivers.filter((d) => d.status !== "inactive");
      setDrivers(filtered);
      
      if (filtered.length > 0 && !selectedDriverId) {
        setSelectedDriverId(filtered[0].id);
      }

      // App settings
      const settings = await dataService.getAppSettings();
      const name = settings.find((s) => s.key === "app_name")?.value || "Lombok Driver";
      const theme = settings.find((s) => s.key === "app_logo")?.value || "preset_green";
      setAppName(name);
      setAppThemeColor(theme);
    } catch (e) {
      console.error(e);
      setErrorToast("Gagal memuat daftar mitra pengemudi.");
    } finally {
      setIsLoading(false);
    }
  };

  // Load driver mutations and withdrawals when selected driver changes
  const loadDriverFinancialData = async () => {
    if (!selectedDriverId) return;
    try {
      const activeMuts = await dataService.getDriverMutations(selectedDriverId);
      setMutations(activeMuts);

      const activeWDs = await dataService.getWithdrawalRequests(selectedDriverId);
      setWithdrawals(activeWDs);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDrivers();
  }, []);

  useEffect(() => {
    loadDriverFinancialData();
  }, [selectedDriverId]);

  // Handle Driver Switcher
  const handleDriverChange = (id: string) => {
    setSelectedDriverId(id);
    // Reset form
    setWithdrawAmount(0);
    setAccountNumber("");
    setAccountName("");
  };

  // Handle Withdrawal Form Submission
  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDriver) return;

    const amountNum = withdrawAmount;
    if (amountNum <= 0) {
      setErrorToast("Nominal penarikan harus berupa angka positif.");
      setTimeout(() => setErrorToast(""), 3000);
      return;
    }

    if (amountNum < 10000) {
      setErrorToast("Minimal penarikan adalah Rp 10.000.");
      setTimeout(() => setErrorToast(""), 3000);
      return;
    }

    if (activeDriver.balance < amountNum) {
      setErrorToast("Saldo aktif tidak mencukupi untuk melakukan penarikan.");
      setTimeout(() => setErrorToast(""), 3000);
      return;
    }

    if (!accountNumber.trim() || !accountName.trim()) {
      setErrorToast("Mohon lengkapi nomor rekening dan nama pemilik secara valid.");
      setTimeout(() => setErrorToast(""), 3000);
      return;
    }

    try {
      await dataService.createWithdrawalRequest({
        driver_id: selectedDriverId,
        amount: amountNum,
        bank_name: selectedBank,
        account_number: accountNumber.trim(),
        account_name: accountName.trim(),
      });

      setSuccessToast(`Pengajuan tarik tunai Rp ${amountNum.toLocaleString()} berhasil dikirim!`);
      setTimeout(() => setSuccessToast(""), 4000);

      // Reset form fields
      setWithdrawAmount(0);
      setAccountNumber("");
      setAccountName("");

      // Reload data
      await loadDrivers(); // Refresh driver balance in memory
      await loadDriverFinancialData(); // Refresh logs
    } catch (err: any) {
      setErrorToast(err.message || "Gagal memproses penarikan.");
      setTimeout(() => setErrorToast(""), 3500);
    }
  };

  // Pre-fill account name with driver name helper
  const handleUseDriverName = () => {
    if (activeDriver) {
      setAccountName(activeDriver.name);
    }
  };

  // Theme Helpers
  const getThemeBgClass = () => {
    if (appThemeColor === "preset_blue") return "bg-blue-600 hover:bg-blue-700";
    if (appThemeColor === "preset_orange") return "bg-orange-500 hover:bg-orange-600";
    if (appThemeColor === "preset_purple") return "bg-purple-600 hover:bg-purple-700";
    return "bg-brand-500 hover:bg-brand-600"; // default preset_green/brand
  };

  const getThemeGlowClass = () => {
    if (appThemeColor === "preset_blue") return "from-blue-500 to-indigo-600";
    if (appThemeColor === "preset_orange") return "from-orange-400 to-red-500";
    if (appThemeColor === "preset_purple") return "from-purple-500 to-pink-600";
    return "from-brand-500 to-brand-600"; // default preset_green
  };

  // Category Badge Render Helper
  const renderCategoryBadge = (category: DriverMutation["category"]) => {
    switch (category) {
      case "order_revenue":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900";
      case "reimbursement":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900";
      case "commission":
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900";
      case "withdraw":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const getCategoryLabel = (category: DriverMutation["category"]) => {
    switch (category) {
      case "order_revenue":
        return "Ojek Online";
      case "reimbursement":
        return "Talangan Belanja";
      case "commission":
        return "Bagi Hasil";
      case "withdraw":
        return "Tarik Tunai";
      default:
        return "Penyesuaian";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      
      {/* Header Info */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl flex items-center gap-2">
          🚙 Portal Dompet Mitra Driver
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Kelola saldo pendapatan pengemudi di Pulau Lombok secara transparan. Tinjau saldo dompet virtual hasil pesanan cashless, ajukan pencairan dana (withdraw) ke rekening bank terdaftar, dan pantau mutasi mutasi kasir.
        </p>
      </div>

      {/* Driver Switcher Alert Bar */}
      <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-850 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-theme-xs">
        <div className="flex items-center gap-3">
          <span className="text-3xl">👨🏻‍✈️</span>
          <div>
            <strong className="text-sm text-gray-900 dark:text-white block font-bold">Pilih Akun Driver Aktif</strong>
            <span className="text-xs text-gray-500 dark:text-gray-400">Pilih mitra pengemudi terdaftar untuk mensimulasikan portal dompet mereka secara langsung.</span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"></div>
            Memuat driver...
          </div>
        ) : (
          <select
            value={selectedDriverId}
            onChange={(e) => handleDriverChange(e.target.value)}
            className="w-full md:w-auto px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white outline-none focus:border-brand-500 font-semibold shadow-sm transition"
          >
            {drivers.map((drv) => (
              <option key={drv.id} value={drv.id}>
                {drv.name} ({drv.vehicle_brand} • {drv.license_plate}) {drv.status === "suspended" ? "[SUSPEND]" : ""}
              </option>
            ))}
          </select>
        )}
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
        
        {/* COLUMN 1 (5 cols): THE DRIVER WALLET DETAILS CARD */}
        <div className="lg:col-span-5 space-y-6">
          {activeDriver ? (
            <>
              {/* Premium Driver Wallet Balance Card */}
              <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${getThemeGlowClass()} p-6 text-white shadow-lg space-y-6`}>
                {/* Decorative backgrounds */}
                <div className="absolute -right-10 -bottom-10 w-36 h-36 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute -left-16 -top-16 w-36 h-36 bg-black/10 rounded-full blur-2xl"></div>
                
                <div className="flex justify-between items-center text-white/80">
                  <span className="text-xs font-bold uppercase tracking-widest">Saldo Pendapatan Dompet</span>
                  <span className="text-2xl">💳</span>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-white/70 block">Pendapatan Siap Cair</span>
                  <strong className="text-3xl font-black text-white tracking-tight">
                    Rp {activeDriver.balance.toLocaleString("id-ID")}
                  </strong>
                </div>

                {/* Driver Profile Summary inside the Card */}
                <div className="pt-4 border-t border-white/20 flex justify-between items-center text-xs text-white">
                  <div>
                    <span className="block font-bold leading-tight text-sm">{activeDriver.name}</span>
                    <span className="block text-white/70 mt-0.5">{activeDriver.license_plate}</span>
                  </div>
                  <div className="text-right">
                    <span className="block font-bold leading-tight">{activeDriver.vehicle_brand}</span>
                    <span className="block text-white/70 mt-0.5">{activeDriver.vehicle_type === "motorcycle" ? "Motor (Roda 2)" : "Mobil (Roda 4)"}</span>
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="flex justify-between items-center pt-2 text-[10px] uppercase font-bold tracking-wider text-white/90">
                  <span>Status Driver</span>
                  <span>
                    {activeDriver.status === "suspended" ? (
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white font-extrabold">SUSPENDED</span>
                    ) : activeDriver.is_available ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-extrabold">ONLINE (SIAGA)</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-gray-600 text-white font-extrabold">OFFLINE</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Quick Info Box */}
              <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-850 rounded-3xl space-y-3">
                <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider">Informasi Rekening Terdaftar</h4>
                <ul className="text-xs space-y-2 text-gray-600 dark:text-gray-300">
                  <li className="flex justify-between">
                    <span>Nama Bank</span>
                    <strong className="text-gray-800 dark:text-white">BCA (Bank Central Asia)</strong>
                  </li>
                  <li className="flex justify-between">
                    <span>Nomor Rekening</span>
                    <strong className="text-gray-800 dark:text-white">{activeDriver.sim_number ? activeDriver.sim_number.slice(0, 8) + "xxxx" : "1789-xxxx-xx"}</strong>
                  </li>
                  <li className="flex justify-between">
                    <span>Nama Pemilik</span>
                    <strong className="text-gray-800 dark:text-white">{activeDriver.name}</strong>
                  </li>
                </ul>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-gray-500 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl">
              Silakan pilih mitra pengemudi terdaftar.
            </div>
          )}
        </div>

        {/* COLUMN 2 (7 cols): THE WITHDRAWAL FORM */}
        <div className="lg:col-span-7">
          {activeDriver ? (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-850 p-6 rounded-3xl space-y-5 shadow-theme-xs">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-800">
                <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  💸 Formulir Penarikan Saldo (Tarik Tunai)
                </h2>
                <span className="text-xs text-gray-400">Proses pencairan dana instan</span>
              </div>

              <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                
                {/* Amount Input */}
                <div className="space-y-1">
                  <PriceInput
                    label="Nominal Penarikan (Rp) *"
                    placeholder="10.000"
                    value={withdrawAmount}
                    onChange={(val) => setWithdrawAmount(val)}
                    hint={`Saldo aktif saat ini: Rp ${activeDriver.balance.toLocaleString()}`}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Destination Bank Dropdown */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                      Bank / E-Wallet Tujuan <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-950 dark:text-white outline-none focus:border-brand-500 text-sm transition"
                    >
                      <option value="BCA">BCA (Bank Central Asia)</option>
                      <option value="Mandiri">Mandiri</option>
                      <option value="BRI">BRI (Bank Rakyat Indonesia)</option>
                      <option value="GoPay">GoPay (Gojek E-Wallet)</option>
                      <option value="OVO">OVO Digital Wallet</option>
                      <option value="Dana">DANA Indonesia</option>
                    </select>
                  </div>

                  {/* Account Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                      Nomor Rekening / No HP E-Wallet <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masukkan No Rekening atau No HP..."
                      required
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-brand-500 text-sm transition"
                    />
                  </div>
                </div>

                {/* Account Owner Name */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block pl-0.5">
                      Nama Pemilik Rekening <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleUseDriverName}
                      className="text-xs text-brand-500 hover:text-brand-600 font-bold"
                    >
                      Isi Sesuai Nama Driver
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Nama lengkap pemilik rekening penerima..."
                    required
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-brand-500 text-sm transition"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={activeDriver.status === "suspended" || activeDriver.balance < 10000}
                  className={`w-full py-3 rounded-xl text-white font-extrabold shadow-md cursor-pointer select-none transition mt-2 flex items-center justify-center gap-1.5 ${getThemeBgClass()} ${
                    activeDriver.status === "suspended" || activeDriver.balance < 10000
                      ? "opacity-50 cursor-not-allowed bg-gray-300 dark:bg-gray-800"
                      : ""
                  }`}
                >
                  <span>💸 Kirim Pengajuan Pencairan Dana</span>
                </button>
              </form>
            </div>
          ) : null}
        </div>

      </div>

      {/* Row 3: Active withdrawals requests & Ledger mutations */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* Active withdrawals requests section */}
        <div className="space-y-3">
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-850 px-5 py-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50">
            <h2 className="text-sm font-black uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
              ⏳ Daftar Riwayat Pengajuan Tarik Tunai (Withdrawals)
              <span className="bg-amber-500 text-white rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                {withdrawals.length}
              </span>
            </h2>
            <span className="text-xs text-gray-400 font-medium">Status Dana Driver</span>
          </div>

          {withdrawals.length === 0 ? (
            <div className="p-8 text-center text-gray-400 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl text-sm">
              Belum ada pengajuan tarik tunai terdaftar untuk driver ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {withdrawals.map((wd) => (
                <div
                  key={wd.id}
                  className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs space-y-3 relative overflow-hidden"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <strong className="text-gray-900 dark:text-white text-sm block font-bold">
                        Rp {wd.amount.toLocaleString()}
                      </strong>
                      <span className="text-[10px] text-gray-400 block mt-1">
                        Diajukan: {new Date(wd.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>

                    {wd.status === "pending" && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[9px] font-bold bg-amber-50 border border-amber-200 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900 uppercase">
                        Tertunda
                      </span>
                    )}
                    {wd.status === "approved" && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[9px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900 uppercase">
                        Disetujui
                      </span>
                    )}
                    {wd.status === "rejected" && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[9px] font-bold bg-rose-50 border border-rose-200 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900 uppercase">
                        Ditolak
                      </span>
                    )}
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                    <div>
                      <strong className="block text-gray-400 text-[9px] uppercase tracking-wide">Tujuan Bank</strong>
                      <span className="font-semibold text-gray-800 dark:text-gray-300">{wd.bank_name}</span>
                    </div>
                    <div>
                      <strong className="block text-gray-400 text-[9px] uppercase tracking-wide">Nomor Rekening</strong>
                      <span className="font-semibold text-gray-800 dark:text-gray-300 truncate block">{wd.account_number}</span>
                    </div>
                  </div>

                  {wd.processed_at && (
                    <div className="pt-2 text-[9px] text-gray-400 border-t border-gray-100 dark:border-gray-800">
                      Diproses pada: {new Date(wd.processed_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} oleh {wd.processed_by}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ledger mutations section */}
        <div className="space-y-3">
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-850 px-5 py-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50">
            <h2 className="text-sm font-black uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
              📊 Riwayat Mutasi Buku Besar Kasir Dompet
              <span className="bg-brand-500 text-white rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                {mutations.length}
              </span>
            </h2>
            <span className="text-xs text-gray-400 font-medium">Buku Kas Driver</span>
          </div>

          {mutations.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl space-y-2">
              <span className="text-3xl block">📑</span>
              <strong className="text-xs font-bold block text-gray-700 dark:text-gray-300">Belum Ada Transaksi Keuangan</strong>
              <p className="text-[10px] text-gray-400 max-w-xs mx-auto leading-relaxed">
                Tidak ada catatan keluar masuk saldo saat ini. Selesaikan orderan ojek online atau lakukan pengajuan withdraw untuk memicu mutasi saldo.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-theme-xs">
              
              {/* Responsive Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-850 border-b border-gray-150 dark:border-gray-800 text-gray-400 text-[10px] font-extrabold uppercase tracking-wider">
                      <th className="py-4 px-5">Tanggal</th>
                      <th className="py-4 px-4">Jenis Mutasi</th>
                      <th className="py-4 px-4">Rincian Transaksi</th>
                      <th className="py-4 px-5 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                    {mutations.map((mut) => {
                      const dateStr = mut.created_at ? new Date(mut.created_at).toLocaleString([], { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "-";
                      return (
                        <tr key={mut.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition">
                          {/* Date */}
                          <td className="py-4 px-5 text-[11px] text-gray-400 font-semibold whitespace-nowrap">
                            {dateStr}
                          </td>

                          {/* Badge type mutation */}
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-extrabold uppercase border ${renderCategoryBadge(mut.category)}`}>
                              {getCategoryLabel(mut.category)}
                            </span>
                          </td>

                          {/* Notes description */}
                          <td className="py-4 px-4 min-w-[250px]">
                            <span className="font-semibold text-gray-800 dark:text-white block leading-snug">
                              {mut.notes}
                            </span>
                            {mut.reference_id && (
                              <span className="text-[9px] font-mono text-gray-400 block mt-1">
                                Ref: #{mut.reference_id.split("-").pop()?.toUpperCase()}
                              </span>
                            )}
                          </td>

                          {/* Amount Credit/Debit indicator */}
                          <td className="py-4 px-5 text-right font-black text-xs whitespace-nowrap">
                            {mut.type === "credit" ? (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                + Rp {mut.amount.toLocaleString("id-ID")}
                              </span>
                            ) : (
                              <span className="text-rose-600 dark:text-rose-400">
                                - Rp {mut.amount.toLocaleString("id-ID")}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
