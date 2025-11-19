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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      bet_legs: {
        Row: {
          bet_id: string
          created_at: string
          game_info: string
          id: string
          market_label: string
          odd: number
          outcome_id: string
          outcome_label: string
        }
        Insert: {
          bet_id: string
          created_at?: string
          game_info: string
          id?: string
          market_label: string
          odd: number
          outcome_id: string
          outcome_label: string
        }
        Update: {
          bet_id?: string
          created_at?: string
          game_info?: string
          id?: string
          market_label?: string
          odd?: number
          outcome_id?: string
          outcome_label?: string
        }
        Relationships: []
      }
      bets: {
        Row: {
          created_at: string
          id: string
          odds: number
          potential_payout: number
          stake: number
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          odds: number
          potential_payout: number
          stake: number
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          odds?: number
          potential_payout?: number
          stake?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          away_team: string
          created_at: string
          home_team: string
          id: string
          league: string | null
          provider_id: string | null
          sport: string
          starts_at: string
        }
        Insert: {
          away_team: string
          created_at?: string
          home_team: string
          id?: string
          league?: string | null
          provider_id?: string | null
          sport: string
          starts_at: string
        }
        Update: {
          away_team?: string
          created_at?: string
          home_team?: string
          id?: string
          league?: string | null
          provider_id?: string | null
          sport?: string
          starts_at?: string
        }
        Relationships: []
      }
      idempotency_keys: {
        Row: {
          bet_id: string | null
          created_at: string
          expires_at: string
          id: string
          key: string
          user_id: string
        }
        Insert: {
          bet_id?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          key: string
          user_id: string
        }
        Update: {
          bet_id?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          key?: string
          user_id?: string
        }
        Relationships: []
      }
      markets: {
        Row: {
          created_at: string
          game_id: string
          id: string
          key: string
          label: string
        }
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          key: string
          label: string
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          key?: string
          label?: string
        }
        Relationships: [
          {
            foreignKeyName: "markets_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      outcomes: {
        Row: {
          created_at: string
          id: string
          label: string
          market_id: string
          odd: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          market_id: string
          odd: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          market_id?: string
          odd?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outcomes_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          balance: number
          created_at: string
          email: string
          id: string
          updated_at: string
        }
        Insert: {
          balance?: number
          created_at?: string
          email: string
          id?: string
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          email?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      bet_analytics: {
        Row: {
          date: string | null
          lost_bets: number | null
          net_profit: number | null
          pending_bets: number | null
          total_bets: number | null
          total_payout: number | null
          total_stake: number | null
          won_bets: number | null
        }
        Relationships: []
      }
      popular_markets: {
        Row: {
          avg_odds: number | null
          bet_count: number | null
          market_key: string | null
          market_label: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cleanup_expired_idempotency_keys: { Args: never; Returns: number }
      cleanup_old_games: { Args: never; Returns: number }
      get_user_stats: { Args: { user_id_param: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_bet: {
        Args: { legs: Json; stake_param: number; user_id_param: string }
        Returns: Json
      }
      place_bet_v2: {
        Args: {
          idempotency_key?: string
          legs: Json
          stake_param: number
          user_id_param: string
        }
        Returns: Json
      }
      settle_bet: {
        Args: {
          bet_id_param: string
          idempotency_key?: string
          is_win: boolean
        }
        Returns: Json
      }
      update_outcome_odds: {
        Args: { new_odd: number; outcome_id_param: string }
        Returns: Json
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
