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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_calls: {
        Row: {
          cost_usd: number
          created_at: string
          credits: number
          device_id: string | null
          feature: string
          id: string
          model: string
          scenario: string | null
          tokens_in: number
          tokens_out: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost_usd?: number
          created_at?: string
          credits?: number
          device_id?: string | null
          feature: string
          id?: string
          model: string
          scenario?: string | null
          tokens_in?: number
          tokens_out?: number
          user_id?: string | null
        }
        Update: {
          cost_usd?: number
          created_at?: string
          credits?: number
          device_id?: string | null
          feature?: string
          id?: string
          model?: string
          scenario?: string | null
          tokens_in?: number
          tokens_out?: number
          user_id?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          borrow_amount: number
          cost_deep: number
          cost_general: number
          cost_revise: number
          cost_toolkit: number
          eco_mode: boolean
          free_quota_default: number
          guest_quota: number
          id: number
          model_deep: string
          model_free: string
          promptpay_id: string
          promptpay_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          borrow_amount?: number
          cost_deep?: number
          cost_general?: number
          cost_revise?: number
          cost_toolkit?: number
          eco_mode?: boolean
          free_quota_default?: number
          guest_quota?: number
          id?: number
          model_deep?: string
          model_free?: string
          promptpay_id?: string
          promptpay_name?: string
          updated_at?: string
        }
        Update: {
          borrow_amount?: number
          cost_deep?: number
          cost_general?: number
          cost_revise?: number
          cost_toolkit?: number
          eco_mode?: boolean
          free_quota_default?: number
          guest_quota?: number
          id?: number
          model_deep?: string
          model_free?: string
          promptpay_id?: string
          promptpay_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          created_at: string
          delta: number
          description: string | null
          feature: string | null
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          description?: string | null
          feature?: string | null
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          description?: string | null
          feature?: string | null
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_usage: {
        Row: {
          day: string
          free_used: number
          subject: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          free_used?: number
          subject: string
        }
        Update: {
          day?: string
          free_used?: number
          subject?: string
        }
        Relationships: []
      }
      flash_sales: {
        Row: {
          active: boolean
          created_at: string
          discount_percent: number
          ends_at: string
          id: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          discount_percent?: number
          ends_at?: string
          id?: string
          starts_at?: string
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          discount_percent?: number
          ends_at?: string
          id?: string
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          admin_note: string | null
          code: string | null
          coins: number
          created_at: string
          discount_thb: number
          id: string
          method: string
          package_id: string | null
          package_name: string
          paid_at: string | null
          price_thb: number
          slip_check: Json | null
          slip_hash: string | null
          slip_path: string | null
          slip_ref: string | null
          status: string
          total_thb: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          code?: string | null
          coins: number
          created_at?: string
          discount_thb?: number
          id?: string
          method?: string
          package_id?: string | null
          package_name: string
          paid_at?: string | null
          price_thb: number
          slip_check?: Json | null
          slip_hash?: string | null
          slip_path?: string | null
          slip_ref?: string | null
          status?: string
          total_thb: number
          user_id: string
        }
        Update: {
          admin_note?: string | null
          code?: string | null
          coins?: number
          created_at?: string
          discount_thb?: number
          id?: string
          method?: string
          package_id?: string | null
          package_name?: string
          paid_at?: string | null
          price_thb?: number
          slip_check?: Json | null
          slip_hash?: string | null
          slip_path?: string | null
          slip_ref?: string | null
          status?: string
          total_thb?: number
          user_id?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          active: boolean
          badge: string | null
          coins: number
          created_at: string
          description: string
          id: string
          kind: string
          name: string
          price_thb: number
          sort: number
          theme: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          badge?: string | null
          coins: number
          created_at?: string
          description?: string
          id?: string
          kind?: string
          name: string
          price_thb: number
          sort?: number
          theme?: string
        }
        Update: {
          active?: boolean
          badge?: string | null
          coins?: number
          created_at?: string
          description?: string
          id?: string
          kind?: string
          name?: string
          price_thb?: number
          sort?: number
          theme?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          ban_reason: string | null
          created_at: string
          display_name: string | null
          email: string | null
          free_quota_override: number | null
          id: string
          is_banned: boolean
          lifestyle: string[]
          notify_enabled: boolean
          persona_done: boolean
          problems: string[]
          tone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          ban_reason?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          free_quota_override?: number | null
          id: string
          is_banned?: boolean
          lifestyle?: string[]
          notify_enabled?: boolean
          persona_done?: boolean
          problems?: string[]
          tone?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          ban_reason?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          free_quota_override?: number | null
          id?: string
          is_banned?: boolean
          lifestyle?: string[]
          notify_enabled?: boolean
          persona_done?: boolean
          problems?: string[]
          tone?: string
          updated_at?: string
        }
        Relationships: []
      }
      promo_codes: {
        Row: {
          active: boolean
          amount: number
          code: string
          created_at: string
          expires_at: string | null
          kind: string
          max_uses: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount: number
          code: string
          created_at?: string
          expires_at?: string | null
          kind?: string
          max_uses?: number
          used_count?: number
        }
        Update: {
          active?: boolean
          amount?: number
          code?: string
          created_at?: string
          expires_at?: string | null
          kind?: string
          max_uses?: number
          used_count?: number
        }
        Relationships: []
      }
      promo_redemptions: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prompts: {
        Row: {
          key: string
          label: string
          system_prompt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          label: string
          system_prompt: string
          updated_at?: string
        }
        Update: {
          key?: string
          label?: string
          system_prompt?: string
          updated_at?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          category: string
          context: NonNullable<Json>
          created_at: string
          credits_used: number
          id: string
          mode: string
          problem: string
          rating: string | null
          result: NonNullable<Json>
          saved: boolean
          scenario: string
          title: string
          tool: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          context?: NonNullable<Json>
          created_at?: string
          credits_used?: number
          id?: string
          mode?: string
          problem?: string
          rating?: string | null
          result?: NonNullable<Json>
          saved?: boolean
          scenario?: string
          title?: string
          tool?: string | null
          user_id: string
        }
        Update: {
          category?: string
          context?: NonNullable<Json>
          created_at?: string
          credits_used?: number
          id?: string
          mode?: string
          problem?: string
          rating?: string | null
          result?: NonNullable<Json>
          saved?: boolean
          scenario?: string
          title?: string
          tool?: string | null
          user_id?: string
        }
        Relationships: []
      }
      usage_logs: {
        Row: {
          created_at: string
          detail: string | null
          device_id: string | null
          event: string
          flagged: boolean
          id: string
          ip: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          device_id?: string | null
          event: string
          flagged?: boolean
          id?: string
          ip?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          detail?: string | null
          device_id?: string | null
          event?: string
          flagged?: boolean
          id?: string
          ip?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          borrowed: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          borrowed?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          borrowed?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      apply_credit: {
        Args: {
          _delta: number
          _description: string
          _feature: string
          _kind: string
          _user: string
        }
        Returns: number
      }
      claim_first_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      consume_free: {
        Args: { _limit: number; _subject: string }
        Returns: number
      }
      consume_guest_quota: {
        Args: {
          _ip_limit: number
          _ip_subject: string
          _limit: number
          _subject: string
        }
        Returns: number
      }
      get_public_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          borrow_amount: number
          cost_deep: number
          cost_general: number
          cost_revise: number
          cost_toolkit: number
          free_quota_default: number
          guest_quota: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
