"use client";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import Link from "next/link";
import React, { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";

export default function SignUpForm() {
  const router = useRouter();
  const supabase = createClient();

  const [fname, setFname] = useState("");
  const [lname, setLname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  // State Keamanan & UI
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    if (!fname || !lname || !email || !password) {
      setErrorMsg("Seluruh kolom bertanda bintang wajib diisi.");
      setIsLoading(false);
      return;
    }

    if (!isChecked) {
      setErrorMsg("Anda harus menyetujui Syarat dan Ketentuan Layanan.");
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: `${fname} ${lname}`.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || "Gagal mendaftar. Silakan coba kembali.");
      } else {
        // Cek apakah pendaftaran membutuhkan konfirmasi email atau langsung masuk
        if (data?.session) {
          setSuccessMsg("Pendaftaran berhasil! Mengalihkan ke dashboard...");
          setTimeout(() => {
            router.push("/");
            router.refresh();
          }, 1500);
        } else {
          setSuccessMsg("Pendaftaran berhasil! Silakan periksa kotak masuk email Anda untuk melakukan verifikasi.");
          // Reset form
          setFname("");
          setLname("");
          setEmail("");
          setPassword("");
          setIsChecked(false);
        }
      }
    } catch (err: any) {
      setErrorMsg("Terjadi kesalahan sistem. Silakan coba beberapa saat lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full overflow-y-auto no-scrollbar">
      <div className="w-full max-w-md sm:pt-10 mx-auto mb-5">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Kembali ke dashboard
        </Link>
      </div>
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Daftar Akun Baru (Sign Up)
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Buat akun Anda untuk mulai menggunakan layanan Lombok Driver.
            </p>
          </div>
          <div>
            {/* Alert Error */}
            {errorMsg && (
              <div className="p-4 mb-4 text-sm text-error-800 bg-error-50 dark:bg-error-950/30 dark:text-error-400 rounded-lg border border-error-200 dark:border-error-800 transition-all duration-300">
                <span className="font-semibold">Perhatian:</span> {errorMsg}
              </div>
            )}

            {/* Alert Sukses */}
            {successMsg && (
              <div className="p-4 mb-4 text-sm text-success-800 bg-success-50 dark:bg-success-950/30 dark:text-success-400 rounded-lg border border-success-200 dark:border-success-800 transition-all duration-300">
                <span className="font-semibold">Sukses:</span> {successMsg}
              </div>
            )}

            <form onSubmit={handleSignUp}>
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* <!-- First Name --> */}
                  <div className="sm:col-span-1">
                    <Label>
                      Nama Depan<span className="text-error-500">*</span>
                    </Label>
                    <Input
                      type="text"
                      id="fname"
                      name="fname"
                      placeholder="Nama Depan"
                      value={fname}
                      onChange={(e) => setFname(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                  {/* <!-- Last Name --> */}
                  <div className="sm:col-span-1">
                    <Label>
                      Nama Belakang<span className="text-error-500">*</span>
                    </Label>
                    <Input
                      type="text"
                      id="lname"
                      name="lname"
                      placeholder="Nama Belakang"
                      value={lname}
                      onChange={(e) => setLname(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                {/* <!-- Email --> */}
                <div>
                  <Label>
                    Email<span className="text-error-500">*</span>
                  </Label>
                  <Input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                {/* <!-- Password --> */}
                <div>
                  <Label>
                    Password<span className="text-error-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      placeholder="Masukkan password Anda"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                    >
                      {showPassword ? (
                        <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                      ) : (
                        <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                      )}
                    </span>
                  </div>
                </div>
                {/* <!-- Checkbox --> */}
                <div className="flex items-center gap-3">
                  <Checkbox
                    className="w-5 h-5"
                    checked={isChecked}
                    onChange={setIsChecked}
                  />
                  <p className="inline-block font-normal text-gray-500 dark:text-gray-400 text-sm">
                    Saya menyetujui {" "}
                    <span className="text-gray-800 dark:text-white/90 font-semibold cursor-pointer">
                      Syarat dan Ketentuan,
                    </span>{" "}
                    serta {" "}
                    <span className="text-gray-800 dark:text-white font-semibold cursor-pointer">
                      Kebijakan Privasi
                    </span>{" "}
                    Lombok Driver.
                  </p>
                </div>
                {/* <!-- Button --> */}
                <div>
                  <button 
                    type="submit"
                    disabled={isLoading}
                    className="flex items-center justify-center w-full px-4 py-3 text-sm font-semibold text-white transition rounded-lg bg-brand-500 shadow-theme-xs hover:bg-brand-600 cursor-pointer disabled:opacity-50"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Memproses Pendaftaran...
                      </div>
                    ) : (
                      "Sign Up"
                    )}
                  </button>
                </div>
              </div>
            </form>

            <div className="mt-5">
              <p className="text-sm font-normal text-center text-gray-700 dark:text-gray-400 sm:text-start">
                Sudah memiliki akun? {" "}
                <Link
                  href="/signin"
                  className="text-brand-500 hover:text-brand-600 dark:text-brand-400 font-semibold"
                >
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
