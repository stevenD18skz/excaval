// Generado desde la base (Supabase MCP `generate_typescript_types`) el 2026-12-13 (se quitaron Relationships y ComputedFields, que la app no usa).
// No editar a mano: volver a generar después de cada migración.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      attachments: {
        Row: {
          created_at: string
          id: string
          mime_type: string
          object_key: string
          obligation_id: string | null
          org_id: string
          settlement_id: string | null
          size_bytes: number
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          id?: string
          mime_type: string
          object_key: string
          obligation_id?: string | null
          org_id: string
          settlement_id?: string | null
          size_bytes: number
          uploaded_by: string
        }
        Update: {
          created_at?: string
          id?: string
          mime_type?: string
          object_key?: string
          obligation_id?: string | null
          org_id?: string
          settlement_id?: string | null
          size_bytes?: number
          uploaded_by?: string
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          entity: string
          entity_id: string
          id: number
          occurred_at: string
          org_id: string
          reason: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          entity: string
          entity_id: string
          id?: never
          occurred_at?: string
          org_id: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          entity?: string
          entity_id?: string
          id?: never
          occurred_at?: string
          org_id?: string
          reason?: string | null
        }
        Relationships: []
      }
      machine_status_log: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: number
          location: string | null
          machine_id: string
          org_id: string
          party_id: string | null
          status: Database["public"]["Enums"]["machine_status"]
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: never
          location?: string | null
          machine_id: string
          org_id: string
          party_id?: string | null
          status: Database["public"]["Enums"]["machine_status"]
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: never
          location?: string | null
          machine_id?: string
          org_id?: string
          party_id?: string | null
          status?: Database["public"]["Enums"]["machine_status"]
        }
        Relationships: []
      }
      machines: {
        Row: {
          assigned_party_id: string | null
          code: string
          id: string
          location: string
          meter_reading: number | null
          meter_unit: string
          name: string
          org_id: string
          photo_key: string | null
          public_description: string
          sort_order: number
          specs: Json
          status: Database["public"]["Enums"]["machine_status"]
          status_since: string
          suggested_rate_cop: number
          type: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          assigned_party_id?: string | null
          code: string
          id?: string
          location?: string
          meter_reading?: number | null
          meter_unit?: string
          name: string
          org_id: string
          photo_key?: string | null
          public_description?: string
          sort_order?: number
          specs?: Json
          status?: Database["public"]["Enums"]["machine_status"]
          status_since?: string
          suggested_rate_cop?: number
          type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assigned_party_id?: string | null
          code?: string
          id?: string
          location?: string
          meter_reading?: number | null
          meter_unit?: string
          name?: string
          org_id?: string
          photo_key?: string | null
          public_description?: string
          sort_order?: number
          specs?: Json
          status?: Database["public"]["Enums"]["machine_status"]
          status_since?: string
          suggested_rate_cop?: number
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      maintenance_records: {
        Row: {
          created_at: string
          created_by: string
          estimated_days: number
          finished_on: string | null
          id: string
          machine_id: string
          obligation_id: string | null
          org_id: string
          reason: string
          started_on: string
        }
        Insert: {
          created_at?: string
          created_by: string
          estimated_days: number
          finished_on?: string | null
          id?: string
          machine_id: string
          obligation_id?: string | null
          org_id: string
          reason: string
          started_on: string
        }
        Update: {
          created_at?: string
          created_by?: string
          estimated_days?: number
          finished_on?: string | null
          id?: string
          machine_id?: string
          obligation_id?: string | null
          org_id?: string
          reason?: string
          started_on?: string
        }
        Relationships: []
      }
      memberships: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          machine_id: string | null
          party_id: string | null
          org_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          org_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          org_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      collection_attempts: {
        Row: {
          channel: string
          created_at: string
          id: string
          obligation_id: string
          org_id: string
          user_id: string
        }
        Insert: { [key: string]: unknown }
        Update: { [key: string]: unknown }
        Relationships: []
      }
      meter_readings: {
        Row: {
          created_at: string
          id: string
          machine_id: string
          note: string | null
          org_id: string
          read_on: string
          reading: number
          recorded_by: string
        }
        Insert: { [key: string]: unknown }
        Update: { [key: string]: unknown }
        Relationships: []
      }
      machine_documents: {
        Row: {
          created_at: string
          created_by: string
          expires_on: string
          id: string
          kind: Database["public"]["Enums"]["machine_document_kind"]
          label: string | null
          machine_id: string
          mime_type: string | null
          object_key: string | null
          org_id: string
          replaced_at: string | null
          replaced_by: string | null
        }
        Insert: { [key: string]: unknown }
        Update: { [key: string]: unknown }
        Relationships: []
      }
      machine_incidents: {
        Row: {
          created_at: string
          description: string
          id: string
          kind: Database["public"]["Enums"]["incident_kind"]
          machine_id: string
          machine_stopped: boolean
          mime_type: string | null
          object_key: string | null
          org_id: string
          reported_by: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
        }
        Insert: { [key: string]: unknown }
        Update: { [key: string]: unknown }
        Relationships: []
      }
      monthly_closures: {
        Row: {
          closed_at: string
          closed_by: string
          month_start: string
          org_id: string
          reopen_reason: string | null
          reopened_at: string | null
          reopened_by: string | null
        }
        Insert: {
          closed_at?: string
          closed_by: string
          month_start: string
          org_id: string
          reopen_reason?: string | null
          reopened_at?: string | null
          reopened_by?: string | null
        }
        Update: {
          closed_at?: string
          closed_by?: string
          month_start?: string
          org_id?: string
          reopen_reason?: string | null
          reopened_at?: string | null
          reopened_by?: string | null
        }
        Relationships: []
      }
      obligations: {
        Row: {
          amount_cop: number
          approved_at: string | null
          approved_by: string | null
          category: Database["public"]["Enums"]["expense_category"] | null
          concept: string
          created_at: string
          created_by: string
          direction: Database["public"]["Enums"]["obligation_direction"]
          due_on: string
          id: string
          issued_on: string
          machine_id: string | null
          needs_approval: boolean
          org_id: string
          paper_support: boolean
          party_id: string | null
          payroll_period: unknown
          recurrence_id: string | null
          reference: string | null
          rejected: boolean
          request_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          needs_approval?: boolean
          recurrence_id?: string | null
          rejected?: boolean
          request_id?: string | null
          amount_cop: number
          category?: Database["public"]["Enums"]["expense_category"] | null
          concept: string
          created_at?: string
          created_by: string
          direction: Database["public"]["Enums"]["obligation_direction"]
          due_on: string
          id?: string
          issued_on: string
          machine_id?: string | null
          org_id: string
          paper_support?: boolean
          party_id?: string | null
          payroll_period?: unknown
          reference?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          needs_approval?: boolean
          recurrence_id?: string | null
          rejected?: boolean
          request_id?: string | null
          amount_cop?: number
          category?: Database["public"]["Enums"]["expense_category"] | null
          concept?: string
          created_at?: string
          created_by?: string
          direction?: Database["public"]["Enums"]["obligation_direction"]
          due_on?: string
          id?: string
          issued_on?: string
          machine_id?: string | null
          org_id?: string
          paper_support?: boolean
          party_id?: string | null
          payroll_period?: unknown
          reference?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: []
      }
      organizations: {
        Row: {
          approval_threshold_cop: number | null
          created_at: string
          id: string
          name: string
          opening_cash_cop: number | null
          opening_cash_on: string | null
        }
        Insert: {
          approval_threshold_cop?: number | null
          created_at?: string
          id?: string
          name: string
          opening_cash_cop?: number | null
          opening_cash_on?: string | null
        }
        Update: {
          approval_threshold_cop?: number | null
          created_at?: string
          id?: string
          name?: string
          opening_cash_cop?: number | null
          opening_cash_on?: string | null
        }
        Relationships: []
      }
      parties: {
        Row: {
          active: boolean
          contact_name: string | null
          created_at: string
          id: string
          job_title: string | null
          kind: Database["public"]["Enums"]["party_kind"]
          name: string
          org_id: string
          payroll_amount_cop: number | null
          phone: string | null
          tax_id: string | null
        }
        Insert: {
          active?: boolean
          contact_name?: string | null
          created_at?: string
          id?: string
          job_title?: string | null
          kind: Database["public"]["Enums"]["party_kind"]
          name: string
          org_id: string
          payroll_amount_cop?: number | null
          phone?: string | null
          tax_id?: string | null
        }
        Update: {
          active?: boolean
          contact_name?: string | null
          created_at?: string
          id?: string
          job_title?: string | null
          kind?: Database["public"]["Enums"]["party_kind"]
          name?: string
          org_id?: string
          payroll_amount_cop?: number | null
          phone?: string | null
          tax_id?: string | null
        }
        Relationships: []
      }
      quotes: {
        Row: {
          created_at: string
          created_by: string
          customer_name: string
          hours: number
          id: string
          machine_id: string
          org_id: string
          party_id: string | null
          quoted_on: string
          rate_cop: number
        }
        Insert: {
          created_at?: string
          created_by: string
          customer_name?: string
          hours: number
          id?: string
          machine_id: string
          org_id: string
          party_id?: string | null
          quoted_on: string
          rate_cop: number
        }
        Update: {
          created_at?: string
          created_by?: string
          customer_name?: string
          hours?: number
          id?: string
          machine_id?: string
          org_id?: string
          party_id?: string | null
          quoted_on?: string
          rate_cop?: number
        }
        Relationships: []
      }
      recurrences: {
        Row: {
          active: boolean
          amount_cop: number
          anchor_on: string
          approved_at: string | null
          approved_by: string | null
          category: Database["public"]["Enums"]["expense_category"]
          concept: string
          created_at: string
          created_by: string
          ends_on: string | null
          frequency: Database["public"]["Enums"]["recurrence_frequency"]
          id: string
          machine_id: string | null
          needs_approval: boolean
          org_id: string
          party_id: string | null
        }
        Insert: {
          amount_cop: number
          anchor_on: string
          category: Database["public"]["Enums"]["expense_category"]
          concept: string
          created_by: string
          frequency: Database["public"]["Enums"]["recurrence_frequency"]
          org_id: string
          [key: string]: unknown
        }
        Update: {
          [key: string]: unknown
        }
        Relationships: []
      }
      settlements: {
        Row: {
          amount_cop: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          needs_review: boolean
          note: string | null
          obligation_id: string
          occurred_on: string
          org_id: string
          recorded_by: string
          request_id: string
          reverses_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
        }
        Insert: {
          amount_cop: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          needs_review?: boolean
          note?: string | null
          obligation_id: string
          occurred_on: string
          org_id: string
          recorded_by: string
          request_id: string
          reverses_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          amount_cop?: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          needs_review?: boolean
          note?: string | null
          obligation_id?: string
          occurred_on?: string
          org_id?: string
          recorded_by?: string
          request_id?: string
          reverses_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Relationships: []
      }
      void_requests: {
        Row: {
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          entity: string
          entity_id: string
          id: string
          org_id: string
          reason: string
          requested_at: string
          requested_by: string
        }
        Insert: {
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          entity: string
          entity_id: string
          id?: string
          org_id: string
          reason: string
          requested_at?: string
          requested_by: string
        }
        Update: {
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          entity?: string
          entity_id?: string
          id?: string
          org_id?: string
          reason?: string
          requested_at?: string
          requested_by?: string
        }
        Relationships: []
      }
    }
    Views: {
      obligation_balances: {
        Row: {
          amount_cop: number | null
          balance_cop: number | null
          direction: Database["public"]["Enums"]["obligation_direction"] | null
          id: string | null
          org_id: string | null
          paid_cop: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_machine_document: {
        Args: {
          p_expires_on: string
          p_kind: Database["public"]["Enums"]["machine_document_kind"]
          p_label?: string
          p_machine_id: string
          p_mime_type?: string
          p_object_key?: string
        }
        Returns: string
      }
      operator_fuel: {
        Args: {
          p_amount_cop: number
          p_gallons: number
          p_machine_id: string
          p_mime_type?: string
          p_object_key?: string
          p_request_id: string
          p_size_bytes?: number
        }
        Returns: string
      }
      operator_home: { Args: Record<PropertyKey, never>; Returns: Json }
      record_meter_reading: {
        Args: { p_machine_id: string; p_note?: string; p_read_on?: string; p_reading: number }
        Returns: string
      }
      remove_machine_document: { Args: { p_document_id: string }; Returns: undefined }
      report_incident: {
        Args: {
          p_description: string
          p_kind: Database["public"]["Enums"]["incident_kind"]
          p_machine_id: string
          p_machine_stopped?: boolean
          p_mime_type?: string
          p_object_key?: string
        }
        Returns: string
      }
      resolve_incident: { Args: { p_incident_id: string; p_resolution?: string }; Returns: undefined }
      delete_push_subscription: { Args: { p_endpoint: string }; Returns: undefined }
      log_collection_attempt: {
        Args: { p_channel?: string; p_obligation_id: string }
        Returns: undefined
      }
      push_public_key: { Args: Record<PropertyKey, never>; Returns: string }
      save_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string; p_user_agent?: string }
        Returns: undefined
      }
      send_test_push: { Args: Record<PropertyKey, never>; Returns: undefined }
      add_attachment: {
        Args: {
          p_mime_type: string
          p_object_key: string
          p_obligation_id: string
          p_settlement_id?: string
          p_size_bytes: number
        }
        Returns: string
      }
      approve_obligation: {
        Args: { p_obligation_id: string }
        Returns: undefined
      }
      close_month: { Args: { p_month_start: string }; Returns: undefined }
      create_expense: {
        Args: {
          p_amount_cop: number
          p_category: Database["public"]["Enums"]["expense_category"]
          p_concept: string
          p_machine_id?: string
          p_method?: Database["public"]["Enums"]["payment_method"]
          p_occurred_on?: string
          p_paper_support?: boolean
          p_party_id?: string
          p_request_id: string
        }
        Returns: string
      }
      create_party: {
        Args: {
          p_contact_name?: string
          p_job_title?: string
          p_kind: Database["public"]["Enums"]["party_kind"]
          p_name: string
          p_payroll_amount_cop?: number
          p_phone?: string
          p_tax_id?: string
        }
        Returns: string
      }
      create_quote: {
        Args: {
          p_customer_name: string
          p_hours: number
          p_machine_id: string
          p_party_id?: string
          p_rate_cop: number
        }
        Returns: string
      }
      create_payable: {
        Args: {
          p_amount_cop: number
          p_category: Database["public"]["Enums"]["expense_category"]
          p_concept: string
          p_due_on: string
          p_frequency?: Database["public"]["Enums"]["recurrence_frequency"]
          p_machine_id?: string
          p_party_id?: string
          p_reference?: string
          p_request_id: string
        }
        Returns: string
      }
      ensure_installments: { Args: Record<PropertyKey, never>; Returns: number }
      pay_payroll_period: {
        Args: { p_period_start: string; p_request_id: string }
        Returns: number
      }
      reject_obligation: {
        Args: { p_obligation_id: string; p_reason: string }
        Returns: undefined
      }
      stop_recurrence: { Args: { p_recurrence_id: string }; Returns: undefined }
      update_party: {
        Args: {
          p_contact_name?: string
          p_name: string
          p_party_id: string
          p_phone?: string
        }
        Returns: undefined
      }
      create_receivable: {
        Args: {
          p_amount_cop: number
          p_concept: string
          p_due_on: string
          p_issued_on: string
          p_machine_id?: string
          p_paper_support?: boolean
          p_party_id: string
          p_reference?: string
          p_request_id?: string
        }
        Returns: string
      }
      decide_void_request: {
        Args: { p_approve: boolean; p_request_id: string }
        Returns: undefined
      }
      pay_payroll: {
        Args: {
          p_period_start: string
          p_request_id: string
          p_worker_id: string
        }
        Returns: string
      }
      record_settlement: {
        Args: {
          p_amount_cop: number
          p_method?: Database["public"]["Enums"]["payment_method"]
          p_note?: string
          p_obligation_id: string
          p_occurred_on?: string
          p_request_id: string
        }
        Returns: string
      }
      reopen_month: {
        Args: { p_month_start: string; p_reason: string }
        Returns: undefined
      }
      request_void: {
        Args: { p_entity: string; p_entity_id: string; p_reason: string }
        Returns: string
      }
      reverse_settlement: {
        Args: { p_reason?: string; p_settlement_id: string }
        Returns: string
      }
      review_settlement: {
        Args: { p_settlement_id: string }
        Returns: undefined
      }
      set_machine_photo: {
        Args: { p_machine_id: string; p_photo_key: string }
        Returns: string
      }
      set_machine_status: {
        Args: {
          p_location?: string
          p_machine_id: string
          p_party_id?: string
          p_status: Database["public"]["Enums"]["machine_status"]
        }
        Returns: undefined
      }
      settle_in_full: {
        Args: { p_obligation_id: string; p_request_id: string }
        Returns: string
      }
      start_maintenance: {
        Args: {
          p_cost_cop: number
          p_estimated_days: number
          p_machine_id: string
          p_paper_support: boolean
          p_reason: string
          p_request_id: string
        }
        Returns: string
      }
      void_obligation: {
        Args: { p_obligation_id: string; p_reason?: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "owner" | "secretary" | "accountant" | "operator"
      expense_category:
        | "REPUESTO"
        | "REPARACION"
        | "COMBUSTIBLE"
        | "SUELDO"
        | "PARQUEADERO"
        | "CUOTA_CREDITO"
        | "SEGURO_SOAT"
        | "ARRIENDO"
        | "SERVICIOS"
        | "IMPUESTO"
        | "OTRO"
      machine_status: "WORKING" | "AVAILABLE" | "MAINTENANCE"
      obligation_direction: "receivable" | "payable"
      party_kind: "client" | "supplier" | "worker" | "other"
      payment_method: "efectivo" | "transferencia" | "otro"
      recurrence_frequency: "biweekly" | "monthly" | "yearly"
      machine_document_kind: "SOAT" | "TECNOMECANICA" | "POLIZA" | "OTRO"
      incident_kind: "DANO" | "FALLA" | "ACCIDENTE" | "OTRO"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof (PublicSchema["Tables"] & PublicSchema["Views"])> =
  (PublicSchema["Tables"] & PublicSchema["Views"])[T] extends { Row: infer R } ? R : never

export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]
