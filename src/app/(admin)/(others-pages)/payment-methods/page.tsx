"use client";

import React, { useEffect, useState } from "react";
import { dataService, PaymentMethod } from "@/utils/dataService";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import {
  CreditCard,
  Plus,
  X,
  Edit,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Landmark,
  Wallet,
  Banknote,
  Info
} from "lucide-react";

export default function PaymentMethodsManagement() {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);

  const initialFormState = {
    code: "",
    name: "",
    description: "",
    is_active: true,
  };
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const fetchMethods = async () => {
    setIsLoading(true);
    try {
      const data = await dataService.getPaymentMethods();
      setMethods(data);
    } catch (e) {
      setErrorMsg("Gagal memuat metode pembayaran.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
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

  const handleToggleStatus = async (method: PaymentMethod) => {
    try {
      const nextActiveState = !method.is_active;
      const updated = await dataService.togglePaymentMethod(method.code, nextActiveState);
      if (updated) {
        setMethods(prev => prev.map(m => m.code === method.code ? updated : m));
        triggerToast(`Metode pembayaran '${method.name}' sekarang ${nextActiveState ? "aktif" : "non-aktif"}!`);
      }
    } catch (e) {
      triggerToast("Gagal memperbarui status metode pembayaran.", "error");
    }
  };

  const handleOpenAddModal = () => {
    setFormData(initialFormState);
    setFormErrors({});
    setIsEditing(false);
    setSelectedMethodId(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (method: PaymentMethod) => {
    setFormData({
      code: method.code,
      name: method.name,
      description: method.description,
      is_active: method.is_active,
    });
    setFormErrors({});
    setIsEditing(true);
    setSelectedMethodId(method.id);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate
    const errors: Record<string, string> = {};
    if (!formData.code.trim()) errors.code = "Kode wajib diisi";
    if (!formData.name.trim()) errors.name = "Nama wajib diisi";
    if (!formData.description.trim()) errors.description = "Deskripsi wajib diisi";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      const payload: PaymentMethod = {
        id: selectedMethodId || "",
        code: formData.code.toLowerCase().replace(/\s+/g, "_"),
        name: formData.name,
        description: formData.description,
        is_active: formData.is_active,
      };

      const saved = await dataService.savePaymentMethod(payload);
      
      if (isEditing) {
        setMethods(prev => prev.map(m => m.id === saved.id ? saved : m));
        triggerToast(`Metode '${saved.name}' berhasil diperbarui!`);
      } else {
        setMethods(prev => [...prev, saved]);
        triggerToast(`Metode baru '${saved.name}' berhasil ditambahkan!`);
      }
      setIsModalOpen(false);
    } catch (e) {
      triggerToast("Gagal menyimpan metode pembayaran.", "error");
    }
  };

  const filteredMethods = methods.filter(method => 
    method.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    method.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    method.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white sm:text-3xl flex items-center gap-2">
            <CreditCard className="w-8 h-8 text-brand-500" /> Kelola Metode Pembayaran
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Aktifkan atau non-aktifkan opsi bayar bagi customer (Tunai, Transfer Bank, E-Wallet) secara real-time.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-wider rounded-xl self-start bg-brand-500 text-white hover:bg-brand-600 shadow-md transition active:scale-95 cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>Tambah Metode Kustom</span>
        </button>
      </div>

      {/* Quick Stats Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider block">Total Metode Pembayaran</span>
          <span className="text-2xl font-semibold text-gray-900 dark:text-white mt-1 block">{methods.length}</span>
        </div>
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider block">Metode Aktif</span>
          <span className="text-2xl font-semibold text-emerald-500 mt-1 block">
            {methods.filter((m) => m.is_active).length}
          </span>
        </div>
        <div className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider block">Metode Non-Aktif</span>
          <span className="text-2xl font-semibold text-rose-500 mt-1 block">
            {methods.filter((m) => !m.is_active).length}
          </span>
        </div>
      </div>

      {/* Live Feedback Messages */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-400 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-slide-down">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-450 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-slide-down">
          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 rounded-3xl shadow-theme-xs">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari metode pembayaran..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950 text-xs dark:text-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 transition"
          />
        </div>
        <button
          onClick={fetchMethods}
          className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold border border-gray-200 dark:border-gray-850 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl text-gray-650 dark:text-gray-300 transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* METHODS TABLE */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-theme-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 space-y-3">
            <RefreshCw className="animate-spin h-8 w-8 text-brand-500" />
            <span className="text-gray-400 text-sm">Memuat metode pembayaran...</span>
          </div>
        ) : filteredMethods.length === 0 ? (
          <div className="p-16 text-center text-gray-400 space-y-2">
            <CreditCard className="w-12 h-12 mx-auto text-gray-350 dark:text-gray-700" />
            <p className="text-sm font-semibold">Tidak ada data metode pembayaran.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/40 text-gray-400 font-semibold border-b border-gray-200 dark:border-gray-800 tracking-wider text-[10px]">
                  <th className="px-6 py-4">Metode Pembayaran</th>
                  <th className="px-6 py-4">Kode Unik</th>
                  <th className="px-6 py-4">Deskripsi Cara Bayar</th>
                  <th className="px-6 py-4 text-center">Status Pembayaran</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-semibold text-gray-700 dark:text-gray-300">
                {filteredMethods.map((method) => (
                  <tr key={method.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition">
                    <td className="px-6 py-4">
                      <span className="font-semibold text-sm text-gray-900 dark:text-white block">{method.name}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 text-[10px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-lg tracking-wider">
                        {method.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-sm">
                      <p className="text-gray-450 dark:text-gray-400 leading-relaxed truncate" title={method.description}>
                        {method.description}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(method)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-500/20 ${
                            method.is_active ? "bg-brand-500" : "bg-gray-200 dark:bg-gray-700"
                          }`}
                          title={method.is_active ? "Metode aktif - klik untuk non-aktifkan" : "Metode non-aktif - klik untuk aktifkan"}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                              method.is_active ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => handleOpenEditModal(method)}
                          title="Edit Metode Bayar"
                          className="p-2 text-gray-400 hover:text-brand-500 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition cursor-pointer"
                        >
                          <Edit className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          ADD / EDIT PAYMENT METHOD POPUP MODAL
          ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-zoom-in max-h-[90vh] flex flex-col">
            
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/30 shrink-0">
              <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center gap-1.5">
                <CreditCard className="w-5 h-5 text-brand-500" />
                <span>{isEditing ? "Edit Metode Pembayaran" : "Tambah Metode Kustom"}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-650 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-1 flex flex-col overflow-hidden">
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
                {/* Code */}
                <div>
                  <Label>Kode Metode Pembayaran <span className="text-error-500">*</span></Label>
                  <Input
                    type="text"
                    placeholder="Contoh: gopay, shopeepay, qris"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                    disabled={isEditing}
                    error={!!formErrors.code}
                    hint={formErrors.code || "Kode pembayaran unik. Tidak dapat diubah setelah disimpan."}
                  />
                </div>

                {/* Name */}
                <div>
                  <Label>Nama Metode Pembayaran <span className="text-error-500">*</span></Label>
                  <Input
                    type="text"
                    placeholder="Contoh: Dompet Gopay / QRIS Mataram"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    error={!!formErrors.name}
                    hint={formErrors.name}
                  />
                </div>

                {/* Description */}
                <div>
                  <Label>Deskripsi Lengkap Cara Bayar <span className="text-error-500">*</span></Label>
                  <textarea
                    placeholder="Jelaskan instruksi bayar bagi pelanggan secara ringkas..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className={`w-full min-h-[70px] rounded-xl border appearance-none px-4 py-2.5 text-sm dark:bg-gray-850 dark:text-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 transition ${
                      formErrors.description ? "border-error-500 text-error-800" : "border-gray-300 dark:border-gray-700"
                    }`}
                  />
                  {formErrors.description && <p className="mt-1 text-xs text-error-500">{formErrors.description}</p>}
                </div>

                {/* Active Switch */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    id="modal-active"
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="h-4.5 w-4.5 rounded border-gray-300 text-brand-500 focus:ring-brand-500 cursor-pointer"
                  />
                  <Label htmlFor="modal-active" className="mb-0 cursor-pointer select-none">Aktifkan Metode Pembayaran</Label>
                </div>
              </div>

              {/* Controls Footer */}
              <div className="p-6 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2 bg-gray-50 dark:bg-gray-800/20 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-xl text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-850 transition cursor-pointer"
                >
                  Batal
                </button>
                <Button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-brand-500 text-white hover:bg-brand-600 transition active:scale-95"
                >
                  {isEditing ? "Simpan Perubahan" : "Tambah Metode"}
                </Button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
