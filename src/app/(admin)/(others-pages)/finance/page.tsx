"use client";

import React, { useEffect, useState } from "react";
import { dataService, Order, Driver, Service, PaymentMethod, WithdrawalRequest, DriverMutation } from "@/utils/dataService";

export default function AdminFinanceManagement() {
  // Database states
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter withdrawals status
  const [wdFilter, setWdFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

  // Application Settings Branding
  const [appName, setAppName] = useState("Lombok Driver");
  const [appThemeColor, setAppThemeColor] = useState("preset_green");

  // Toasts
  const [successToast, setSuccessToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  const loadFinanceAssets = async () => {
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

      const wds = await dataService.getWithdrawalRequests();
      setWithdrawals(wds);

      const settings = await dataService.getAppSettings();
      const name = settings.find((s) => s.key === "app_name")?.value || "Lombok Driver";
      const logo = settings.find((s) => s.key === "app_logo")?.value || "preset_green";
      setAppName(name);
      setAppThemeColor(logo);
    } catch (e) {
      console.error(e);
      setErrorToast("Gagal memuat pembukuan kasir.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFinanceAssets();
  }, []);

  // Handle Approve Withdraw request
  const handleApproveWD = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin MENYETUJUI penarikan dana ini? Pastikan Anda telah mentransfer dana ke rekening yang tertera.`)) {
      try {
        const success = await dataService.approveWithdrawalRequest(id, "Staff Admin Kasir");
        if (success) {
          setSuccessToast(`Penarikan dari driver ${name} disetujui & saldo buku besar dikunci.`);
          setTimeout(() => setSuccessToast(""), 3000);
          loadFinanceAssets();
        } else {
          setErrorToast("Gagal menyetujui penarikan.");
        }
      } catch (err) {
        setErrorToast("Gagal menyetujui penarikan dana.");
      }
    }
  };

  // Handle Reject Withdraw request
  const handleRejectWD = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin MENOLAK penarikan dana dari driver ${name}? Saldo akan dikembalikan ke dompet driver.`)) {
      try {
        const success = await dataService.rejectWithdrawalRequest(id, "Staff Admin Kasir");
        if (success) {
          setSuccessToast(`Penarikan dana ditolak. Saldo dikembalikan ke driver.`);
          setTimeout(() => setSuccessToast(""), 3000);
          loadFinanceAssets();
        } else {
          setErrorToast("Gagal menolak penarikan.");
        }
      } catch (err) {
        setErrorToast("Gagal memproses penolakan dana.");
      }
    }
  };

  // Theme Helpers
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

  // =========================================================================
  // FINANCIAL CASHIER RECONCILIATION CALCULATIONS (COMPLETED ORDERS ONLY)
  // =========================================================================
  const completedOrders = orders.filter((o) => o.status === "completed");

  // Sum of Cash payments (Physical Money held by Drivers)
  const cashPaymentsTotal = completedOrders
    .filter((o) => {
      const pm = paymentMethods.find((p) => p.id === o.payment_method_id);
      return pm?.code === "cash_to_driver";
    })
    .reduce((sum, o) => sum + (o.fare || 0), 0);

  // Sum of Transfer payments (Money safe in Aplikator Bank account)
  const transferPaymentsTotal = completedOrders
    .filter((o) => {
      const pm = paymentMethods.find((p) => p.id === o.payment_method_id);
      return pm?.code === "transfer_to_applicator";
    })
    .reduce((sum, o) => sum + (o.fare || 0), 0);

  // Sum of cashless internal wallet LombokPay
  const walletPaymentsTotal = completedOrders
    .filter((o) => {
      const pm = paymentMethods.find((p) => p.id === o.payment_method_id);
      return pm?.code === "wallet";
    })
    .reduce((sum, o) => sum + (o.fare || 0), 0);

  // Total cashless revenue managed by Applicator (Transfer + Wallet)
  const applicatorRevenue = transferPaymentsTotal + walletPaymentsTotal;

  // Jastip Talangan Reimbursements (Cashless shopping orders where applicator reimbursed driver out-of-pocket goods)
  const jastipReimbursements = completedOrders
    .filter((o) => {
      const pm = paymentMethods.find((p) => p.id === o.payment_method_id);
      const serv = services.find((s) => s.id === o.service_id);
      return serv?.code === "shopping" && (pm?.code === "wallet" || pm?.code === "transfer_to_applicator");
    })
    .reduce((sum, o) => sum + (o.estimated_goods_price || 0), 0);

  // Total payouts/withdrawals successfully approved
  const settledWithdrawals = withdrawals
    .filter((w) => w.status === "approved")
    .reduce((sum, w) => sum + w.amount, 0);

  // Total 10% commission of all CASH orders (Outstanding debt debited from driver wallets)
  const cashCommissions = completedOrders
    .filter((o) => {
      const pm = paymentMethods.find((p) => p.id === o.payment_method_id);
      return pm?.code === "cash_to_driver";
    })
    .reduce((sum, o) => sum + Math.round((o.fare || 0) * 0.1), 0);

  // Total 10% commission of CASHLESS orders (Retained directly by applicator from payout)
  const cashlessCommissions = completedOrders
    .filter((o) => {
      const pm = paymentMethods.find((p) => p.id === o.payment_method_id);
      return pm?.code === "wallet" || pm?.code === "transfer_to_applicator";
    })
    .reduce((sum, o) => sum + Math.round((o.fare || 0) * 0.1), 0);

  // Total Commissions Revenue (Cash + Cashless)
  const totalCommissionsEarned = cashCommissions + cashlessCommissions;

  // Active Pending Withdrawals count
  const pendingWDCount = withdrawals.filter(w => w.status === "pending").length;

  // Filtered withdrawals list for layout
  const filteredWithdrawals = withdrawals.filter((w) => {
    if (wdFilter === "all") return true;
    return w.status === wdFilter;
  });

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-6 space-y-6">
      
      {/* Header Info */}
      <div>
        <h1 className="text-xl font-bold text-gray-800 dark:text-white/90 sm:text-2xl flex items-center gap-2">
          📊 Pembukuan Keuangan, Mutasi & Tarik Dana Admin
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Kelola arus keuangan Lombok Driver secara presisi. Audit kas masuk (Tunai vs Nontunai), lunasi reimburser, terima/tolak pengajuan tarik tunai pengemudi, dan lacak pembukuan kasir harian.
        </p>
      </div>

      {/* Mini-Toasts */}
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

      {/* ========================================================================= */}
      {/* SECTION 1: KASIR RECONCILIATION ANALYTICS METRICS */}
      {/* ========================================================================= */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 pl-0.5">
          📊 Ringkasan Kasir & Rekonsiliasi Pendapatan
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Cash ojek */}
          <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kas Fisik Driver (Cash)</span>
            <strong className="text-xl font-black text-gray-800 dark:text-white block">
              Rp {cashPaymentsTotal.toLocaleString()}
            </strong>
            <p className="text-[9px] text-gray-400 leading-tight">
              Dipegang fisik oleh driver. Aplikator memotong saldo driver untuk komisi.
            </p>
          </div>

          {/* Card 2: Cashless safe on bank */}
          <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kas Rekening Aplikator</span>
            <strong className="text-xl font-black text-brand-500 block">
              Rp {applicatorRevenue.toLocaleString()}
            </strong>
            <p className="text-[9px] text-gray-400 leading-tight">
              Aman di rekening admin (Transfer: Rp {transferPaymentsTotal.toLocaleString()} | Wallet: Rp {walletPaymentsTotal.toLocaleString()}).
            </p>
          </div>

          {/* Card 3: Jastip Reimbursement Talangan */}
          <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kas Keluar Talangan Belanja</span>
            <strong className="text-xl font-black text-rose-500 block">
              Rp {jastipReimbursements.toLocaleString()}
            </strong>
            <p className="text-[9px] text-gray-400 leading-tight">
              Reimbursement talangan belanja Jastip cashless yang dibayarkan ke saldo driver.
            </p>
          </div>

          {/* Card 4: Settled Withdrawals Payouts */}
          <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Dana Tarik Tunai Cair (WD)</span>
            <strong className="text-xl font-black text-blue-500 block">
              Rp {settledWithdrawals.toLocaleString()}
            </strong>
            <p className="text-[9px] text-gray-400 leading-tight">
              Total pencairan dana (withdraw) driver yang disetujui dan ditransfer staf.
            </p>
          </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider block">Pendapatan Komisi Bersih Aplikator (10%)</span>
              <strong className="text-lg font-black text-emerald-800 dark:text-emerald-300">
                Rp {totalCommissionsEarned.toLocaleString()}
              </strong>
              <p className="text-[8.5px] text-gray-450 leading-tight">
                Terdiri dari Komisi Tunai: Rp {cashCommissions.toLocaleString()} & Komisi Cashless: Rp {cashlessCommissions.toLocaleString()}
              </p>
            </div>
            <span className="text-3xl">🌴</span>
          </div>

          <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider block">Sisa Saldo Kas Bersih Tersimpan</span>
              <strong className="text-lg font-black text-blue-800 dark:text-blue-300">
                Rp {(applicatorRevenue - jastipReimbursements - settledWithdrawals).toLocaleString()}
              </strong>
              <p className="text-[8.5px] text-gray-450 leading-tight">
                Kas bersih aplikator setelah dipotong talangan belanja dan pencairan saldo driver.
              </p>
            </div>
            <span className="text-3xl">🏦</span>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: WITHDRAWAL REQUESTS APPROVAL QUEUE */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* COLUMN 1 (7 cols): withdrawal requests queue table */}
        <div className="lg:col-span-7 space-y-4">
          
          <div className="flex flex-col sm:flex-row justify-between sm:items-center bg-gray-50 dark:bg-gray-850 px-4 py-3 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 gap-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
              📥 Antrean Tarik Tunai Driver
              {pendingWDCount > 0 && (
                <span className="bg-amber-500 text-white rounded-full px-2 py-0.5 text-[9px] font-bold animate-pulse">
                  {pendingWDCount} Pending
                </span>
              )}
            </h2>

            {/* Filter buttons */}
            <div className="flex gap-1 text-[9px] font-bold">
              <button
                type="button"
                onClick={() => setWdFilter("pending")}
                className={`px-2.5 py-1 rounded-lg border transition ${
                  wdFilter === "pending"
                    ? "bg-amber-500 border-amber-500 text-white"
                    : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-500"
                }`}
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => setWdFilter("approved")}
                className={`px-2.5 py-1 rounded-lg border transition ${
                  wdFilter === "approved"
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-500"
                }`}
              >
                Disetujui
              </button>
              <button
                type="button"
                onClick={() => setWdFilter("rejected")}
                className={`px-2.5 py-1 rounded-lg border transition ${
                  wdFilter === "rejected"
                    ? "bg-rose-500 border-rose-500 text-white"
                    : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-500"
                }`}
              >
                Ditolak
              </button>
              <button
                type="button"
                onClick={() => setWdFilter("all")}
                className={`px-2.5 py-1 rounded-lg border transition ${
                  wdFilter === "all"
                    ? "bg-slate-700 border-slate-700 text-white"
                    : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-500"
                }`}
              >
                Semua
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-gray-400 text-xs">Memuat antrean withdraw...</div>
          ) : filteredWithdrawals.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl space-y-2">
              <span className="text-3xl block">📋</span>
              <strong className="text-[11px] font-bold block text-gray-700 dark:text-gray-300">Antrean Bersih</strong>
              <p className="text-[9px] text-gray-400 max-w-[220px] mx-auto leading-relaxed">
                Tidak ada pengajuan tarik tunai untuk filter "{wdFilter}". Lakukan pengisian form di simulator Portal Driver!
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredWithdrawals.map((wd) => {
                const driver = drivers.find((d) => d.id === wd.driver_id);
                return (
                  <div
                    key={wd.id}
                    className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-theme-xs space-y-4 hover:border-gray-200 dark:hover:border-gray-800 transition"
                  >
                    
                    {/* Header */}
                    <div className="flex justify-between items-start gap-2 border-b border-gray-100 dark:border-gray-850 pb-3">
                      <div>
                        <span className="text-[9px] text-gray-400 block uppercase font-bold">Nominal Penarikan</span>
                        <strong className="text-gray-850 dark:text-white text-base font-black">
                          Rp {wd.amount.toLocaleString()}
                        </strong>
                        <span className="text-[8px] text-gray-400 block mt-0.5">
                          Tgl Pengajuan: {new Date(wd.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </div>

                      <div className="text-right">
                        {wd.status === "pending" && (
                          <span className="px-2 py-0.5 rounded text-[8px] font-extrabold bg-amber-50 border border-amber-200 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900 uppercase">
                            Menunggu Staf
                          </span>
                        )}
                        {wd.status === "approved" && (
                          <span className="px-2 py-0.5 rounded text-[8px] font-extrabold bg-emerald-50 border border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900 uppercase">
                            Ditransfer & Cair
                          </span>
                        )}
                        {wd.status === "rejected" && (
                          <span className="px-2 py-0.5 rounded text-[8px] font-extrabold bg-rose-50 border border-rose-200 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900 uppercase">
                            Ditolak
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Driver & Bank detail */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px]">
                      
                      {/* Driver details */}
                      <div className="p-3 bg-gray-50 dark:bg-gray-850/50 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 space-y-2">
                        <strong className="text-[8px] text-gray-400 block uppercase font-bold tracking-wider">Profil Pemohon (Driver)</strong>
                        {driver ? (
                          <div>
                            <span className="font-extrabold text-gray-800 dark:text-white block">{driver.name}</span>
                            <span className="text-[9px] text-gray-400 block">{driver.phone_number}</span>
                            <span className="text-[9px] text-gray-450 block mt-0.5">Saldo aktif sisa: <strong className="text-gray-700 dark:text-white">Rp {driver.balance.toLocaleString()}</strong></span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">Driver tidak terdaftar</span>
                        )}
                      </div>

                      {/* Bank Details */}
                      <div className="p-3 bg-gray-50 dark:bg-gray-850/50 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 space-y-1">
                        <strong className="text-[8px] text-gray-400 block uppercase font-bold tracking-wider">Rekening Tujuan</strong>
                        <div>
                          <strong className="text-[10px] text-brand-500 font-extrabold block">{wd.bank_name}</strong>
                          <span className="text-[9px] font-mono text-gray-800 dark:text-gray-200 block font-semibold">Rek: {wd.account_number}</span>
                          <span className="text-[8.5px] text-gray-400 block">a.n. {wd.account_name}</span>
                        </div>
                      </div>

                    </div>

                    {/* Pending actions bar */}
                    {wd.status === "pending" && (
                      <div className="pt-3 border-t border-gray-100 dark:border-gray-850 flex justify-between items-center text-[9.5px]">
                        <span className="text-gray-400 leading-tight max-w-[200px]">
                          ⚠️ Pastikan Anda telah mengirimkan transfer dana m-Banking sesuai nominal di atas sebelum menyetujui.
                        </span>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleRejectWD(wd.id, driver ? driver.name : "Driver")}
                            className="px-3 py-1.5 rounded-xl font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 transition cursor-pointer text-[10px]"
                          >
                            Tolak
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => handleApproveWD(wd.id, driver ? driver.name : "Driver")}
                            className={`px-3.5 py-1.5 rounded-xl text-white font-bold transition text-[10px] cursor-pointer shadow-theme-xs ${getThemeBgClass()}`}
                          >
                            Setujui Penarikan ✓
                          </button>
                        </div>
                      </div>
                    )}

                    {wd.processed_at && (
                      <div className="pt-2 text-[8px] text-gray-450 border-t border-gray-50 dark:border-gray-850 flex justify-between items-center">
                        <span>Status penarikan telah final dan tercatat di buku besar mutasi.</span>
                        <span>Diulas: {new Date(wd.processed_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} oleh {wd.processed_by}</span>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}

        </div>

        {/* COLUMN 2 (5 cols): LEDGER DAILY CASHIER JOURNAL */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-850 px-4 py-3 rounded-2xl border border-gray-200/50 dark:border-gray-800/50">
            <h2 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
              📜 Buku Harian Jurnal Kasir
              <span className="bg-slate-700 text-white rounded-full px-2 py-0.5 text-[9px] font-bold">
                {completedOrders.length}
              </span>
            </h2>
            <span className="text-[10px] text-gray-400 font-medium">Jurnal Transaksi</span>
          </div>

          {completedOrders.length === 0 ? (
            <div className="p-8 text-center text-gray-400 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl text-xs leading-relaxed">
              Tidak ada catatan ojek online terselesaikan hari ini. Selesaikan perjalanan di <strong>Panel Dispatcher</strong> untuk melihat buku harian kasir!
            </div>
          ) : (
            <div className="space-y-3">
              {completedOrders.map((order) => {
                const driver = drivers.find((d) => d.id === order.driver_id);
                const orderServ = services.find((s) => s.id === order.service_id);
                const payment = paymentMethods.find((p) => p.id === order.payment_method_id);
                const shortId = order.id.split("-").pop()?.toUpperCase() || order.id;
                const commission = Math.round((order.fare || 0) * 0.1);

                return (
                  <div
                    key={order.id}
                    className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-theme-xs space-y-2.5 text-[10px]"
                  >
                    
                    {/* Upper */}
                    <div className="flex justify-between items-center">
                      <div>
                        <strong className="text-gray-800 dark:text-white">Order #{shortId}</strong>
                        <span className="text-[8px] text-gray-400 block mt-0.5">{orderServ ? orderServ.name.split(" ")[0] : "Layanan"}</span>
                      </div>
                      
                      <span className="px-2 py-0.5 rounded-full text-[8.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900">
                        Selesai
                      </span>
                    </div>

                    {/* Routing text */}
                    <div className="text-[9px] text-gray-500 dark:text-gray-400 leading-snug space-y-0.5">
                      <div className="truncate">🟢 Jemput: {order.pickup_address}</div>
                      <div className="truncate">🎯 Antar: {order.destination_address}</div>
                    </div>

                    {/* Financial details */}
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-850 flex justify-between items-center text-[9px] text-gray-400">
                      <div>
                        <span className="block">Metode Bayar</span>
                        <strong className="text-gray-700 dark:text-gray-300">{payment ? payment.name : "Tunai"}</strong>
                      </div>
                      <div className="text-center">
                        <span className="block">Komisi Aplikator (10%)</span>
                        <strong className="text-emerald-600 dark:text-emerald-400">Rp {commission.toLocaleString()}</strong>
                      </div>
                      <div className="text-right">
                        <span className="block">Total Ongkir</span>
                        <strong className="text-gray-850 dark:text-white">Rp {order.fare?.toLocaleString()}</strong>
                      </div>
                    </div>

                    {/* Talangan info if shopping */}
                    {orderServ?.code === "shopping" && order.estimated_goods_price && order.estimated_goods_price > 0 ? (
                      <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[8.5px] text-amber-600 dark:text-amber-400 flex justify-between items-center">
                        <span>Uang Talangan Belanja:</span>
                        <strong className="font-extrabold">Rp {order.estimated_goods_price.toLocaleString()}</strong>
                      </div>
                    ) : null}

                    {driver && (
                      <div className="pt-1.5 text-[8.5px] text-gray-400 flex items-center gap-1">
                        <span>Mitra Driver:</span>
                        <strong className="text-gray-600 dark:text-gray-300">{driver.name} ({driver.license_plate})</strong>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
