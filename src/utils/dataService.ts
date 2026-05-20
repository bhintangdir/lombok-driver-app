import { createClient } from "@/utils/supabase/client";
import {
  dbGetDrivers,
  dbSaveDriver,
  dbDeleteDriver,
  dbUpdateDriverStatus,
  dbAdjustDriverBalance,
  dbGetServices,
  dbSaveService,
  dbDeleteService,
  dbGetPaymentMethods,
  dbSavePaymentMethod,
  dbTogglePaymentMethod,
  dbGetAppSettings,
  dbSaveAppSettings,
  dbGetOrders,
  dbSaveOrder,
  dbDeleteOrder,
  dbUpdateOrderStatus,
  dbGetDriverMutations,
  dbCreateDriverMutation,
  dbGetWithdrawalRequests,
  dbCreateWithdrawalRequest,
  dbApproveWithdrawalRequest,
  dbRejectWithdrawalRequest
} from "@/actions/adminActions";


export interface Driver {
  id: string;
  profile_id?: string | null;
  name: string;
  phone_number: string;
  nik: string;
  birth_date: string;
  address: string;
  sim_number: string;
  sim_type: string;
  sim_expiry_date: string;
  license_plate: string;
  vehicle_type: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_year: number;
  vehicle_color: string;
  vehicle_engine_number: string;
  vehicle_chassis_number: string;
  vehicle_registration_number: string;
  status: "active" | "inactive" | "suspended";
  is_available: boolean;
  balance: number;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id: string;
  code: string;
  name: string;
  description: string;
  base_fare: number;
  per_km_fare: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentMethod {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AppSetting {
  key: string;
  value: string;
  category: string;
  description?: string;
  updated_at?: string;
}

export interface Order {
  id: string;
  customer_id?: string | null;
  driver_id?: string | null;
  pickup_address: string;
  pickup_lat?: number | null;
  pickup_lng?: number | null;
  pickup_map_link?: string | null;
  destination_address: string;
  destination_lat?: number | null;
  destination_lng?: number | null;
  destination_map_link?: string | null;
  distance_km?: number | null;
  fare?: number | null;
  service_id: string;
  payment_method_id: string;
  payment_status: string;
  item_description?: string | null;
  shopping_notes?: string | null;
  estimated_goods_price?: number | null;
  notes?: string | null;
  status: "pending" | "assigned" | "picked_up" | "en_route" | "completed" | "cancelled";
  assigned_by?: string | null;
  assigned_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DriverMutation {
  id: string;
  driver_id: string;
  amount: number;
  type: "credit" | "debit";
  category: "order_revenue" | "reimbursement" | "commission" | "withdraw" | "adjustment";
  reference_id?: string;
  notes: string;
  created_at: string;
}

export interface WithdrawalRequest {
  id: string;
  driver_id: string;
  amount: number;
  bank_name: string;
  account_number: string;
  account_name: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  processed_at?: string | null;
  processed_by?: string | null;
}


// Check if Supabase has real credentials
export const isSupabaseConfigured = (): boolean => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !!(url && !url.includes("your-project-id") && key && key !== "your-supabase-anon-key");
};

// Seed Data
const defaultDrivers: Driver[] = [
  {
    id: "d1b82f6e-7164-4bf8-a006-a81d1c312781",
    name: "Ahmad Dahlan",
    phone_number: "081234567890",
    nik: "5201020304050001",
    birth_date: "1992-08-14",
    address: "Jl. Raya Senggigi No. 12, Batu Layar, Lombok Barat",
    sim_number: "920812345678",
    sim_type: "C",
    sim_expiry_date: "2030-08-14",
    license_plate: "DR 1234 AA",
    vehicle_type: "motorcycle",
    vehicle_brand: "Honda",
    vehicle_model: "Vario 150",
    vehicle_year: 2021,
    vehicle_color: "Hitam Matte",
    vehicle_engine_number: "JF81E-1234567",
    vehicle_chassis_number: "MH1JF81KK123456",
    vehicle_registration_number: "STNK-882910",
    status: "active",
    is_available: true,
    balance: 150000,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "d2b82f6e-7164-4bf8-a006-a81d1c312782",
    name: "Made Wirawan",
    phone_number: "087654321098",
    nik: "5201020304050002",
    birth_date: "1988-11-23",
    address: "Jl. Cakranegara No. 45, Mataram, Nusa Tenggara Barat",
    sim_number: "881176543210",
    sim_type: "A",
    sim_expiry_date: "2029-11-23",
    license_plate: "DR 5678 BB",
    vehicle_type: "car",
    vehicle_brand: "Toyota",
    vehicle_model: "Avanza Veloz",
    vehicle_year: 2019,
    vehicle_color: "Silver Metalik",
    vehicle_engine_number: "1NR-FE-9876543",
    vehicle_chassis_number: "MHF11BJ20098765",
    vehicle_registration_number: "STNK-334512",
    status: "active",
    is_available: true,
    balance: 450000,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "d3b82f6e-7164-4bf8-a006-a81d1c312783",
    name: "Lalu Hamzanwadi",
    phone_number: "081907765432",
    nik: "5201020304050003",
    birth_date: "1995-04-02",
    address: "Jl. Koperasi No. 8, Pancor, Selong, Lombok Timur",
    sim_number: "950412349876",
    sim_type: "C",
    sim_expiry_date: "2028-04-02",
    license_plate: "DR 9900 C",
    vehicle_type: "motorcycle",
    vehicle_brand: "Yamaha",
    vehicle_model: "NMAX 155",
    vehicle_year: 2022,
    vehicle_color: "Matte Blue",
    vehicle_engine_number: "G3J1E-223344",
    vehicle_chassis_number: "MH3SG56KK223344",
    vehicle_registration_number: "STNK-778811",
    status: "suspended",
    is_available: false,
    balance: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const defaultServices: Service[] = [
  {
    id: "s1",
    code: "ride",
    name: "Ojek Motor (Lombok Ride)",
    description: "Layanan transportasi cepat menggunakan sepeda motor penumpang untuk area perkotaan Lombok.",
    base_fare: 5000,
    per_km_fare: 2000,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "s2",
    code: "car",
    name: "Taksi Mobil (Lombok Car)",
    description: "Layanan taksi mobil penumpang yang nyaman ber-AC untuk rombongan maupun individu.",
    base_fare: 10000,
    per_km_fare: 4000,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "s3",
    code: "delivery",
    name: "Kurir Paket (Lombok Send)",
    description: "Layanan logistik pengiriman dokumen dan barang kilat dengan jaminan sampai hari yang sama.",
    base_fare: 8000,
    per_km_fare: 2500,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "s4",
    code: "shopping",
    name: "Jastip Belanja (Lombok Mart)",
    description: "Jasa titip belanja harian, makanan khas, pasar, dan swalayan dengan sistem talangan driver.",
    base_fare: 6000,
    per_km_fare: 2200,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const defaultPaymentMethods: PaymentMethod[] = [
  {
    id: "p1",
    code: "cash_to_driver",
    name: "Tunai ke Driver",
    description: "Bayar tunai langsung ke driver sesampainya di titik tujuan perjalanan/pengantaran.",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "p2",
    code: "transfer_to_applicator",
    name: "Transfer ke Admin/Aplikator",
    description: "Bayar non-tunai melalui transfer bank resmi (BCA, Mandiri, BRI) milik Lombok Driver.",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "p3",
    code: "wallet",
    name: "Dompet Digital (LombokPay)",
    description: "Sistem cashless instan menggunakan saldo dompet digital internal aplikasi.",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const defaultSettings: AppSetting[] = [
  {
    key: "app_name",
    value: "Lombok Driver",
    category: "general",
    description: "Nama utama aplikasi yang ditampilkan di website dan aplikasi customer",
  },
  {
    key: "app_description",
    value: "Layanan ojek, taksi mobil, kurir kilat, dan jastip belanja andalan Pulau Lombok. Menghubungkan pengemudi lokal dengan penumpang secara dinamis dan transparan.",
    category: "general",
    description: "Deskripsi singkat aplikasi",
  },
  {
    key: "whatsapp_support",
    value: "6281234567890",
    category: "general",
    description: "Nomor WhatsApp customer service / bantuan resmi Lombok Driver",
  },
  {
    key: "instagram_url",
    value: "https://instagram.com/lombok.driver",
    category: "social_media",
    description: "Tautan akun resmi Instagram",
  },
  {
    key: "facebook_url",
    value: "https://facebook.com/lombok.driver",
    category: "social_media",
    description: "Tautan halaman resmi Facebook",
  },
  {
    key: "tiktok_url",
    value: "https://tiktok.com/@lombok.driver",
    category: "social_media",
    description: "Tautan akun resmi TikTok",
  },
  {
    key: "terms_conditions",
    value: `1. KETENTUAN UMUM
Selamat datang di aplikasi Lombok Driver. Layanan ini menghubungkan mitra pengemudi independen dengan penumpang/pengguna jasa titip belanja.

2. KEANGGOTAAN & DRIVER (KYC)
Setiap mitra pengemudi wajib melengkapi data identitas (NIK, SIM, STNK) secara valid untuk memastikan keselamatan penumpang dan integritas hukum.

3. STRUKTUR TARIF
Tarif dihitung secara otomatis berdasarkan tarif dasar awal ditambah tarif per kilometer yang dikalikan dengan estimasi jarak tempuh.

4. METODE PEMBAYARAN
Pengguna dapat memilih metode bayar tunai ke driver, transfer aplikator, maupun dompet digital. Semua transaksi dicatat transparan di sistem.`,
    category: "legal",
    description: "Syarat & ketentuan hukum bagi pengguna aplikasi",
  },
  {
    key: "app_logo",
    value: "", // base64 or URL path
    category: "general",
    description: "Logo utama aplikasi (Base64 atau URL)",
  },
];

// LocalStorage Helper functions
const getLocal = <T>(key: string, defaultVal: T): T => {
  if (typeof window === "undefined") return defaultVal;
  const item = localStorage.getItem(key);
  if (!item) {
    localStorage.setItem(key, JSON.stringify(defaultVal));
    return defaultVal;
  }
  return JSON.parse(item);
};

const setLocal = <T>(key: string, val: T): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(val));
};

const defaultOrders: Order[] = [
  {
    id: "o1-b82f6e-7164-4bf8-a006-a81d1c312781",
    pickup_address: "Epicentrum Mall Mataram",
    pickup_lat: -8.588667,
    pickup_lng: 116.116544,
    pickup_map_link: "https://www.google.com/maps/place/Lombok+Epicentrum+Mall/@-8.588667,116.116544",
    destination_address: "Senggigi Beach",
    destination_lat: -8.503463,
    destination_lng: 116.031548,
    destination_map_link: "https://www.google.com/maps/place/Senggigi+Beach/@-8.503463,116.031548",
    distance_km: 12.8,
    fare: 30600,
    service_id: "s1",
    payment_method_id: "p1",
    payment_status: "unpaid",
    notes: "Dekat pintu masuk utama Epicentrum, jemput di lobi timur.",
    status: "pending",
    created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: "o2-b82f6e-7164-4bf8-a006-a81d1c312782",
    pickup_address: "Rumah Sakit Harapan Keluarga Mataram",
    pickup_lat: -8.580123,
    pickup_lng: 116.134567,
    pickup_map_link: "https://www.google.com/maps/place/RS+Harapan+Keluarga/@-8.580123,116.134567",
    destination_address: "Bandara Internasional Lombok (BIL)",
    destination_lat: -8.756612,
    destination_lng: 116.276412,
    destination_map_link: "https://www.google.com/maps/place/Bandara+Internasional+Lombok/@-8.756612,116.276412",
    distance_km: 32.4,
    fare: 139600,
    service_id: "s2",
    payment_method_id: "p3",
    payment_status: "paid",
    notes: "Bawa koper besar 2 biji. Tolong AC dingin.",
    status: "assigned",
    driver_id: "d2b82f6e-7164-4bf8-a006-a81d1c312782",
    created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
  }
];

const defaultMutations: DriverMutation[] = [
  {
    id: "m1",
    driver_id: "d1b82f6e-7164-4bf8-a006-a81d1c312781", // Ahmad Dahlan
    amount: 135000,
    type: "credit",
    category: "order_revenue",
    reference_id: "o1-b82f6e-7164-4bf8-a006-a81d1c312781",
    notes: "Pendapatan nontunai order #312781 (Bersih setelah komisi 10%)",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "m2",
    driver_id: "d1b82f6e-7164-4bf8-a006-a81d1c312781",
    amount: 15000,
    type: "debit",
    category: "commission",
    reference_id: "o2-prev",
    notes: "Biaya komisi 10% order tunai #PREV88",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "m3",
    driver_id: "d2b82f6e-7164-4bf8-a006-a81d1c312782", // Made Wirawan
    amount: 450000,
    type: "credit",
    category: "order_revenue",
    reference_id: "o2-b82f6e-7164-4bf8-a006-a81d1c312782",
    notes: "Pendapatan nontunai order #312782 (Bersih setelah komisi 10%)",
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  }
];

const defaultWithdrawals: WithdrawalRequest[] = [
  {
    id: "w1",
    driver_id: "d1b82f6e-7164-4bf8-a006-a81d1c312781", // Ahmad Dahlan
    amount: 50000,
    bank_name: "BCA",
    account_number: "0561998822",
    account_name: "Ahmad Dahlan",
    status: "approved",
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    processed_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    processed_by: "Admin Keuangan",
  },
  {
    id: "w2",
    driver_id: "d2b82f6e-7164-4bf8-a006-a81d1c312782", // Made Wirawan
    amount: 100000,
    bank_name: "Mandiri",
    account_number: "161000998811",
    account_name: "Made Wirawan",
    status: "pending",
    created_at: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  }
];


// Data service wrapper
export const dataService = {
  // DRIVERS OPERATIONS
  async getDrivers(): Promise<Driver[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetDrivers();
      } catch (e) {
        console.error("Supabase getDrivers error, falling back to LocalStorage:", e);
      }
    }
    return getLocal<Driver[]>("lombok_drivers", defaultDrivers);
  },

  async saveDriver(driver: Driver): Promise<Driver> {
    const isNew = !driver.id;
    const finalDriver: Driver = {
      ...driver,
      id: driver.id || crypto.randomUUID(),
      created_at: driver.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        return await dbSaveDriver(driver);
      } catch (e) {
        console.error("Supabase saveDriver error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Driver[]>("lombok_drivers", defaultDrivers);
    if (isNew) {
      current.push(finalDriver);
    } else {
      const idx = current.findIndex((d) => d.id === finalDriver.id);
      if (idx !== -1) current[idx] = finalDriver;
    }
    setLocal("lombok_drivers", current);
    return finalDriver;
  },

  async deleteDriver(id: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        return await dbDeleteDriver(id);
      } catch (e) {
        console.error("Supabase deleteDriver error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Driver[]>("lombok_drivers", defaultDrivers);
    const updated = current.filter((d) => d.id !== id);
    setLocal("lombok_drivers", updated);
    return true;
  },

  async updateDriverStatus(
    id: string,
    status: "active" | "inactive" | "suspended",
    isAvailable: boolean
  ): Promise<Driver | null> {
    if (isSupabaseConfigured()) {
      try {
        return await dbUpdateDriverStatus(id, status, isAvailable);
      } catch (e) {
        console.error("Supabase updateDriverStatus error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Driver[]>("lombok_drivers", defaultDrivers);
    const idx = current.findIndex((d) => d.id === id);
    if (idx !== -1) {
      current[idx].status = status;
      current[idx].is_available = isAvailable;
      current[idx].updated_at = new Date().toISOString();
      setLocal("lombok_drivers", current);
      return current[idx];
    }
    return null;
  },

  async adjustDriverBalance(id: string, amount: number, notes?: string): Promise<Driver | null> {
    if (isSupabaseConfigured()) {
      try {
        return await dbAdjustDriverBalance(id, amount, notes);
      } catch (e) {
        console.error("Supabase adjustDriverBalance error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Driver[]>("lombok_drivers", defaultDrivers);
    const idx = current.findIndex((d) => d.id === id);
    if (idx !== -1) {
      current[idx].balance = Math.max(0, current[idx].balance + amount);
      current[idx].updated_at = new Date().toISOString();
      setLocal("lombok_drivers", current);
      return current[idx];
    }
    return null;
  },

  // SERVICES OPERATIONS
  async getServices(): Promise<Service[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetServices();
      } catch (e) {
        console.error("Supabase getServices error, falling back to LocalStorage:", e);
      }
    }
    return getLocal<Service[]>("lombok_services", defaultServices);
  },

  async saveService(service: Service): Promise<Service> {
    const isNew = !service.id;
    const finalService: Service = {
      ...service,
      id: service.id || crypto.randomUUID(),
      created_at: service.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        return await dbSaveService(service);
      } catch (e) {
        console.error("Supabase saveService error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Service[]>("lombok_services", defaultServices);
    if (isNew) {
      current.push(finalService);
    } else {
      const idx = current.findIndex((s) => s.id === finalService.id);
      if (idx !== -1) current[idx] = finalService;
    }
    setLocal("lombok_services", current);
    return finalService;
  },

  async deleteService(id: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        return await dbDeleteService(id);
      } catch (e) {
        console.error("Supabase deleteService error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Service[]>("lombok_services", defaultServices);
    const updated = current.filter((s) => s.id !== id);
    setLocal("lombok_services", updated);
    return true;
  },

  // PAYMENT METHODS OPERATIONS
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetPaymentMethods();
      } catch (e) {
        console.error("Supabase getPaymentMethods error, falling back to LocalStorage:", e);
      }
    }
    return getLocal<PaymentMethod[]>("lombok_payment_methods", defaultPaymentMethods);
  },

  async savePaymentMethod(method: PaymentMethod): Promise<PaymentMethod> {
    const isNew = !method.id;
    const finalMethod: PaymentMethod = {
      ...method,
      id: method.id || crypto.randomUUID(),
      created_at: method.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        return await dbSavePaymentMethod(method);
      } catch (e) {
        console.error("Supabase savePaymentMethod error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<PaymentMethod[]>("lombok_payment_methods", defaultPaymentMethods);
    if (isNew) {
      current.push(finalMethod);
    } else {
      const idx = current.findIndex((p) => p.id === finalMethod.id);
      if (idx !== -1) current[idx] = finalMethod;
    }
    setLocal("lombok_payment_methods", current);
    return finalMethod;
  },

  async togglePaymentMethod(code: string, isActive: boolean): Promise<PaymentMethod | null> {
    if (isSupabaseConfigured()) {
      try {
        return await dbTogglePaymentMethod(code, isActive);
      } catch (e) {
        console.error("Supabase togglePaymentMethod error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<PaymentMethod[]>("lombok_payment_methods", defaultPaymentMethods);
    const idx = current.findIndex((p) => p.code === code);
    if (idx !== -1) {
      current[idx].is_active = isActive;
      current[idx].updated_at = new Date().toISOString();
      setLocal("lombok_payment_methods", current);
      return current[idx];
    }
    return null;
  },

  // SETTINGS OPERATIONS
  async getAppSettings(): Promise<AppSetting[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetAppSettings();
      } catch (e) {
        console.error("Supabase getAppSettings error, falling back to LocalStorage:", e);
      }
    }
    return getLocal<AppSetting[]>("lombok_app_settings", defaultSettings);
  },

  async saveAppSettings(settings: AppSetting[]): Promise<AppSetting[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbSaveAppSettings(settings);
      } catch (e) {
        console.error("Supabase saveAppSettings error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<AppSetting[]>("lombok_app_settings", defaultSettings);
    settings.forEach(newSetting => {
      const idx = current.findIndex(s => s.key === newSetting.key);
      if (idx !== -1) {
        current[idx].value = newSetting.value;
        if (newSetting.description) current[idx].description = newSetting.description;
        current[idx].updated_at = new Date().toISOString();
      } else {
        current.push(newSetting);
      }
    });
    setLocal("lombok_app_settings", current);
    return current;
  },

  // ORDERS OPERATIONS
  async getOrders(): Promise<Order[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetOrders();
      } catch (e) {
        console.error("Supabase getOrders error, falling back to LocalStorage:", e);
      }
    }
    return getLocal<Order[]>("lombok_orders", defaultOrders);
  },

  async saveOrder(order: Order): Promise<Order> {
    const isNew = !order.id;
    const finalOrder: Order = {
      ...order,
      id: order.id || crypto.randomUUID(),
      created_at: order.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        return await dbSaveOrder(order);
      } catch (e) {
        console.error("Supabase saveOrder error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Order[]>("lombok_orders", defaultOrders);
    if (isNew) {
      current.unshift(finalOrder);
    } else {
      const idx = current.findIndex((o) => o.id === finalOrder.id);
      if (idx !== -1) current[idx] = finalOrder;
    }
    setLocal("lombok_orders", current);
    return finalOrder;
  },

  async deleteOrder(id: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        return await dbDeleteOrder(id);
      } catch (e) {
        console.error("Supabase deleteOrder error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Order[]>("lombok_orders", defaultOrders);
    const updated = current.filter((o) => o.id !== id);
    setLocal("lombok_orders", updated);
    return true;
  },

  async updateOrderStatus(
    id: string,
    status: Order["status"],
    driverId?: string | null
  ): Promise<Order | null> {
    const updatePayload: Partial<Order> = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (driverId !== undefined) {
      updatePayload.driver_id = driverId;
      if (driverId) {
        updatePayload.assigned_at = new Date().toISOString();
      }
    }

    if (isSupabaseConfigured()) {
      try {
        return await dbUpdateOrderStatus(id, status, driverId);
      } catch (e) {
        console.error("Supabase updateOrderStatus error, falling back to LocalStorage:", e);
      }
    }

    const current = getLocal<Order[]>("lombok_orders", defaultOrders);
    const idx = current.findIndex((o) => o.id === id);
    if (idx !== -1) {
      const oldStatus = current[idx].status;
      current[idx].status = status;
      if (driverId !== undefined) {
        current[idx].driver_id = driverId;
        if (driverId) current[idx].assigned_at = new Date().toISOString();
      }
      current[idx].updated_at = new Date().toISOString();
      setLocal("lombok_orders", current);

      // FASE 5: Financial Mutation triggers when order transitions to "completed"
      if (status === "completed" && oldStatus !== "completed") {
        const order = current[idx];
        const assignedDriverId = order.driver_id;
        if (assignedDriverId) {
          const fare = order.fare || 0;
          const commission = Math.round(fare * 0.1); // 10% Commission
          
          const payments = getLocal<PaymentMethod[]>("lombok_payment_methods", defaultPaymentMethods);
          const payMethod = payments.find(p => p.id === order.payment_method_id);
          const payCode = payMethod ? payMethod.code : "cash_to_driver";

          const services = getLocal<Service[]>("lombok_services", defaultServices);
          const orderServ = services.find(s => s.id === order.service_id);
          const servCode = orderServ ? orderServ.code : "";

          const shortId = order.id.split("-").pop()?.toUpperCase() || order.id;

          if (payCode === "wallet" || payCode === "transfer_to_applicator") {
            // Cashless: driver gets paid (fare - commission)
            const netEarnings = fare - commission;
            await dataService.adjustDriverBalance(assignedDriverId, netEarnings, `Bagi hasil nontunai order #${shortId}`);
            
            await dataService.createDriverMutation({
              driver_id: assignedDriverId,
              amount: netEarnings,
              type: "credit",
              category: "order_revenue",
              reference_id: order.id,
              notes: `Pendapatan nontunai order #${shortId} (Bersih setelah komisi 10%)`,
            });
            
            // Reimburse Jastip out-of-pocket talangan
            if (servCode === "shopping" && order.estimated_goods_price && order.estimated_goods_price > 0) {
              const talangan = order.estimated_goods_price;
              await dataService.adjustDriverBalance(assignedDriverId, talangan, `Reimbursement belanja order #${shortId}`);
              await dataService.createDriverMutation({
                driver_id: assignedDriverId,
                amount: talangan,
                type: "credit",
                category: "reimbursement",
                reference_id: order.id,
                notes: `Reimbursement uang talangan belanja order #${shortId}`,
              });
            }
          } else {
            // Cash: Driver has physical cash. Aplikator debits 10% commission from driver wallet balance
            await dataService.adjustDriverBalance(assignedDriverId, -commission, `Komisi ojek tunai order #${shortId}`);
            await dataService.createDriverMutation({
              driver_id: assignedDriverId,
              amount: commission,
              type: "debit",
              category: "commission",
              reference_id: order.id,
              notes: `Biaya komisi 10% order tunai #${shortId}`,
            });
          }
        }
      }

      return current[idx];
    }
    return null;
  },

  // MUTATIONS OPERATIONS
  async getDriverMutations(driverId?: string): Promise<DriverMutation[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetDriverMutations(driverId);
      } catch (e) {
        console.error("Supabase getDriverMutations error, falling back to LocalStorage:", e);
      }
    }
    const allMutations = getLocal<DriverMutation[]>("lombok_driver_mutations", defaultMutations);
    if (driverId) {
      return allMutations
        .filter((m) => m.driver_id === driverId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return allMutations.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async createDriverMutation(mutation: Omit<DriverMutation, "id" | "created_at">): Promise<DriverMutation> {
    if (isSupabaseConfigured()) {
      try {
        return await dbCreateDriverMutation(mutation);
      } catch (e) {
        console.error("Supabase createDriverMutation error, falling back to LocalStorage:", e);
      }
    }
    const finalMut: DriverMutation = {
      ...mutation,
      id: "m-" + crypto.randomUUID().substring(0, 8),
      created_at: new Date().toISOString(),
    };
    const current = getLocal<DriverMutation[]>("lombok_driver_mutations", defaultMutations);
    current.unshift(finalMut);
    setLocal("lombok_driver_mutations", current);
    return finalMut;
  },

  // WITHDRAWALS OPERATIONS
  async getWithdrawalRequests(driverId?: string): Promise<WithdrawalRequest[]> {
    if (isSupabaseConfigured()) {
      try {
        return await dbGetWithdrawalRequests(driverId);
      } catch (e) {
        console.error("Supabase getWithdrawalRequests error, falling back to LocalStorage:", e);
      }
    }
    const allWithdrawals = getLocal<WithdrawalRequest[]>("lombok_withdrawal_requests", defaultWithdrawals);
    if (driverId) {
      return allWithdrawals
        .filter((w) => w.driver_id === driverId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return allWithdrawals.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async createWithdrawalRequest(req: Omit<WithdrawalRequest, "id" | "created_at" | "status" | "processed_at" | "processed_by">): Promise<WithdrawalRequest> {
    if (isSupabaseConfigured()) {
      try {
        return await dbCreateWithdrawalRequest(req);
      } catch (e) {
        console.error("Supabase createWithdrawalRequest error, falling back to LocalStorage:", e);
      }
    }
    const finalReq: WithdrawalRequest = {
      ...req,
      id: "w-" + crypto.randomUUID().substring(0, 8),
      status: "pending",
      created_at: new Date().toISOString(),
      processed_at: null,
      processed_by: null,
    };
    
    const drivers = getLocal<Driver[]>("lombok_drivers", defaultDrivers);
    const driverIdx = drivers.findIndex((d) => d.id === req.driver_id);
    if (driverIdx !== -1) {
      if (drivers[driverIdx].balance < req.amount) {
        throw new Error("Saldo tidak mencukupi untuk melakukan penarikan.");
      }
      
      drivers[driverIdx].balance -= req.amount;
      drivers[driverIdx].updated_at = new Date().toISOString();
      setLocal("lombok_drivers", drivers);
    }

    const current = getLocal<WithdrawalRequest[]>("lombok_withdrawal_requests", defaultWithdrawals);
    current.unshift(finalReq);
    setLocal("lombok_withdrawal_requests", current);

    // Create a debit mutation log for the withdrawal hold
    await dataService.createDriverMutation({
      driver_id: req.driver_id,
      amount: req.amount,
      type: "debit",
      category: "withdraw",
      reference_id: finalReq.id,
      notes: `Tarik tunai (Hold) via ${req.bank_name} ke rek ${req.account_number}`,
    });

    return finalReq;
  },

  async approveWithdrawalRequest(id: string, processedBy: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        return await dbApproveWithdrawalRequest(id, processedBy);
      } catch (e) {
        console.error("Supabase approveWithdrawalRequest error, falling back to LocalStorage:", e);
      }
    }
    const allWithdrawals = getLocal<WithdrawalRequest[]>("lombok_withdrawal_requests", defaultWithdrawals);
    const idx = allWithdrawals.findIndex((w) => w.id === id);
    if (idx !== -1) {
      if (allWithdrawals[idx].status !== "pending") return false;
      
      allWithdrawals[idx].status = "approved";
      allWithdrawals[idx].processed_at = new Date().toISOString();
      allWithdrawals[idx].processed_by = processedBy;
      setLocal("lombok_withdrawal_requests", allWithdrawals);

      const mutations = getLocal<DriverMutation[]>("lombok_driver_mutations", defaultMutations);
      const mutIdx = mutations.findIndex((m) => m.reference_id === id && m.category === "withdraw");
      if (mutIdx !== -1) {
        mutations[mutIdx].notes = `Tarik tunai via ${allWithdrawals[idx].bank_name} (Disetujui oleh ${processedBy})`;
        setLocal("lombok_driver_mutations", mutations);
      }

      return true;
    }
    return false;
  },

  async rejectWithdrawalRequest(id: string, processedBy: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        return await dbRejectWithdrawalRequest(id, processedBy);
      } catch (e) {
        console.error("Supabase rejectWithdrawalRequest error, falling back to LocalStorage:", e);
      }
    }
    const allWithdrawals = getLocal<WithdrawalRequest[]>("lombok_withdrawal_requests", defaultWithdrawals);
    const idx = allWithdrawals.findIndex((w) => w.id === id);
    if (idx !== -1) {
      if (allWithdrawals[idx].status !== "pending") return false;
      
      allWithdrawals[idx].status = "rejected";
      allWithdrawals[idx].processed_at = new Date().toISOString();
      allWithdrawals[idx].processed_by = processedBy;
      setLocal("lombok_withdrawal_requests", allWithdrawals);

      // Refund the driver's balance!
      const drivers = getLocal<Driver[]>("lombok_drivers", defaultDrivers);
      const driverIdx = drivers.findIndex((d) => d.id === allWithdrawals[idx].driver_id);
      if (driverIdx !== -1) {
        drivers[driverIdx].balance += allWithdrawals[idx].amount;
        drivers[driverIdx].updated_at = new Date().toISOString();
        setLocal("lombok_drivers", drivers);
      }

      // Add a refund credit mutation log
      await dataService.createDriverMutation({
        driver_id: allWithdrawals[idx].driver_id,
        amount: allWithdrawals[idx].amount,
        type: "credit",
        category: "adjustment",
        reference_id: id,
        notes: `Pengembalian saldo tarik tunai ditolak (WD #${id.split("-").pop()?.toUpperCase()})`,
      });

      return true;
    }
    return false;
  },
};
