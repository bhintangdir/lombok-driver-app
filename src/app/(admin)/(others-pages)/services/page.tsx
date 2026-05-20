"use client";

import React, { useEffect, useState } from "react";
import { dataService, Service } from "@/utils/dataService";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import PriceInput from "@/components/form/input/PriceInput";
import Label from "@/components/form/Label";
import { 
  Briefcase, 
  Plus, 
  Edit, 
  Trash2, 
  Bike, 
  Car, 
  Package, 
  ShoppingCart, 
  CheckCircle2, 
  XCircle, 
  RefreshCw,
  Search,
  X,
  TrendingUp,
  Tag
} from "lucide-react";

export default function ServicesManagement() {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const initialFormState: Omit<Service, "id"> = {
    code: "",
    name: "",
    description: "",
    base_fare: 0,
    per_km_fare: 0,
    is_active: true,
  };
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [fareType, setFareType] = useState<"dynamic" | "flat">("dynamic");

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const data = await dataService.getServices();
      setServices(data);
    } catch (e) {
      setErrorMsg("Gagal memuat layanan.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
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

  const handleToggleActive = async (service: Service) => {
    try {
      const updated: Service = {
        ...service,
        is_active: !service.is_active,
      };
      await dataService.saveService(updated);
      setServices(prev => prev.map(s => s.id === service.id ? updated : s));
      triggerToast(`Status layanan '${service.name}' berhasil diperbarui!`);
    } catch (e) {
      triggerToast("Gagal memperbarui status layanan.", "error");
    }
  };

  const handleOpenAddModal = () => {
    setFormData(initialFormState);
    setFareType("dynamic");
    setFormErrors({});
    setIsEditing(false);
    setSelectedServiceId(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (service: Service) => {
    setFormData({
      code: service.code,
      name: service.name,
      description: service.description,
      base_fare: service.base_fare,
      per_km_fare: service.per_km_fare,
      is_active: service.is_active,
    });
    setFareType(service.per_km_fare === 0 ? "flat" : "dynamic");
    setFormErrors({});
    setIsEditing(true);
    setSelectedServiceId(service.id);
    setIsModalOpen(true);
  };

  const handleDeleteService = async (service: Service) => {
    if (confirm(`Apakah Anda yakin ingin menghapus layanan ${service.name}?`)) {
      try {
        await dataService.deleteService(service.id);
        setServices(prev => prev.filter(s => s.id !== service.id));
        triggerToast(`Layanan ${service.name} berhasil dihapus.`);
      } catch (e) {
        triggerToast("Gagal menghapus layanan.", "error");
      }
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate
    const errors: Record<string, string> = {};
    if (!formData.code.trim()) errors.code = "Kode layanan wajib diisi";
    if (!formData.name.trim()) errors.name = "Nama layanan wajib diisi";
    if (!formData.description.trim()) errors.description = "Deskripsi layanan wajib diisi";
    if (formData.base_fare < 0) errors.base_fare = "Tarif dasar/flat tidak boleh negatif";
    if (fareType === "dynamic" && formData.per_km_fare < 0) errors.per_km_fare = "Tarif per km tidak boleh negatif";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      const payload: Service = {
        ...formData,
        per_km_fare: fareType === "flat" ? 0 : formData.per_km_fare,
        id: selectedServiceId || "", // will be generated if empty
      };

      const saved = await dataService.saveService(payload);
      
      if (isEditing) {
        setServices(prev => prev.map(s => s.id === saved.id ? saved : s));
        triggerToast(`Layanan '${saved.name}' berhasil diperbarui!`);
      } else {
        setServices(prev => [...prev, saved]);
        triggerToast(`Layanan baru '${saved.name}' berhasil ditambahkan!`);
      }

      setIsModalOpen(false);
    } catch (e) {
      triggerToast("Gagal menyimpan data layanan.", "error");
    }
  };

  const getServiceIcon = (code: string) => {
    switch (code) {
      case "ride":
        return <Bike className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />;
      case "car":
        return <Car className="w-5 h-5 text-blue-500 dark:text-blue-400" />;
      case "delivery":
        return <Package className="w-5 h-5 text-purple-500 dark:text-purple-400" />;
      case "shopping":
        return <ShoppingCart className="w-5 h-5 text-amber-500 dark:text-amber-400" />;
      default:
        return <Briefcase className="w-5 h-5 text-gray-500 dark:text-gray-400" />;
    }
  };

  const filteredServices = services.filter(service => 
    service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white sm:text-3xl flex items-center gap-2">
            <Briefcase className="w-8 h-8 text-brand-500" /> Kelola Layanan & Struktur Tarif
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Atur tarif dasar awal, biaya per kilometer, serta status aktivasi setiap jenis ojek operasional.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-brand-500 text-white hover:bg-brand-600 shadow-md transition active:scale-95 cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Layanan Baru</span>
        </button>
      </div>

      {/* Quick Info Bar */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider block">Total Layanan</span>
          <span className="text-xl font-semibold text-gray-900 dark:text-white mt-1 block">{services.length}</span>
        </div>
        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider block">Layanan Aktif</span>
          <span className="text-xl font-semibold text-emerald-500 mt-1 block">
            {services.filter(s => s.is_active).length}
          </span>
        </div>
        <div className="p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-theme-xs col-span-2 md:col-span-1">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider block">Layanan Non-Aktif</span>
          <span className="text-xl font-semibold text-rose-500 mt-1 block">
            {services.filter(s => !s.is_active).length}
          </span>
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-450 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-slide-down">
          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-400 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-slide-down">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter / Search Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari layanan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-11 w-full pl-9 pr-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm outline-none focus:border-brand-500 dark:text-white"
          />
        </div>
        <button
          onClick={fetchServices}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-250 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* SERVICES TABLE */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-theme-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 space-y-3">
            <RefreshCw className="animate-spin h-8 w-8 text-brand-500" />
            <span className="text-gray-400 text-sm">Memuat struktur tarif...</span>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-16 text-center text-gray-400 space-y-2">
            <Briefcase className="w-12 h-12 mx-auto text-gray-350 dark:text-gray-700" />
            <p className="text-sm font-semibold">Tidak ada data layanan yang sesuai.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/40 text-gray-400 font-semibold border-b border-gray-200 dark:border-gray-800 tracking-wider text-[10px]">
                  <th className="px-6 py-4">Layanan</th>
                  <th className="px-6 py-4">Kode</th>
                  <th className="px-6 py-4">Deskripsi</th>
                  <th className="px-6 py-4">Tarif Dasar</th>
                  <th className="px-6 py-4">Tarif / Km</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-semibold text-gray-700 dark:text-gray-300">
                {filteredServices.map((service) => (
                  <tr key={service.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition">
                    <td className="px-6 py-4">
                      <span className="font-semibold text-sm text-gray-900 dark:text-white block">{service.name}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 text-[10px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-lg tracking-wider">
                        {service.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <p className="text-gray-450 dark:text-gray-400 truncate leading-relaxed" title={service.description}>
                        {service.description}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">
                      Rp {service.base_fare.toLocaleString("id-ID")}
                      {service.per_km_fare === 0 && (
                        <span className="text-[10px] text-emerald-500 font-semibold ml-1 bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded">
                          Flat
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">
                      {service.per_km_fare === 0 ? (
                        <span className="text-[10px] text-gray-400 font-semibold italic">
                          Bebas Jarak
                        </span>
                      ) : (
                        `Rp ${service.per_km_fare.toLocaleString("id-ID")} / Km`
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(service)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-500/20 ${
                            service.is_active ? "bg-brand-500" : "bg-gray-200 dark:bg-gray-700"
                          }`}
                          title={service.is_active ? "Layanan Aktif - Klik untuk non-aktifkan" : "Layanan Non-Aktif - Klik untuk aktifkan"}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                              service.is_active ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEditModal(service)}
                          title="Edit Layanan & Tarif"
                          className="p-2 text-gray-400 hover:text-brand-500 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteService(service)}
                          title="Hapus Layanan"
                          className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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
          ADD / EDIT SERVICE POPUP MODAL
          ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-zoom-in max-h-[90vh] flex flex-col">
            
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/30 shrink-0">
              <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center gap-1.5">
                <Briefcase className="w-5 h-5 text-brand-500" />
                <span>{isEditing ? "Edit Layanan & Tarif" : "Tambah Layanan Baru"}</span>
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
                  <Label>Kode Unik Layanan <span className="text-error-500">*</span></Label>
                  <Input
                    type="text"
                    placeholder="e.g. ride, car, delivery, food"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                    disabled={isEditing}
                    error={!!formErrors.code}
                    hint={formErrors.code || "Kode unik teknis internal. Tidak dapat diubah setelah disimpan."}
                  />
                </div>

                {/* Name */}
                <div>
                  <Label>Nama Layanan <span className="text-error-500">*</span></Label>
                  <Input
                    type="text"
                    placeholder="e.g. Ojek Motor, Mobil Komuter"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    error={!!formErrors.name}
                    hint={formErrors.name}
                  />
                </div>

                {/* Description */}
                <div>
                  <Label>Deskripsi Layanan <span className="text-error-500">*</span></Label>
                  <textarea
                    placeholder="Jelaskan jenis layanan ojek ini secara ringkas..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className={`w-full min-h-[70px] rounded-xl border appearance-none px-4 py-2.5 text-sm dark:bg-gray-850 dark:text-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 transition ${
                      formErrors.description ? "border-error-500 text-error-800" : "border-gray-300 dark:border-gray-700"
                    }`}
                  />
                  {formErrors.description && <p className="mt-1 text-xs text-error-500">{formErrors.description}</p>}
                </div>

                {/* Skema Tarif */}
                <div>
                  <Label>Skema Tarif Layanan</Label>
                  <div className="grid grid-cols-2 gap-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setFareType("dynamic")}
                      className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer select-none flex items-center justify-center gap-1.5 ${
                        fareType === "dynamic"
                          ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                      }`}
                    >
                      <TrendingUp className="w-4 h-4 text-brand-500" />
                      <span>Dinamis (Per Km)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFareType("flat")}
                      className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer select-none flex items-center justify-center gap-1.5 ${
                        fareType === "flat"
                          ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                      }`}
                    >
                      <Tag className="w-4 h-4 text-brand-500" />
                      <span>Flat (Tetap)</span>
                    </button>
                  </div>
                </div>

                {fareType === "dynamic" ? (
                  <div className="grid grid-cols-2 gap-4">
                    {/* Base Fare */}
                    <div>
                      <PriceInput
                        label="Tarif Dasar Awal (Rp) *"
                        placeholder="5.000"
                        value={formData.base_fare}
                        onChange={(val) => setFormData({ ...formData, base_fare: val })}
                        error={!!formErrors.base_fare}
                        hint={formErrors.base_fare}
                      />
                    </div>
                    {/* Per Km Fare */}
                    <div>
                      <PriceInput
                        label="Tarif per Km (Rp) *"
                        placeholder="2.000"
                        value={formData.per_km_fare}
                        onChange={(val) => setFormData({ ...formData, per_km_fare: val })}
                        error={!!formErrors.per_km_fare}
                        hint={formErrors.per_km_fare}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Flat Fare */}
                    <PriceInput
                      label="Tarif Flat / Tetap (Rp) *"
                      placeholder="15.000"
                      value={formData.base_fare}
                      onChange={(val) => setFormData({ ...formData, base_fare: val })}
                      error={!!formErrors.base_fare}
                      hint={formErrors.base_fare || "Layanan ini menggunakan biaya flat bebas jarak."}
                    />
                  </div>
                )}

                {/* Active status */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    id="modal-active"
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="h-4.5 w-4.5 rounded border-gray-300 text-brand-500 focus:ring-brand-500 cursor-pointer"
                  />
                  <Label htmlFor="modal-active" className="mb-0 cursor-pointer select-none">Aktifkan Layanan Operasional</Label>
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
                  {isEditing ? "Simpan Perubahan" : "Tambah Layanan"}
                </Button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
