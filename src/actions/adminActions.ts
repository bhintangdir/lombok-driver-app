"use server"

import { getSupabaseAdmin } from "@/utils/supabase/admin"
import { Driver, Service, PaymentMethod, AppSetting, Order, DriverMutation, WithdrawalRequest } from "@/utils/dataService"

// Helper function to extract short ID or handle standard string
const getShortId = (id: string) => id.split("-").pop()?.toUpperCase() || id

/**
 * ==========================================
 * SECURE SERVER ACTIONS USING SERVICE ROLE KEY
 * ==========================================
 * These actions execute 100% on the server side and use the getSupabaseAdmin client
 * which utilizes the SUPABASE_SERVICE_ROLE_KEY to bypass RLS policies.
 * 
 * Safe fallback is handled: if any operation fails, it throws an error that
 * is caught by the dataService caller, which will then fall back to LocalStorage.
 */

// --- DRIVER ACTIONS ---

export async function dbGetDrivers(): Promise<Driver[]> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("drivers")
    .select("*")
    .order("name", { ascending: true })
  
  if (error) throw error
  return data as Driver[]
}

export async function dbSaveDriver(driver: Driver): Promise<Driver> {
  const supabase = getSupabaseAdmin()
  const isNew = !driver.id
  const finalDriver = {
    ...driver,
    id: driver.id || crypto.randomUUID(),
    created_at: driver.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  if (isNew) {
    const { data, error } = await supabase
      .from("drivers")
      .insert([finalDriver])
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Insert failed")
    return data[0] as Driver
  } else {
    const { data, error } = await supabase
      .from("drivers")
      .update(finalDriver)
      .eq("id", finalDriver.id)
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Update failed")
    return data[0] as Driver
  }
}

export async function dbDeleteDriver(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from("drivers")
    .delete()
    .eq("id", id)
  
  if (error) throw error
  return true
}

export async function dbUpdateDriverStatus(
  id: string,
  status: "active" | "inactive" | "suspended",
  isAvailable: boolean
): Promise<Driver> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("drivers")
    .update({ status, is_available: isAvailable, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()

  if (error) throw error
  if (!data || data.length === 0) throw new Error("Driver not found")
  return data[0] as Driver
}

export async function dbAdjustDriverBalance(
  id: string,
  amount: number,
  notes?: string
): Promise<Driver> {
  const supabase = getSupabaseAdmin()
  
  // 1. Get current balance
  const { data: driverData, error: getErr } = await supabase
    .from("drivers")
    .select("balance")
    .eq("id", id)
    .single()
  
  if (getErr) throw getErr
  if (!driverData) throw new Error("Driver not found")

  const newBalance = Number(driverData.balance) + amount

  // 2. Update balance
  const { data, error: updateErr } = await supabase
    .from("drivers")
    .update({ balance: newBalance, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()

  if (updateErr) throw updateErr
  if (!data || data.length === 0) throw new Error("Balance update failed")

  // 3. Log balance log / mutation
  await supabase.from("driver_balance_logs").insert([
    {
      driver_id: id,
      amount,
      transaction_type: "adjustment",
      notes: notes || "Penyesuaian saldo manual oleh admin.",
    },
  ])

  return data[0] as Driver
}

// --- SERVICE ACTIONS ---

export async function dbGetServices(): Promise<Service[]> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .order("code", { ascending: true })

  if (error) throw error
  return data as Service[]
}

export async function dbSaveService(service: Service): Promise<Service> {
  const supabase = getSupabaseAdmin()
  const isNew = !service.id
  const finalService = {
    ...service,
    id: service.id || crypto.randomUUID(),
    created_at: service.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  if (isNew) {
    const { data, error } = await supabase
      .from("services")
      .insert([finalService])
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Insert failed")
    return data[0] as Service
  } else {
    const { data, error } = await supabase
      .from("services")
      .update(finalService)
      .eq("id", finalService.id)
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Update failed")
    return data[0] as Service
  }
}

export async function dbDeleteService(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", id)

  if (error) throw error
  return true
}

// --- PAYMENT METHOD ACTIONS ---

export async function dbGetPaymentMethods(): Promise<PaymentMethod[]> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("payment_methods")
    .select("*")
    .order("code", { ascending: true })

  if (error) throw error
  return data as PaymentMethod[]
}

export async function dbSavePaymentMethod(method: PaymentMethod): Promise<PaymentMethod> {
  const supabase = getSupabaseAdmin()
  const isNew = !method.id
  const finalMethod = {
    ...method,
    id: method.id || crypto.randomUUID(),
    created_at: method.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  if (isNew) {
    const { data, error } = await supabase
      .from("payment_methods")
      .insert([finalMethod])
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Insert failed")
    return data[0] as PaymentMethod
  } else {
    const { data, error } = await supabase
      .from("payment_methods")
      .update(finalMethod)
      .eq("id", finalMethod.id)
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Update failed")
    return data[0] as PaymentMethod
  }
}

export async function dbTogglePaymentMethod(code: string, isActive: boolean): Promise<PaymentMethod> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("payment_methods")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("code", code)
    .select()

  if (error) throw error
  if (!data || data.length === 0) throw new Error("Payment method not found")
  return data[0] as PaymentMethod
}

// --- APP SETTINGS ACTIONS ---

export async function dbGetAppSettings(): Promise<AppSetting[]> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("app_settings")
    .select("*")

  if (error) throw error
  return data as AppSetting[]
}

export async function dbSaveAppSettings(settings: AppSetting[]): Promise<AppSetting[]> {
  const supabase = getSupabaseAdmin()
  const promises = settings.map(s => 
    supabase
      .from("app_settings")
      .upsert({
        key: s.key,
        value: s.value,
        category: s.category,
        description: s.description,
        updated_at: new Date().toISOString()
      })
  )
  await Promise.all(promises)
  return settings
}

// --- ORDER ACTIONS ---

export async function dbGetOrders(): Promise<Order[]> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw error
  return data as Order[]
}

export async function dbSaveOrder(order: Order): Promise<Order> {
  const supabase = getSupabaseAdmin()
  const isNew = !order.id
  const finalOrder = {
    ...order,
    id: order.id || crypto.randomUUID(),
    created_at: order.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  if (isNew) {
    const { data, error } = await supabase
      .from("orders")
      .insert([finalOrder])
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Insert failed")
    return data[0] as Order
  } else {
    const { data, error } = await supabase
      .from("orders")
      .update(finalOrder)
      .eq("id", finalOrder.id)
      .select()
    if (error) throw error
    if (!data || data.length === 0) throw new Error("Update failed")
    return data[0] as Order
  }
}

export async function dbDeleteOrder(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from("orders")
    .delete()
    .eq("id", id)

  if (error) throw error
  return true
}

export async function dbUpdateOrderStatus(
  id: string,
  status: Order["status"],
  driverId?: string | null
): Promise<Order> {
  const supabase = getSupabaseAdmin()
  const updatePayload: Partial<Order> = {
    status,
    updated_at: new Date().toISOString(),
  }
  if (driverId !== undefined) {
    updatePayload.driver_id = driverId
    if (driverId) {
      updatePayload.assigned_at = new Date().toISOString()
    }
  }

  const { data, error } = await supabase
    .from("orders")
    .update(updatePayload)
    .eq("id", id)
    .select()

  if (error) throw error
  if (!data || data.length === 0) throw new Error("Order not found")
  return data[0] as Order
}

// --- WITHDRAWALS & MUTATIONS ACTIONS (SUPABASE BACKEND INTEGRATION) ---

export async function dbGetDriverMutations(driverId?: string): Promise<DriverMutation[]> {
  const supabase = getSupabaseAdmin()
  let query = supabase.from("driver_balance_logs").select("*")
  if (driverId) {
    query = query.eq("driver_id", driverId)
  }
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw error

  // Map to the frontend interface DriverMutation
  return (data || []).map((m: any) => ({
    id: m.id,
    driver_id: m.driver_id,
    amount: Math.abs(Number(m.amount)),
    type: Number(m.amount) >= 0 ? "credit" : "debit",
    category: m.transaction_type,
    reference_id: m.reference_id,
    notes: m.notes,
    created_at: m.created_at
  }))
}

export async function dbCreateDriverMutation(mutation: Omit<DriverMutation, "id" | "created_at">): Promise<DriverMutation> {
  const supabase = getSupabaseAdmin()
  const signedAmount = mutation.type === "credit" ? Math.abs(mutation.amount) : -Math.abs(mutation.amount)
  
  const { data, error } = await supabase
    .from("driver_balance_logs")
    .insert([
      {
        driver_id: mutation.driver_id,
        amount: signedAmount,
        transaction_type: mutation.category,
        reference_id: mutation.reference_id || null,
        notes: mutation.notes,
      }
    ])
    .select()

  if (error) throw error
  if (!data || data.length === 0) throw new Error("Create mutation failed")
  
  const m = data[0]
  return {
    id: m.id,
    driver_id: m.driver_id,
    amount: Math.abs(Number(m.amount)),
    type: Number(m.amount) >= 0 ? "credit" : "debit",
    category: m.transaction_type,
    reference_id: m.reference_id,
    notes: m.notes,
    created_at: m.created_at
  }
}

export async function dbGetWithdrawalRequests(driverId?: string): Promise<WithdrawalRequest[]> {
  const supabase = getSupabaseAdmin()
  let query = supabase.from("driver_withdrawals").select("*")
  if (driverId) {
    query = query.eq("driver_id", driverId)
  }
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw error

  return (data || []).map((w: any) => ({
    id: w.id,
    driver_id: w.driver_id,
    amount: Number(w.amount),
    bank_name: w.bank_name,
    account_number: w.account_number,
    account_name: w.account_name,
    status: w.status,
    created_at: w.created_at,
    processed_at: w.processed_at,
    processed_by: w.processed_by
  }))
}

export async function dbCreateWithdrawalRequest(req: Omit<WithdrawalRequest, "id" | "created_at" | "status" | "processed_at" | "processed_by">): Promise<WithdrawalRequest> {
  const supabase = getSupabaseAdmin()
  
  // 1. Get driver balance
  const { data: driverData, error: getErr } = await supabase
    .from("drivers")
    .select("balance")
    .eq("id", req.driver_id)
    .single()
  
  if (getErr) throw getErr
  if (!driverData) throw new Error("Driver not found")

  if (Number(driverData.balance) < req.amount) {
    throw new Error("Saldo tidak mencukupi untuk melakukan penarikan.")
  }

  // 2. Insert withdrawal request
  const { data, error } = await supabase
    .from("driver_withdrawals")
    .insert([
      {
        driver_id: req.driver_id,
        amount: req.amount,
        bank_name: req.bank_name,
        account_number: req.account_number,
        account_name: req.account_name,
        status: "pending"
      }
    ])
    .select()

  if (error) throw error
  if (!data || data.length === 0) throw new Error("Create withdrawal request failed")

  const w = data[0]

  // 3. Deduct driver's balance
  const newBalance = Number(driverData.balance) - req.amount
  await supabase
    .from("drivers")
    .update({ balance: newBalance, updated_at: new Date().toISOString() })
    .eq("id", req.driver_id)

  // 4. Create a debit mutation log
  await supabase.from("driver_balance_logs").insert([
    {
      driver_id: req.driver_id,
      amount: -req.amount,
      transaction_type: "withdraw",
      reference_id: w.id,
      notes: `Tarik tunai (Hold) via ${req.bank_name} ke rek ${req.account_number}`,
    }
  ])

  return {
    id: w.id,
    driver_id: w.driver_id,
    amount: Number(w.amount),
    bank_name: w.bank_name,
    account_number: w.account_number,
    account_name: w.account_name,
    status: w.status,
    created_at: w.created_at,
    processed_at: w.processed_at,
    processed_by: w.processed_by
  }
}

export async function dbApproveWithdrawalRequest(id: string, processedBy: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  
  // Update status to approved
  const { data, error } = await supabase
    .from("driver_withdrawals")
    .update({
      status: "approved",
      processed_at: new Date().toISOString(),
      processed_by: processedBy
    })
    .eq("id", id)
    .select()

  if (error) throw error
  if (!data || data.length === 0) return false

  const w = data[0]

  // Update the balance log notes
  await supabase
    .from("driver_balance_logs")
    .update({
      notes: `Tarik tunai via ${w.bank_name} (Disetujui oleh ${processedBy})`
    })
    .eq("reference_id", id)
    .eq("transaction_type", "withdraw")

  return true
}

export async function dbRejectWithdrawalRequest(id: string, processedBy: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  
  // 1. Get the withdrawal details
  const { data: wdData, error: getWdErr } = await supabase
    .from("driver_withdrawals")
    .select("*")
    .eq("id", id)
    .single()

  if (getWdErr) throw getWdErr
  if (!wdData) return false
  if (wdData.status !== "pending") return false

  // 2. Reject request
  const { error: updateWdErr } = await supabase
    .from("driver_withdrawals")
    .update({
      status: "rejected",
      processed_at: new Date().toISOString(),
      processed_by: processedBy
    })
    .eq("id", id)

  if (updateWdErr) throw updateWdErr

  // 3. Refund balance to the driver
  const { data: driverData, error: getDrvErr } = await supabase
    .from("drivers")
    .select("balance")
    .eq("id", wdData.driver_id)
    .single()

  if (getDrvErr) throw getDrvErr
  if (driverData) {
    const newBalance = Number(driverData.balance) + Number(wdData.amount)
    await supabase
      .from("drivers")
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq("id", wdData.driver_id)
  }

  // 4. Create refund log
  const shortId = getShortId(id)
  await supabase.from("driver_balance_logs").insert([
    {
      driver_id: wdData.driver_id,
      amount: Number(wdData.amount),
      transaction_type: "adjustment",
      reference_id: id,
      notes: `Pengembalian saldo tarik tunai ditolak (WD #${shortId})`,
    }
  ])

  return true
}
