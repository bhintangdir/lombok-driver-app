"use client"

import React, { useEffect, useState } from "react"
import { dbGetCurrentUserProfile, dbUpdateCurrentUserProfile, UserProfile } from "@/actions/profileActions"
import { useModal } from "@/hooks/useModal"
import { Modal } from "@/components/ui/modal"
import Button from "@/components/ui/button/Button"
import Input from "@/components/form/input/InputField"
import Label from "@/components/form/Label"
import Image from "next/image"

export default function Profile() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const { isOpen, openModal, closeModal } = useModal()

  // Form states
  const [formData, setFormData] = useState({
    full_name: "",
    phone_number: "",
    nik: "",
    birth_date: "",
    gender: "Laki-laki",
    address: "",
    avatar_url: ""
  })

  // Load profile from database on mount
  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await dbGetCurrentUserProfile()
        if (data) {
          setProfile(data)
          setFormData({
            full_name: data.full_name || "",
            phone_number: data.phone_number || "",
            nik: data.nik || "",
            birth_date: data.birth_date || "",
            gender: data.gender || "Laki-laki",
            address: data.address || "",
            avatar_url: data.avatar_url || ""
          })
        }
      } catch (err) {
        console.error("Failed to load profile from database:", err)
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    // Basic NIK Validation (16 digit constraint)
    if (formData.nik && formData.nik.length !== 16) {
      setMessage({ type: "error", text: "NIK harus berjumlah tepat 16 digit sesuai ketentuan KTP." })
      setSaving(false)
      return
    }

    try {
      const updated = await dbUpdateCurrentUserProfile(formData)
      setProfile(updated)
      setMessage({ type: "success", text: "Profil berhasil diperbarui dengan aman di database!" })
      closeModal()
      
      // Auto fade message after 4s
      setTimeout(() => {
        setMessage(null)
      }, 4000)
    } catch (err: any) {
      console.error("Failed to update profile:", err)
      setMessage({ type: "error", text: err.message || "Gagal memperbarui profil. Silakan coba lagi." })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
      </div>
    )
  }

  // Fallback if no user profile is loaded or Supabase is offline
  if (!profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/30 dark:bg-red-950/20">
        <h4 className="mb-2 text-lg font-semibold text-red-800 dark:text-red-400">Koneksi Sesi Gagal</h4>
        <p className="text-sm text-red-600 dark:text-red-500">
          Tidak dapat memuat sesi pengguna. Pastikan Anda telah masuk (login) ke aplikasi dengan benar.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {message && (
        <div
          className={`flex items-center gap-3 rounded-xl border p-4 text-sm shadow-sm transition-all duration-300 ${
            message.type === "success"
              ? "border-green-200 bg-green-50 text-green-800 dark:border-green-900/30 dark:bg-green-950/20 dark:text-green-400"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400"
          }`}
        >
          <span>{message.type === "success" ? "✓" : "⚠️"}</span>
          <p className="font-medium">{message.text}</p>
        </div>
      )}

      {/* Main Glassmorphic Profile Card */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
        {/* Banner Cover with Soft Gradient */}
        <div className="h-32 w-full bg-gradient-to-r from-brand-500 to-brand-600 dark:from-brand-600 dark:to-brand-800"></div>

        <div className="px-6 pb-6 lg:px-8">
          <div className="relative -mt-16 mb-6 flex flex-col items-center gap-5 sm:flex-row sm:items-end">
            {/* Avatar Circle */}
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-white bg-gray-100 shadow-md dark:border-gray-900 dark:bg-gray-800">
              <Image
                width={128}
                height={128}
                src={profile.avatar_url || "/images/user/owner.jpg"}
                alt="Foto Profil"
                className="h-full w-full object-cover"
              />
            </div>

            {/* Title / Info */}
            <div className="grow text-center sm:text-left">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                {profile.full_name}
              </h3>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                {profile.email}
              </p>
            </div>

            {/* Edit Button */}
            <div className="flex items-center">
              <button
                onClick={openModal}
                className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 active:scale-95 transition-all duration-200"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" clipRule="evenodd" d="M15.0911 2.78206C14.2125 1.90338 12.7878 1.90338 11.9092 2.78206L4.57524 10.116C4.26682 10.4244 4.0547 10.8158 3.96468 11.2426L3.31231 14.3352C3.25997 14.5833 3.33653 14.841 3.51583 15.0203C3.69512 15.1996 3.95286 15.2761 4.20096 15.2238L7.29355 14.5714C7.72031 14.4814 8.11172 14.2693 8.42013 13.9609L15.7541 6.62695C16.6327 5.74827 16.6327 4.32365 15.7541 3.44497L15.0911 2.78206ZM12.9698 3.84272C13.2627 3.54982 13.7376 3.54982 14.0305 3.84272L14.6934 4.50563C14.9863 4.79852 14.9863 5.2734 14.6934 5.56629L14.044 6.21573L12.3204 4.49215L12.9698 3.84272ZM11.2597 5.55281L5.6359 11.1766C5.53309 11.2794 5.46238 11.4099 5.43238 11.5522L5.01758 13.5185L6.98394 13.1037C7.1262 13.0737 7.25666 13.003 7.35947 12.9002L12.9833 7.27639L11.2597 5.55281Z"/>
                </svg>
                Ubah Profil
              </button>
            </div>
          </div>

          <hr className="my-6 border-gray-100 dark:border-gray-800" />

          {/* Grid Information */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Full Name */}
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Nama Lengkap</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{profile.full_name}</p>
            </div>

            {/* Email */}
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Alamat Email</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{profile.email}</p>
            </div>

            {/* Phone Number */}
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">No. Telepon / WhatsApp</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{profile.phone_number || "—"}</p>
            </div>

            {/* NIK KTP */}
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Nomor Induk Kependudukan (NIK)</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{profile.nik || "—"}</p>
            </div>

            {/* Gender */}
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Jenis Kelamin</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{profile.gender || "—"}</p>
            </div>

            {/* Birth Date */}
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Tanggal Lahir</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{profile.birth_date || "—"}</p>
            </div>

            {/* Address */}
            <div className="col-span-1 rounded-2xl border border-gray-100 bg-gray-50/50 p-5 sm:col-span-2 lg:col-span-3 dark:border-gray-800/60 dark:bg-gray-850/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Alamat Tempat Tinggal</p>
              <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white whitespace-pre-wrap">{profile.address || "—"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal isOpen={isOpen} onClose={closeModal} className="max-w-[700px] m-4">
        <div className="no-scrollbar relative w-full rounded-3xl bg-white p-6 dark:bg-gray-900 lg:p-10">
          <div className="pr-10 mb-6">
            <h4 className="text-2xl font-bold text-gray-950 dark:text-white">
              Edit Informasi Profil Anda
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Perbarui rincian KTP dan identitas pribadi Anda dengan aman di database.
            </p>
          </div>

          <form onSubmit={handleSave} className="flex flex-col space-y-6">
            <div className="custom-scrollbar max-h-[400px] overflow-y-auto pr-1 space-y-5">
              
              {/* Full Name */}
              <div>
                <Label>Nama Lengkap (Sesuai KTP)</Label>
                <Input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="Masukkan nama lengkap"
                  required
                />
              </div>

              {/* NIK (16 Digits) */}
              <div>
                <Label>NIK KTP (16 Digit)</Label>
                <Input
                  type="text"
                  maxLength={16}
                  value={formData.nik}
                  onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, "") })}
                  placeholder="Contoh: 5201xxxxxxxxxxxx"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Phone Number */}
                <div>
                  <Label>No. Telepon / WhatsApp</Label>
                  <Input
                    type="text"
                    value={formData.phone_number}
                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    placeholder="Contoh: +6281xxxxxxxx"
                  />
                </div>

                {/* Birth Date */}
                <div>
                  <Label>Tanggal Lahir</Label>
                  <Input
                    type="date"
                    value={formData.birth_date}
                    onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Gender (Select Dropdown style) */}
                <div>
                  <Label>Jenis Kelamin</Label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 focus:border-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                {/* Avatar URL (Optional text edit) */}
                <div>
                  <Label>URL Avatar / Foto (Opsional)</Label>
                  <Input
                    type="text"
                    value={formData.avatar_url}
                    onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <Label>Alamat Lengkap</Label>
                <textarea
                  rows={3}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Masukkan alamat tempat tinggal lengkap Anda"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 focus:border-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>

            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={closeModal}>
                Batal
              </Button>
              <Button size="sm" type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  )
}
