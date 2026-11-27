export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      admin_profiles: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: { user_id?: string; created_at?: string };
      };
      categories: {
        Row: { id: string; slug: string; name_id: string; name_en: string; sort_order: number };
        Insert: { id?: string; slug: string; name_id: string; name_en: string; sort_order?: number };
        Update: { id?: string; slug?: string; name_id?: string; name_en?: string; sort_order?: number };
      };
      packages: {
        Row: {
          id: string;
          slug: string;
          category_id: string | null;
          name_id: string;
          name_en: string;
          summary_id: string;
          summary_en: string;
          deliverables_id: string[];
          deliverables_en: string[];
          base_price: number;
          base_days: number;
          is_monthly: boolean;
          rush_allowed: boolean;
          image_path: string | null;
          image_alt_id: string | null;
          image_alt_en: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["packages"]["Row"]> & {
          slug: string;
          name_id: string;
          name_en: string;
          summary_id: string;
          summary_en: string;
          base_price: number;
          base_days: number;
        };
        Update: Partial<Database["public"]["Tables"]["packages"]["Row"]>;
      };
      addons: {
        Row: {
          id: string;
          slug: string;
          name_id: string;
          name_en: string;
          description_id: string | null;
          description_en: string | null;
          price: number;
          extra_days: number;
          target_step_key: string;
          is_active: boolean;
        };
        Insert: Partial<Database["public"]["Tables"]["addons"]["Row"]> & {
          slug: string;
          name_id: string;
          name_en: string;
          price: number;
        };
        Update: Partial<Database["public"]["Tables"]["addons"]["Row"]>;
      };
      package_addons: {
        Row: { package_id: string; addon_id: string };
        Insert: { package_id: string; addon_id: string };
        Update: { package_id?: string; addon_id?: string };
      };
      timeline_steps: {
        Row: {
          id: string;
          package_id: string;
          step_key: "brief" | "design" | "build" | "review" | "launch" | "onboarding";
          label_id: string;
          label_en: string;
          days: number;
          sort_order: number;
        };
        Insert: Omit<Database["public"]["Tables"]["timeline_steps"]["Row"], "id"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["timeline_steps"]["Row"]>;
      };
      finder_questions: {
        Row: { id: string; sort_order: number; text_id: string; text_en: string };
        Insert: { id?: string; sort_order: number; text_id: string; text_en: string };
        Update: Partial<Database["public"]["Tables"]["finder_questions"]["Row"]>;
      };
      finder_options: {
        Row: {
          id: string;
          question_id: string;
          label_id: string;
          label_en: string;
          sort_order: number;
          budget_max: number | null;
          days_max: number | null;
        };
        Insert: Omit<Database["public"]["Tables"]["finder_options"]["Row"], "id"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["finder_options"]["Row"]>;
      };
      finder_weights: {
        Row: { option_id: string; package_id: string; points: number };
        Insert: { option_id: string; package_id: string; points: number };
        Update: { option_id?: string; package_id?: string; points?: number };
      };
      quotes: {
        Row: {
          id: string;
          code: string;
          request_id: string;
          package_id: string | null;
          package_snapshot: Json;
          addons_snapshot: Json;
          timeline_snapshot: Json;
          rush: boolean;
          pace: "rush" | "standard" | "flexible";
          payment_terms:
            | "dp_50_50"
            | "dp_30_70"
            | "milestone_30_40_30"
            | "phased_3x"
            | "full_100"
            | "monthly";
          target_budget: number | null;
          target_launch_date: string | null;
          tradeoff_codes: string[];
          negotiation_status: "none" | "requested" | "counter_sent" | "accepted" | "declined";
          agreed_total: number | null;
          agreed_days: number | null;
          agreed_payment_terms:
            | "dp_50_50"
            | "dp_30_70"
            | "milestone_30_40_30"
            | "phased_3x"
            | "full_100"
            | "monthly"
            | null;
          subtotal: number;
          rush_fee: number;
          total: number;
          delivery_days: number;
          locale: "id" | "en";
          session_id: string | null;
          status: "new" | "negotiating" | "contacted" | "won" | "closed";
          admin_note: string | null;
          lead_score: number | null;
          expires_at: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["quotes"]["Row"]> & {
          code: string;
          request_id: string;
          package_snapshot: Json;
          rush: boolean;
          subtotal: number;
          rush_fee: number;
          total: number;
          delivery_days: number;
          locale: "id" | "en";
        };
        Update: Partial<Database["public"]["Tables"]["quotes"]["Row"]>;
      };
      events: {
        Row: {
          id: number;
          session_id: string;
          name: string;
          props: Json;
          locale: "id" | "en" | null;
          path: string | null;
          created_at: string;
        };
        Insert: {
          session_id: string;
          name: string;
          props?: Json;
          locale?: "id" | "en" | null;
          path?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["events"]["Row"]>;
      };
      rate_limits: {
        Row: { key: string; window_start: string; hits: number };
        Insert: { key: string; window_start: string; hits?: number };
        Update: { key?: string; window_start?: string; hits?: number };
      };
    };
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      check_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: boolean;
      };
      funnel_counts: {
        Args: { p_from: string; p_to: string };
        Returns: { stage: string; sessions: number }[];
      };
      daily_sessions: {
        Args: { p_from: string; p_to: string };
        Returns: { visit_day: string; sessions: number }[];
      };
      top_packages: {
        Args: { p_from: string; p_to: string; p_limit?: number };
        Returns: { package_slug: string; sessions: number }[];
      };
      top_addons: {
        Args: { p_from: string; p_to: string; p_limit?: number };
        Returns: { addon_slug: string; addon_name_en: string; quote_count: number }[];
      };
      language_split: {
        Args: { p_from: string; p_to: string };
        Returns: { locale: string; sessions: number }[];
      };
      finder_results: {
        Args: { p_from: string; p_to: string };
        Returns: { package_slug: string; completions: number }[];
      };
    };
  };
}

