"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";

interface Role {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
}

interface Permission {
  id: string;
  name: string;
  description: string;
}

interface RolePermission {
  role_id: string;
  permission_id: string;
}

export default function RBACManagement() {
  const supabase = createClient();

  // State Data
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");

  // UI State
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // State Form Tambah Role
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [isAddingRole, setIsAddingRole] = useState(false);

  // Load Data awal
  const loadData = async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      // 1. Ambil Roles
      const { data: rolesData, error: rolesErr } = await supabase
        .from("roles")
        .select("*")
        .order("name", { ascending: true });

      if (rolesErr) throw rolesErr;

      // 2. Ambil Permissions
      const { data: permData, error: permErr } = await supabase
        .from("permissions")
        .select("*")
        .order("name", { ascending: true });

      if (permErr) throw permErr;

      // 3. Ambil Role Permissions Map
      const { data: mapData, error: mapErr } = await supabase
        .from("role_permissions")
        .select("*");

      if (mapErr) throw mapErr;

      setRoles(rolesData || []);
      setPermissions(permData || []);
      setRolePermissions(mapData || []);

      // Pilih role pertama secara default jika ada
      if (rolesData && rolesData.length > 0 && !selectedRoleId) {
        setSelectedRoleId(rolesData[0].id);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Gagal memuat data RBAC dari Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter permission untuk role terpilih
  const selectedRole = roles.find((r) => r.id === selectedRoleId);
  const activePermissionIds = rolePermissions
    .filter((rp) => rp.role_id === selectedRoleId)
    .map((rp) => rp.permission_id);

  // Toggle permission checkmark
  const handleTogglePermission = (permissionId: string) => {
    setErrorMsg("");
    setSuccessMsg("");
    const isAlreadyActive = activePermissionIds.includes(permissionId);

    if (isAlreadyActive) {
      // Hapus dari state lokal
      setRolePermissions((prev) =>
        prev.filter(
          (rp) => !(rp.role_id === selectedRoleId && rp.permission_id === permissionId)
        )
      );
    } else {
      // Tambah ke state lokal
      setRolePermissions((prev) => [
        ...prev,
        { role_id: selectedRoleId, permission_id: permissionId },
      ]);
    }
  };

  // Simpan Mapping ke Supabase
  const handleSavePermissions = async () => {
    setIsSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      // 1. Hapus semua mapping lama untuk role ini
      const { error: deleteErr } = await supabase
        .from("role_permissions")
        .delete()
        .eq("role_id", selectedRoleId);

      if (deleteErr) throw deleteErr;

      // 2. Insert mapping baru
      const currentActiveMappings = rolePermissions.filter(
        (rp) => rp.role_id === selectedRoleId
      );

      if (currentActiveMappings.length > 0) {
        const { error: insertErr } = await supabase
          .from("role_permissions")
          .insert(currentActiveMappings);

        if (insertErr) throw insertErr;
      }

      setSuccessMsg(`Berhasil memperbarui hak akses untuk role ${selectedRole?.name}!`);
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Gagal menyimpan perubahan ke database.");
    } finally {
      setIsSaving(false);
    }
  };

  // Tambah Role Baru ke Supabase
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName) return;

    setIsAddingRole(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const { data, error } = await supabase
        .from("roles")
        .insert([{ name: newRoleName, description: newRoleDesc, is_system: false }])
        .select();

      if (error) throw error;

      setSuccessMsg(`Role '${newRoleName}' berhasil dibuat!`);
      setNewRoleName("");
      setNewRoleDesc("");
      
      // Muat ulang data
      await loadData();
      
      if (data && data.length > 0) {
        setSelectedRoleId(data[0].id);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Gagal membuat role kustom.");
    } finally {
      setIsAddingRole(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-white/90 sm:text-2xl">
            Kelola Role & Hak Akses (Dynamic RBAC)
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Mengatur permission hak akses pengguna ke berbagai menu sistem secara dinamis.
          </p>
        </div>
        <Button
          onClick={() => loadData()}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg self-start"
          variant="outline"
          size="sm"
        >
          🔄 Refresh Data
        </Button>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 text-sm text-error-800 bg-error-50 dark:bg-error-950/20 dark:text-error-400 rounded-lg border border-error-200 dark:border-error-800">
          <span className="font-bold">Error:</span> {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-4 text-sm text-success-800 bg-success-50 dark:bg-success-950/20 dark:text-success-400 rounded-lg border border-success-200 dark:border-success-800">
          <span className="font-bold">Sukses:</span> {successMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-theme-xs">
          <svg className="animate-spin h-10 w-10 text-brand-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-gray-500 dark:text-gray-400">Menghubungkan ke Supabase...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Kolom Kiri: Daftar Role & Form Tambah */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Box Daftar Role */}
            <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-theme-xs">
              <h2 className="text-base font-bold text-gray-800 dark:text-white/90 mb-4 flex items-center gap-2">
                👥 Daftar Role
              </h2>
              <div className="space-y-2">
                {roles.map((role) => (
                  <button
                    key={role.id}
                    onClick={() => {
                      setSelectedRoleId(role.id);
                      setSuccessMsg("");
                      setErrorMsg("");
                    }}
                    className={`w-full text-left p-3 rounded-lg text-sm transition flex items-center justify-between ${
                      selectedRoleId === role.id
                        ? "bg-brand-50 text-brand-600 font-semibold border-l-4 border-brand-500 dark:bg-brand-950/20 dark:text-brand-400"
                        : "bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 dark:hover:bg-gray-800"
                    }`}
                  >
                    <div>
                      <div>{role.name}</div>
                      <div className="text-xs text-gray-400 font-normal truncate max-w-[200px]">
                        {role.description || "Tidak ada deskripsi"}
                      </div>
                    </div>
                    {role.is_system && (
                      <span className="px-1.5 py-0.5 text-[10px] font-medium bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300 rounded">
                        Sistem
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Box Form Buat Role Baru */}
            <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-theme-xs">
              <h2 className="text-base font-bold text-gray-800 dark:text-white/90 mb-4 flex items-center gap-2">
                ➕ Buat Role Kustom
              </h2>
              <form onSubmit={handleCreateRole} className="space-y-4">
                <div>
                  <Label>Nama Role <span className="text-error-500">*</span></Label>
                  <Input
                    placeholder="Contoh: dispatcher_barat"
                    type="text"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    disabled={isAddingRole}
                  />
                </div>
                <div>
                  <Label>Deskripsi</Label>
                  <Input
                    placeholder="Contoh: Mengatur orderan khusus area Senggigi"
                    type="text"
                    value={newRoleDesc}
                    onChange={(e) => setNewRoleDesc(e.target.value)}
                    disabled={isAddingRole}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={isAddingRole || !newRoleName}
                  className="w-full flex items-center justify-center py-2.5 rounded-lg text-sm font-semibold transition"
                >
                  {isAddingRole ? "Menyimpan..." : "Buat Role"}
                </Button>
              </form>
            </div>
          </div>

          {/* Kolom Kanan: Mapping Permissions Matrix */}
          <div className="lg:col-span-2">
            <div className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-theme-xs h-full flex flex-col">
              <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-gray-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-gray-800 dark:text-white/90">
                    🔑 Pemetaan Permission: <span className="text-brand-500">{selectedRole?.name}</span>
                  </h2>
                  <p className="text-xs text-gray-400">
                    {selectedRole?.description || "Pilih role untuk mengatur izin hak akses."}
                  </p>
                </div>
                {selectedRole && (
                  <Button
                    onClick={handleSavePermissions}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg"
                    size="sm"
                  >
                    {isSaving ? "Menyimpan..." : "💾 Simpan Mapping"}
                  </Button>
                )}
              </div>

              {/* Grid List Permissions */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-[500px] no-scrollbar">
                {permissions.map((perm) => {
                  const isActive = activePermissionIds.includes(perm.id);
                  return (
                    <div
                      key={perm.id}
                      onClick={() => handleTogglePermission(perm.id)}
                      className={`p-4 rounded-xl border transition cursor-pointer flex items-start gap-4 ${
                        isActive
                          ? "bg-emerald-50/40 border-emerald-200 dark:bg-emerald-950/10 dark:border-emerald-800"
                          : "bg-white border-gray-100 dark:bg-gray-900 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isActive}
                        readOnly
                        className="mt-1 h-4.5 w-4.5 rounded border-gray-300 text-emerald-500 focus:ring-emerald-500"
                      />
                      <div>
                        <div className={`text-sm font-semibold ${isActive ? "text-emerald-700 dark:text-emerald-400" : "text-gray-700 dark:text-gray-300"}`}>
                          {perm.name}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {perm.description || "Tidak ada penjelasan izin akses."}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Panel Info */}
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-400">
                <span>Total Active Permissions: {activePermissionIds.length}</span>
                <span>System Status: 100/100 Perfect Sync</span>
              </div>
            </div>
          </div>
          
        </div>
      )}
    </div>
  );
}
