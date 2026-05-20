"use client";

import React, { useEffect, useState } from "react";
import { dataService, AppSetting } from "@/utils/dataService";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";

export default function SettingsManagement() {
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("general");
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Input states mapping settings key
  const [appName, setAppName] = useState("Lombok Driver");
  const [appDescription, setAppDescription] = useState("");
  const [whatsappSupport, setWhatsappSupport] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [tiktokUrl, setTiktokUrl] = useState("");
  const [termsConditions, setTermsConditions] = useState("");
  const [appLogo, setAppLogo] = useState(""); // base64 or preset logo code

  // Predefined logo presets
  const logoPresets = [
    { code: "preset_green", icon: "🟢", label: "Lombok Emerald" },
    { code: "preset_blue", icon: "🔵", label: "Sasak Ocean" },
    { code: "preset_orange", icon: "🟠", label: "Rinjani Sunset" },
    { code: "preset_purple", icon: "🟣", label: "Gili Royal" },
  ];

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const data = await dataService.getAppSettings();
      setSettings(data);

      // Populate states
      const name = data.find(s => s.key === "app_name")?.value || "Lombok Driver";
      const desc = data.find(s => s.key === "app_description")?.value || "";
      const wa = data.find(s => s.key === "whatsapp_support")?.value || "";
      const ig = data.find(s => s.key === "instagram_url")?.value || "";
      const fb = data.find(s => s.key === "facebook_url")?.value || "";
      const tt = data.find(s => s.key === "tiktok_url")?.value || "";
      const tc = data.find(s => s.key === "terms_conditions")?.value || "";
      const logo = data.find(s => s.key === "app_logo")?.value || "preset_green";

      setAppName(name);
      setAppDescription(desc);
      setWhatsappSupport(wa);
      setInstagramUrl(ig);
      setFacebookUrl(fb);
      setTiktokUrl(tt);
      setTermsConditions(tc);
      setAppLogo(logo);

    } catch (e) {
      setErrorMsg("Gagal memuat konfigurasi aplikasi.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      alert("Ukuran file logo terlalu besar. Maksimal 1MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setAppLogo(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const payload: AppSetting[] = [
        { key: "app_name", value: appName, category: "general" },
        { key: "app_description", value: appDescription, category: "general" },
        { key: "whatsapp_support", value: whatsappSupport, category: "general" },
        { key: "instagram_url", value: instagramUrl, category: "social_media" },
        { key: "facebook_url", value: facebookUrl, category: "social_media" },
        { key: "tiktok_url", value: tiktokUrl, category: "social_media" },
        { key: "terms_conditions", value: termsConditions, category: "legal" },
        { key: "app_logo", value: appLogo, category: "general" },
      ];

      await dataService.saveAppSettings(payload);
      setSuccessMsg("Konfigurasi aplikasi berhasil diperbarui secara real-time di database!");
      setTimeout(() => setSuccessMsg(""), 3500);
    } catch (e) {
      setErrorMsg("Gagal memperbarui konfigurasi ke database.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl flex items-center gap-2">
          ⚙️ Pengaturan Aplikasi & Konfigurasi Global
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Ubah nama aplikasi, kelola preset skema warna, konfigurasi kontak WhatsApp CS resmi, serta tautan media sosial secara instan.
        </p>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 text-sm text-red-800 bg-red-50 dark:bg-red-950/20 dark:text-red-400 rounded-xl border border-red-200 dark:border-red-800 font-medium">
          ⚠️ {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-4 text-sm text-green-800 bg-green-50 dark:bg-green-950/20 dark:text-green-400 rounded-xl border border-green-200 dark:border-green-800 font-medium animate-pulse">
          ✓ {successMsg}
        </div>
      )}

      {/* MAIN LAYOUT: VERTICAL NAVIGATION LEFT, EXPANDED FORM RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: NAVIGATION SIDEBAR */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-3xl p-4 shadow-theme-xs space-y-1">
          <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 px-3 py-2 uppercase tracking-wider">Kategori Pengaturan</h3>
          
          <button
            onClick={() => setActiveTab("general")}
            className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold rounded-xl text-left transition ${
              activeTab === "general"
                ? "bg-brand-500 text-white shadow-md shadow-brand-500/10"
                : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800/40"
            }`}
          >
            <span className="text-base">🏷️</span>
            <span>Profil & Logo</span>
          </button>

          <button
            onClick={() => setActiveTab("contacts")}
            className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold rounded-xl text-left transition ${
              activeTab === "contacts"
                ? "bg-brand-500 text-white shadow-md shadow-brand-500/10"
                : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800/40"
            }`}
          >
            <span className="text-base">📞</span>
            <span>CS WhatsApp</span>
          </button>

          <button
            onClick={() => setActiveTab("social")}
            className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold rounded-xl text-left transition ${
              activeTab === "social"
                ? "bg-brand-500 text-white shadow-md shadow-brand-500/10"
                : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800/40"
            }`}
          >
            <span className="text-base">📱</span>
            <span>Sosial Media</span>
          </button>

          <button
            onClick={() => setActiveTab("legal")}
            className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold rounded-xl text-left transition ${
              activeTab === "legal"
                ? "bg-brand-500 text-white shadow-md shadow-brand-500/10"
                : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800/40"
            }`}
          >
            <span className="text-base">⚖️</span>
            <span>Syarat & Hukum</span>
          </button>
        </div>

        {/* RIGHT COLUMN: EXPANDED DETAILED SETTINGS CARD */}
        <div className="lg:col-span-9 bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-3xl shadow-theme-xs">
          
          <form onSubmit={handleSaveSettings} className="p-6 sm:p-8 space-y-6">
            
            {/* GENERAL TAB */}
            {activeTab === "general" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Branding & Logo Aplikasi</h3>
                  <p className="text-xs text-gray-500 mt-1">Konfigurasi nama resmi dan logo utama aplikasi Lombok Driver.</p>
                </div>

                <div className="h-px bg-gray-200 dark:bg-gray-800"></div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* App Name */}
                  <div className="space-y-1">
                    <Label>Nama Resmi Aplikasi <span className="text-red-500">*</span></Label>
                    <Input
                      placeholder="Masukkan nama resmi aplikasi (e.g. Lombok Ride)"
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      required
                    />
                  </div>

                  {/* App Logo Preset Selector */}
                  <div className="space-y-2">
                    <Label>Preset Pilihan Skema Warna</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {logoPresets.map(preset => (
                        <button
                          key={preset.code}
                          type="button"
                          onClick={() => setAppLogo(preset.code)}
                          className={`p-2 rounded-xl text-xs font-semibold border text-center transition flex items-center justify-center gap-2 ${
                            appLogo === preset.code
                              ? "border-brand-500 bg-brand-500/10 text-brand-600 dark:text-white"
                              : "border-gray-250 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 text-gray-500"
                          }`}
                        >
                          <span className="text-base">{preset.icon}</span>
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* App Description */}
                <div className="space-y-1">
                  <Label>Deskripsi Singkat Aplikasi <span className="text-red-500">*</span></Label>
                  <textarea
                    placeholder="Tulis ringkasan layanan aplikasi..."
                    value={appDescription}
                    onChange={(e) => setAppDescription(e.target.value)}
                    required
                    className="w-full min-h-[90px] rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none px-4 py-3 text-sm focus:border-brand-500 transition"
                  />
                </div>

                {/* Manual File Uploader */}
                <div className="space-y-2">
                  <Label>Unggah Logo Kustom Tambahan (PNG/JPG)</Label>
                  <div className="flex items-center gap-4">
                    <input
                      type="file"
                      accept="image/*"
                      id="logo-upload"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="logo-upload"
                      className="px-4 py-2.5 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 hover:border-brand-500 dark:hover:border-brand-500 text-xs font-bold text-gray-500 dark:text-gray-400 cursor-pointer transition flex items-center gap-2 bg-transparent"
                    >
                      📁 Pilih File Gambar Logo
                    </label>
                    
                    {appLogo.startsWith("data:image") && (
                      <div className="flex items-center gap-3">
                        <img src={appLogo} alt="Logo preview" className="w-10 h-10 rounded-full object-cover border border-gray-200 shadow-sm" />
                        <span className="text-xs text-gray-400">Terunggah (Base64)</span>
                        <button
                          type="button"
                          onClick={() => setAppLogo("preset_green")}
                          className="text-xs text-red-500 hover:underline font-semibold"
                        >
                          Hapus Logo
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* CONTACTS TAB */}
            {activeTab === "contacts" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Customer Service & Bantuan</h3>
                  <p className="text-xs text-gray-500 mt-1">Konfigurasi nomor kontak Whatsapp untuk pusat bantuan driver & pelanggan.</p>
                </div>

                <div className="h-px bg-gray-200 dark:bg-gray-800"></div>

                <div className="space-y-1">
                  <Label>Nomor WhatsApp Customer Service Resmi <span className="text-red-500">*</span></Label>
                  <Input
                    placeholder="Contoh: 628123456789 (Awali langsung dengan kode negara 62)"
                    value={whatsappSupport}
                    onChange={(e) => setWhatsappSupport(e.target.value.replace(/\D/g, ""))}
                    required
                  />
                  <div className="p-4 bg-blue-50 dark:bg-blue-950/10 border border-blue-100 dark:border-blue-900 rounded-xl mt-4 flex gap-2.5">
                    <span className="text-lg">💡</span>
                    <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                      Masukkan nomor kontak lengkap tanpa tanda plus (+), spasi, atau strip (-). Nomor ini akan langsung diintegrasikan sebagai rujukan tombol darurat / bantuan *Customer Service* di aplikasi pengguna.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SOCIAL MEDIA TAB */}
            {activeTab === "social" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Tautan Media Sosial</h3>
                  <p className="text-xs text-gray-500 mt-1">Kelola tautan media sosial resmi Lombok Driver untuk promosi dan branding.</p>
                </div>

                <div className="h-px bg-gray-200 dark:bg-gray-800"></div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Instagram URL */}
                  <div className="space-y-1">
                    <Label>Instagram Link</Label>
                    <Input
                      placeholder="https://instagram.com/akun"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                    />
                  </div>

                  {/* Facebook URL */}
                  <div className="space-y-1">
                    <Label>Facebook Page Link</Label>
                    <Input
                      placeholder="https://facebook.com/halaman"
                      value={facebookUrl}
                      onChange={(e) => setFacebookUrl(e.target.value)}
                    />
                  </div>

                  {/* TikTok URL */}
                  <div className="space-y-1">
                    <Label>TikTok Link</Label>
                    <Input
                      placeholder="https://tiktok.com/@akun"
                      value={tiktokUrl}
                      onChange={(e) => setTiktokUrl(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* LEGAL TERMS TAB */}
            {activeTab === "legal" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Syarat & Ketentuan Penggunaan (Legal)</h3>
                  <p className="text-xs text-gray-500 mt-1">Kelola draf kesepakatan hukum antara penyedia jasa, customer, dan mitra driver.</p>
                </div>

                <div className="h-px bg-gray-200 dark:bg-gray-800"></div>

                <div className="space-y-1">
                  <Label>Syarat & Ketentuan Hukum Penggunaan Aplikasi <span className="text-red-500">*</span></Label>
                  <textarea
                    placeholder="Tulis pasal syarat ketentuan bagi customer, driver, dan pihak aplikator..."
                    value={termsConditions}
                    onChange={(e) => setTermsConditions(e.target.value)}
                    required
                    className="w-full min-h-[220px] rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none px-4 py-3 text-xs leading-relaxed font-sans focus:border-brand-500 transition"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex justify-end">
              <Button
                type="submit"
                disabled={isSaving}
                className="px-6 py-3 text-sm font-semibold rounded-xl bg-brand-500 text-white hover:bg-brand-600 shadow-md flex items-center gap-2"
              >
                {isSaving ? "Menyimpan..." : "💾 Terapkan Konfigurasi"}
              </Button>
            </div>

          </form>

        </div>

      </div>

    </div>
  );
}
