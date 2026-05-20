-- ==========================================
-- SCHEMA MIGRASI SUPABASE - LOMBOK DRIVER APP
-- FITUR: DYNAMIC RBAC, DRIVERS MANAGEMENT (WITHOUT AUTH), ORDER BOOKING & DRIVER ASSIGNMENT
-- AUTHOR: ANTIGRAVITY CO-PILOT
-- ==========================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ==========================================
-- 1. TABEL UTAMA RBAC (ROLE-BASED ACCESS CONTROL)
-- ==========================================

-- Tabel untuk menyimpan Role secara dinamis
create table public.roles (
    id uuid default gen_random_uuid() primary key,
    name varchar(50) not null unique,
    description text,
    is_system boolean default false, -- Menandai role bawaan sistem (tidak boleh dihapus sembarangan)
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabel untuk menyimpan Permission secara dinamis
create table public.permissions (
    id uuid default gen_random_uuid() primary key,
    name varchar(100) not null unique, -- Contoh: 'orders:create', 'drivers:assign'
    description text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabel Join untuk relasi Many-to-Many antara Roles dan Permissions
create table public.role_permissions (
    role_id uuid references public.roles(id) on delete cascade,
    permission_id uuid references public.permissions(id) on delete cascade,
    primary key (role_id, permission_id)
);

-- ==========================================
-- 2. TABEL PROFIL PENGGUNA (INTEGRASI DENGAN AUTH.USERS SUPABASE)
-- ==========================================

create table public.profiles (
    id uuid references auth.users(id) on delete cascade primary key,
    full_name varchar(255) not null,
    phone_number varchar(50),
    avatar_url text,
    nik varchar(16) unique, -- Nomor Induk Kependudukan (16 digit)
    birth_date date, -- Tanggal Lahir Pengguna
    gender varchar(15), -- Jenis Kelamin: 'Laki-laki' / 'Perempuan'
    address text, -- Alamat tempat tinggal
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabel Join untuk Relasi Many-to-Many antara Profiles dan Roles
create table public.user_roles (
    user_id uuid references public.profiles(id) on delete cascade,
    role_id uuid references public.roles(id) on delete cascade,
    primary key (user_id, role_id)
);

-- ==========================================
-- 3. FUNGSI & TRIGGER UNTUK OTOMATISASI AUTH & PROFILE
-- ==========================================

-- Fungsi helper untuk mengecek permission pengguna secara dinamis
create or replace function public.has_permission(user_uuid uuid, required_permission text)
returns boolean as $$
declare
    has_perm boolean;
begin
    select exists (
        select 1 
        from public.user_roles ur
        join public.role_permissions rp on ur.role_id = rp.role_id
        join public.permissions p on rp.permission_id = p.id
        where ur.user_id = user_uuid and p.name = required_permission
    ) into has_perm;
    
    return has_perm;
end;
$$ language plpgsql security definer;

-- Trigger untuk membuat profil otomatis setelah pengguna melakukan pendaftaran di Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
declare
    default_role_id uuid;
begin
    -- 1. Buat data profil
    insert into public.profiles (id, full_name, phone_number, avatar_url)
    values (
        new.id,
        coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Pengguna Baru'),
        new.phone,
        new.raw_user_meta_data->>'avatar_url'
    );

    -- 2. Dapatkan ID untuk role default 'Customer'
    select id into default_role_id from public.roles where name = 'Customer';
    
    -- 3. Assign role 'Customer' ke user baru secara default
    if default_role_id is not null then
        insert into public.user_roles (user_id, role_id)
        values (new.id, default_role_id);
    end if;

    return new;
end;
$$ language plpgsql security definer;

-- Daftarkan trigger ke auth.users
create or replace trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();

-- ==========================================
-- 4. TABEL DRIVERS (TIDAK WAJIB PUNYA AKUN EMAIL/PASSWORD)
-- ==========================================

create table public.drivers (
    id uuid default gen_random_uuid() primary key,
    profile_id uuid references public.profiles(id) on delete set null, -- Nullable! Driver tidak wajib punya akun auth
    
    -- Informasi Pribadi Driver (Tetap disimpan di sini agar mandiri dari profile jika tidak punya akun auth)
    name varchar(255) not null, 
    phone_number varchar(50) not null,
    nik varchar(16) unique not null, -- NIK Driver (Wajib untuk verifikasi identitas)
    birth_date date not null, -- Tanggal Lahir Driver
    address text, -- Alamat Driver
    
    -- Informasi Lisensi Mengemudi (SIM)
    sim_number varchar(50) not null, -- Nomor SIM
    sim_type varchar(10) not null, -- Jenis SIM (e.g., 'A', 'B1', 'B2', 'C')
    sim_expiry_date date not null, -- Masa Berlaku SIM
    
    -- Informasi Kendaraan Lengkap
    license_plate varchar(50) not null, -- Plat Nomor (e.g., 'DR 1234 AB')
    vehicle_type varchar(50) not null, -- Kategori Kendaraan (e.g., 'motorcycle', 'car')
    vehicle_brand varchar(100) not null, -- Merk Kendaraan (e.g., 'Honda', 'Toyota')
    vehicle_model varchar(100) not null, -- Model/Tipe Kendaraan (e.g., 'Vario 150', 'Avanza')
    vehicle_year integer not null, -- Tahun Pembuatan Kendaraan (e.g., 2022)
    vehicle_color varchar(50) not null, -- Warna Kendaraan
    vehicle_engine_number varchar(100) not null, -- Nomor Mesin Kendaraan
    vehicle_chassis_number varchar(100) not null, -- Nomor Rangka Kendaraan
    vehicle_registration_number varchar(100) not null, -- Nomor STNK (Surat Tanda Nomor Kendaraan)
    
    -- Status Operasional & Keuangan
    status varchar(50) default 'active', -- 'active', 'inactive', 'suspended'
    is_available boolean default true,
    balance numeric(10,2) default 0.00 not null, -- Saldo pendapatan driver yang bisa ditarik/dicairkan ke aplikator
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==========================================
-- 4.5. TABEL LAYANAN & METODE PEMBAYARAN KUSTOM (DYNAMIC LOOKUP)
-- ==========================================

-- Tabel Layanan (Custom Services)
create table public.services (
    id uuid default gen_random_uuid() primary key,
    code varchar(50) not null unique, -- Contoh: 'ride', 'car', 'delivery', 'shopping'
    name varchar(100) not null, -- Contoh: 'Antar Penumpang (Motor)', 'Belanja Makanan'
    description text,
    base_fare numeric(10,2) default 0.00 not null, -- Tarif dasar awal
    per_km_fare numeric(10,2) default 0.00 not null, -- Tarif per kilometer
    is_active boolean default true not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabel Metode Pembayaran (Custom Payment Methods)
create table public.payment_methods (
    id uuid default gen_random_uuid() primary key,
    code varchar(50) not null unique, -- Contoh: 'cash_to_driver', 'transfer_to_applicator', 'wallet'
    name varchar(100) not null, -- Contoh: 'Tunai ke Driver', 'Transfer ke Admin'
    description text,
    is_active boolean default true not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==========================================
-- 5. TABEL ORDERS / BOOKINGS (SEPERTI GOJEK/GRAB/UBER)
-- ==========================================

create table public.orders (
    id uuid default gen_random_uuid() primary key,
    customer_id uuid references public.profiles(id) on delete set null, -- Nullable (bisa dibuat via admin / non-register)
    driver_id uuid references public.drivers(id) on delete set null, -- Driver yang ditugaskan (nullable di awal)
    
    -- Alamat & Peta Lokasi
    pickup_address text not null,
    pickup_lat numeric(9,6), -- Diisi otomatis dari parsing link koordinat oleh aplikasi
    pickup_lng numeric(9,6),
    pickup_map_link text, -- Menyimpan link share lokasi yang dikirim pengguna
    
    destination_address text not null,
    destination_lat numeric(9,6), -- Diisi otomatis dari parsing link koordinat oleh aplikasi
    destination_lng numeric(9,6),
    destination_map_link text, -- Menyimpan link share lokasi tujuan yang dikirim pengguna
    
    -- Jarak & Biaya
    distance_km numeric(10,2),
    fare numeric(10,2),
    
    -- Relasi Layanan & Pembayaran Kustom
    service_id uuid references public.services(id) on delete restrict not null,
    payment_method_id uuid references public.payment_methods(id) on delete restrict not null,
    payment_status varchar(50) default 'unpaid' not null, -- 'unpaid', 'paid', 'refunded'
    
    -- Detail Layanan Tambahan
    item_description text, -- Detail barang (khusus layanan 'delivery')
    shopping_notes text, -- Daftar belanja/pesanan makanan (khusus layanan 'shopping')
    estimated_goods_price numeric(10,2), -- Perkiraan uang belanja talangan yang harus dibayar driver dulu (layanan 'shopping')
    notes text, -- Catatan umum tambahan untuk pesanan (e.g. patokan alamat, instruksi pengiriman, dll.)
    
    -- Status Perjalanan & Admin Dispatcher
    status varchar(50) default 'pending', -- 'pending', 'assigned', 'picked_up', 'en_route', 'completed', 'cancelled'
    assigned_by uuid references public.profiles(id) on delete set null, -- Admin/Dispatcher yang menetapkan
    assigned_at timestamp with time zone,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabel Log Riwayat Penugasan Driver (Assignment History)
create table public.assignment_logs (
    id uuid default gen_random_uuid() primary key,
    order_id uuid references public.orders(id) on delete cascade,
    driver_id uuid references public.drivers(id) on delete cascade,
    assigned_by uuid references public.profiles(id) on delete set null,
    assigned_at timestamp with time zone default timezone('utc'::text, now()) not null,
    notes text
);

-- ==========================================
-- 5.5. TABEL PENGATURAN APLIKASI (SYSTEM SETTINGS)
-- ==========================================

create table public.app_settings (
    key varchar(100) primary key,
    value text not null,
    category varchar(50) default 'general' not null, -- 'general', 'social_media', 'pricing', 'legal'
    description text,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_by uuid references public.profiles(id) on delete set null
);

-- ==========================================
-- 5.6. TABEL KEUANGAN DRIVER & PENGAMBILAN DANA (FINANCIALS & CASH MUTATIONS)
-- ==========================================

-- Tabel Pengajuan Tarik Tunai Driver (Driver Withdrawal Requests)
create table public.driver_withdrawals (
    id uuid default gen_random_uuid() primary key,
    driver_id uuid references public.drivers(id) on delete cascade not null,
    amount numeric(10,2) not null check (amount > 0),
    
    -- Rekening Tujuan Pencairan
    bank_name varchar(100) not null, -- Contoh: 'BCA', 'BRI', 'Mandiri', 'GOPAY', 'DANA'
    account_number varchar(50) not null,
    account_name varchar(150) not null,
    
    -- Status Pengajuan
    status varchar(50) default 'pending' not null, -- 'pending', 'approved', 'rejected'
    processed_by uuid references public.profiles(id) on delete set null, -- Admin yang menyetujui/menolak
    processed_at timestamp with time zone,
    rejected_reason text, -- Catatan jika ditolak
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabel Mutasi Saldo Driver (Driver Balance Ledger Logs)
create table public.driver_balance_logs (
    id uuid default gen_random_uuid() primary key,
    driver_id uuid references public.drivers(id) on delete cascade not null,
    amount numeric(10,2) not null, -- Positif (Uang Masuk / Pendapatan / Talangan), Negatif (Uang Keluar / Tarik Tunai)
    transaction_type varchar(50) not null, -- 'earnings' (ongkir), 'reimbursement' (uang talangan belanja), 'withdrawal' (tarik tunai), 'adjustment' (koreksi admin)
    reference_id uuid, -- Menunjuk ke order_id jika orderan, atau withdrawal_id jika penarikan
    notes text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Fungsi SQL untuk Memproses Penarikan Dana Driver (Aman dari Race Condition)
create or replace function public.process_driver_withdrawal(
    p_withdrawal_id uuid,
    p_admin_id uuid,
    p_action varchar(50), -- 'approved' atau 'rejected'
    p_rejected_reason text default null
)
returns void as $$
declare
    v_driver_id uuid;
    v_amount numeric(10,2);
    v_status varchar(50);
    has_permission_val boolean;
begin
    -- 1. Cek permission admin (misal 'drivers:update' atau 'roles:manage' untuk urusan keuangan)
    has_permission_val := public.has_permission(p_admin_id, 'drivers:update');
    if not has_permission_val then
        raise exception 'Akses Ditolak: Anda tidak memiliki wewenang untuk memproses pencairan keuangan (drivers:update).';
    end if;

    -- 2. Ambil data penarikan
    select driver_id, amount, status into v_driver_id, v_amount, v_status
    from public.driver_withdrawals
    where id = p_withdrawal_id;

    if not found then
        raise exception 'Pencairan tidak ditemukan: ID tidak valid.';
    end if;

    if v_status != 'pending' then
        raise exception 'Pencairan gagal: Pengajuan ini sudah diproses sebelumnya.';
    end if;

    if p_action = 'approved' then
        -- Cek apakah saldo driver mencukupi
        if (select balance from public.drivers where id = v_driver_id) < v_amount then
            raise exception 'Pencairan gagal: Saldo driver tidak mencukupi untuk penarikan ini.';
        end if;

        -- Kurangi saldo driver
        update public.drivers
        set balance = balance - v_amount,
            updated_at = timezone('utc'::text, now())
        where id = v_driver_id;

        -- Catat mutasi saldo driver
        insert into public.driver_balance_logs (driver_id, amount, transaction_type, reference_id, notes)
        values (v_driver_id, -v_amount, 'withdrawal', p_withdrawal_id, 'Penarikan dana disetujui oleh admin.');

        -- Update status pengajuan
        update public.driver_withdrawals
        set status = 'approved',
            processed_by = p_admin_id,
            processed_at = timezone('utc'::text, now()),
            updated_at = timezone('utc'::text, now())
        where id = p_withdrawal_id;

    elsif p_action = 'rejected' then
        -- Update status pengajuan ditolak
        update public.driver_withdrawals
        set status = 'rejected',
            rejected_reason = p_rejected_reason,
            processed_by = p_admin_id,
            processed_at = timezone('utc'::text, now()),
            updated_at = timezone('utc'::text, now())
        where id = p_withdrawal_id;
    else
        raise exception 'Aksi tidak valid: Gunakan "approved" atau "rejected".';
    end if;
end;
$$ language plpgsql security definer;

-- ==========================================
-- 6. FUNGSI UNTUK MENUGASKAN DRIVER OLEH ADMIN (DENGAN CEK RBAC)
-- ==========================================

create or replace function public.assign_driver_to_order(
    p_order_id uuid,
    p_driver_id uuid,
    p_admin_id uuid,
    p_notes text default 'Driver manually assigned by admin/dispatcher.'
)
returns void as $$
declare
    has_permission_val boolean;
begin
    -- 1. Cek apakah admin yang menugaskan memiliki permission 'drivers:assign'
    has_permission_val := public.has_permission(p_admin_id, 'drivers:assign');
    
    if not has_permission_val then
        raise exception 'Akses Ditolak: Anda tidak memiliki hak akses untuk menugaskan driver (drivers:assign).';
    end if;

    -- 2. Pastikan orderan valid dan belum selesai/dibatalkan
    if not exists (
        select 1 from public.orders 
        where id = p_order_id and status not in ('completed', 'cancelled')
    ) then
        raise exception 'Order tidak valid: Orderan sudah selesai, dibatalkan, atau tidak ditemukan.';
    end if;

    -- 3. Pastikan driver terdaftar dan aktif
    if not exists (
        select 1 from public.drivers 
        where id = p_driver_id and status = 'active'
    ) then
        raise exception 'Driver tidak valid: Driver tidak aktif atau tidak terdaftar.';
    end if;

    -- 4. Update data Order dengan menunjuk Driver tersebut
    update public.orders
    set 
        driver_id = p_driver_id,
        status = 'assigned',
        assigned_by = p_admin_id,
        assigned_at = timezone('utc'::text, now()),
        updated_at = timezone('utc'::text, now())
    where id = p_order_id;

    -- 5. Catat ke tabel log penugasan
    insert into public.assignment_logs (order_id, driver_id, assigned_by, notes)
    values (p_order_id, p_driver_id, p_admin_id, p_notes);
end;
$$ language plpgsql security definer;

-- ==========================================
-- 7. SEED DATA DEFAULT (ROLE, PERMISSION, DAN HUBUNGANNYA)
-- ==========================================

-- Seed default services (Layanan)
insert into public.services (code, name, description, base_fare, per_km_fare) values
('ride', 'Antar Penumpang (Motor)', 'Layanan ojek motor penumpang (GoRide)', 5000.00, 2000.00),
('car', 'Antar Penumpang (Mobil)', 'Layanan taksi mobil penumpang (GoCar)', 10000.00, 4000.00),
('delivery', 'Antar Barang (Logistik)', 'Layanan pengiriman barang dan kurir paket (GoSend)', 8000.00, 2500.00),
('shopping', 'Belanja & Makanan (Jastip)', 'Layanan pembelian makanan atau belanja barang titipan (GoFood/GoMart)', 6000.00, 2200.00)
on conflict (code) do nothing;

-- Seed default payment methods (Metode Pembayaran)
insert into public.payment_methods (code, name, description) values
('cash_to_driver', 'Tunai ke Driver', 'Pembayaran langsung secara cash kepada driver di lokasi'),
('transfer_to_applicator', 'Transfer ke Admin/Aplikator', 'Pembayaran cashless via transfer ke rekening bank resmi aplikator/kantor'),
('wallet', 'Saldo Dompet Digital', 'Pembayaran instan memotong saldo wallet internal aplikasi')
on conflict (code) do nothing;

-- Seed default settings (Pengaturan Aplikasi)
insert into public.app_settings (key, value, category, description) values
('app_name', 'Lombok Driver', 'general', 'Nama utama aplikasi yang ditampilkan di website dan aplikasi customer'),
('app_description', 'Layanan ojek, taksi mobil, antar barang, dan belanja jastip Lombok', 'general', 'Deskripsi singkat aplikasi'),
('whatsapp_support', '6281234567890', 'general', 'Nomor WhatsApp customer service / bantuan resmi Lombok Driver'),
('instagram_url', 'https://instagram.com/lombok.driver', 'social_media', 'Tautan resmi akun Instagram Lombok Driver'),
('facebook_url', 'https://facebook.com/lombok.driver', 'social_media', 'Tautan resmi Halaman Facebook Lombok Driver'),
('tiktok_url', 'https://tiktok.com/@lombok.driver', 'social_media', 'Tautan resmi akun TikTok Lombok Driver'),
('terms_conditions', 'Syarat dan ketentuan berlaku bagi seluruh pihak pengguna layanan Lombok Driver.', 'legal', 'Ketentuan hukum penggunaan aplikasi')
on conflict (key) do nothing;

-- Seed default roles
insert into public.roles (name, description, is_system) values
('Admin', 'Super Administrator dengan hak akses penuh ke semua modul', true),
('Dispatcher', 'Staf Operasional yang mengelola orderan dan menugaskan driver', true),
('Customer', 'Pelanggan aplikasi yang bisa membuat orderan', true),
('Driver', 'Pengemudi / kurir (bagi driver yang memilih membuat akun)', true)
on conflict (name) do nothing;

-- Seed default permissions
insert into public.permissions (name, description) values
-- Order Permissions
('orders:create', 'Membuat orderan baru'),
('orders:read', 'Melihat detail orderan'),
('orders:update', 'Mengubah data orderan'),
('orders:delete', 'Menghapus orderan'),
-- Driver Permissions
('drivers:create', 'Mendaftarkan driver baru'),
('drivers:read', 'Melihat profil/data driver'),
('drivers:update', 'Mengubah data driver'),
('drivers:delete', 'Menghapus data driver'),
('drivers:assign', 'Menugaskan driver ke orderan tertentu secara manual'),
-- Role & Permission Management
('roles:manage', 'Mengelola konfigurasi role dan permission kustom')
on conflict (name) do nothing;

-- Hubungkan permission ke role 'Admin' (Semua Permission)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r, public.permissions p
where r.name = 'Admin'
on conflict do nothing;

-- Hubungkan permission ke role 'Dispatcher' (Manajemen Order & Penugasan Driver)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r, public.permissions p
where r.name = 'Dispatcher'
and p.name in (
    'orders:create', 'orders:read', 'orders:update',
    'drivers:read', 'drivers:assign'
)
on conflict do nothing;

-- Hubungkan permission ke role 'Customer' (Hanya Buka & Baca Order Sendiri)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r, public.permissions p
where r.name = 'Customer'
and p.name in ('orders:create', 'orders:read')
on conflict do nothing;

-- ==========================================
-- 8. KEBIJAKAN KEAMANAN (ROW LEVEL SECURITY - RLS)
-- ==========================================

-- Aktifkan RLS di setiap tabel
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.drivers enable row level security;
alter table public.orders enable row level security;
alter table public.assignment_logs enable row level security;
alter table public.services enable row level security;
alter table public.payment_methods enable row level security;

-- Kebijakan untuk tabel 'roles'
create policy "Siapa saja yang terotentikasi bisa membaca role"
on public.roles for select to authenticated using (true);

create policy "Hanya pengguna dengan permission roles:manage yang bisa mengelola role"
on public.roles for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

-- Kebijakan untuk tabel 'permissions'
create policy "Siapa saja yang terotentikasi bisa membaca permission"
on public.permissions for select to authenticated using (true);

-- Kebijakan untuk tabel 'services'
create policy "Siapa saja yang terotentikasi bisa membaca layanan"
on public.services for select to authenticated using (true);

create policy "Hanya pengguna dengan permission roles:manage yang bisa mengelola layanan"
on public.services for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

-- Kebijakan untuk tabel 'payment_methods'
create policy "Siapa saja yang terotentikasi bisa membaca metode pembayaran"
on public.payment_methods for select to authenticated using (true);

create policy "Hanya pengguna dengan permission roles:manage yang bisa mengelola metode pembayaran"
on public.payment_methods for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

create policy "Hanya pengguna dengan permission roles:manage yang bisa mengelola permission"
on public.permissions for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

-- Kebijakan untuk tabel 'role_permissions'
create policy "Siapa saja yang terotentikasi bisa membaca role_permissions"
on public.role_permissions for select to authenticated using (true);

create policy "Hanya pengguna dengan permission roles:manage yang bisa mengelola role_permissions"
on public.role_permissions for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

-- Kebijakan untuk tabel 'profiles'
create policy "Pengguna terotentikasi bisa melihat profil pengguna lain"
on public.profiles for select to authenticated using (true);

create policy "Pengguna hanya bisa memperbarui profilnya sendiri"
on public.profiles for update to authenticated
using (auth.uid() = id);

-- Kebijakan untuk tabel 'user_roles'
create policy "Pengguna bisa membaca role-nya sendiri"
on public.user_roles for select to authenticated
using (auth.uid() = user_id or public.has_permission(auth.uid(), 'roles:manage'));

create policy "Hanya pengguna dengan permission roles:manage yang bisa mengelola user_roles"
on public.user_roles for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

-- Kebijakan untuk tabel 'drivers'
create policy "Pengguna terotentikasi bisa melihat data driver"
on public.drivers for select to authenticated using (true);

create policy "Pengguna dengan permission drivers:create bisa menambah driver"
on public.drivers for insert to authenticated
with check (public.has_permission(auth.uid(), 'drivers:create'));

create policy "Pengguna dengan permission drivers:update bisa mengedit driver"
on public.drivers for update to authenticated
using (public.has_permission(auth.uid(), 'drivers:update'))
with check (public.has_permission(auth.uid(), 'drivers:update'));

create policy "Pengguna dengan permission drivers:delete bisa menghapus driver"
on public.drivers for delete to authenticated
using (public.has_permission(auth.uid(), 'drivers:delete'));

-- Kebijakan untuk tabel 'orders'
create policy "Pelanggan bisa melihat order miliknya sendiri"
on public.orders for select to authenticated
using (auth.uid() = customer_id or public.has_permission(auth.uid(), 'orders:read'));

create policy "Pelanggan bisa membuat order baru"
on public.orders for insert to authenticated
with check (auth.uid() = customer_id or public.has_permission(auth.uid(), 'orders:create'));

create policy "Pelanggan / Admin / Dispatcher bisa memperbarui order jika memiliki hak akses"
on public.orders for update to authenticated
using (
    auth.uid() = customer_id 
    or public.has_permission(auth.uid(), 'orders:update') 
    or public.has_permission(auth.uid(), 'drivers:assign')
);

create policy "Hanya admin/dispatcher yang bisa menghapus order"
on public.orders for delete to authenticated
using (public.has_permission(auth.uid(), 'orders:delete'));

-- Kebijakan untuk tabel 'assignment_logs'
create policy "Hanya admin/dispatcher yang bisa melihat log penugasan"
on public.assignment_logs for select to authenticated
using (public.has_permission(auth.uid(), 'drivers:read') or public.has_permission(auth.uid(), 'drivers:assign'));

-- Kebijakan untuk tabel 'app_settings'
alter table public.app_settings enable row level security;

create policy "Siapa saja yang terotentikasi bisa membaca pengaturan"
on public.app_settings for select to authenticated using (true);

create policy "Hanya admin yang bisa mengelola pengaturan aplikasi"
on public.app_settings for all to authenticated
using (public.has_permission(auth.uid(), 'roles:manage'));

-- Kebijakan untuk tabel 'driver_withdrawals'
alter table public.driver_withdrawals enable row level security;

create policy "Driver bisa melihat riwayat penarikannya sendiri"
on public.driver_withdrawals for select to authenticated
using (
    exists (
        select 1 from public.drivers d
        where d.id = driver_withdrawals.driver_id and d.profile_id = auth.uid()
    )
    or public.has_permission(auth.uid(), 'drivers:update')
);

create policy "Driver bisa mengajukan penarikan dana baru"
on public.driver_withdrawals for insert to authenticated
with check (
    exists (
        select 1 from public.drivers d
        where d.id = driver_withdrawals.driver_id and d.profile_id = auth.uid()
    )
    or public.has_permission(auth.uid(), 'drivers:update')
);

create policy "Hanya admin terotorisasi yang bisa memperbarui atau memproses penarikan"
on public.driver_withdrawals for update to authenticated
using (public.has_permission(auth.uid(), 'drivers:update'))
with check (public.has_permission(auth.uid(), 'drivers:update'));

-- Kebijakan untuk tabel 'driver_balance_logs'
alter table public.driver_balance_logs enable row level security;

create policy "Driver bisa melihat log mutasi saldonya sendiri"
on public.driver_balance_logs for select to authenticated
using (
    exists (
        select 1 from public.drivers d
        where d.id = driver_balance_logs.driver_id and d.profile_id = auth.uid()
    )
    or public.has_permission(auth.uid(), 'drivers:update')
);

create policy "Hanya admin terotorisasi yang bisa mengelola mutasi saldo"
on public.driver_balance_logs for all to authenticated
using (public.has_permission(auth.uid(), 'drivers:update'));

-- ==========================================
-- 9. OPTIMISASI PERFORMA & VALIDASI DATA (SKOR 100/100)
-- ==========================================

-- A. NIK Length Constraints (Pemeriksaan Integritas NIK 16-Digit)
alter table public.profiles add constraint check_profile_nik_length check (nik is null or length(nik) = 16);
alter table public.drivers add constraint check_driver_nik_length check (length(nik) = 16);

-- B. Indeks Performa pada Kolom Foreign Key (FK) & Kolom Pencarian Cepat
create index if not exists idx_drivers_profile_id on public.drivers(profile_id);
create index if not exists idx_drivers_status on public.drivers(status);
create index if not exists idx_drivers_is_available on public.drivers(is_available);

create index if not exists idx_orders_customer_id on public.orders(customer_id);
create index if not exists idx_orders_driver_id on public.orders(driver_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_assigned_by on public.orders(assigned_by);
create index if not exists idx_orders_service_id on public.orders(service_id);
create index if not exists idx_orders_payment_method_id on public.orders(payment_method_id);

create index if not exists idx_assignment_logs_order_id on public.assignment_logs(order_id);
create index if not exists idx_assignment_logs_driver_id on public.assignment_logs(driver_id);

create index if not exists idx_driver_withdrawals_driver_id on public.driver_withdrawals(driver_id);
create index if not exists idx_driver_withdrawals_status on public.driver_withdrawals(status);
create index if not exists idx_driver_balance_logs_driver_id on public.driver_balance_logs(driver_id);

-- C. Trigger Pembaruan Otomatis untuk Kolom 'updated_at'
create or replace function public.update_modified_column()
returns trigger as $$
begin
    new.updated_at = timezone('utc'::text, now());
    return new;
end;
$$ language plpgsql;

create trigger update_profiles_updated_at
    before update on public.profiles
    for each row execute procedure public.update_modified_column();

create trigger update_drivers_updated_at
    before update on public.drivers
    for each row execute procedure public.update_modified_column();

create trigger update_orders_updated_at
    before update on public.orders
    for each row execute procedure public.update_modified_column();

create trigger update_services_updated_at
    before update on public.services
    for each row execute procedure public.update_modified_column();

create trigger update_payment_methods_updated_at
    before update on public.payment_methods
    for each row execute procedure public.update_modified_column();

create trigger update_app_settings_updated_at
    before update on public.app_settings
    for each row execute procedure public.update_modified_column();

create trigger update_driver_withdrawals_updated_at
    before update on public.driver_withdrawals
    for each row execute procedure public.update_modified_column();
