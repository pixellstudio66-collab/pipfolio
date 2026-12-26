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
      ai_insights: {
        Row: {
          content: string
          created_at: string
          end_date: string | null
          id: string
          insight_type: string
          metadata: Json | null
          start_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          end_date?: string | null
          id?: string
          insight_type: string
          metadata?: Json | null
          start_date?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          end_date?: string | null
          id?: string
          insight_type?: string
          metadata?: Json | null
          start_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      backtest_trades: {
        Row: {
          backtest_id: string
          created_at: string
          direction: string
          entry_price: number
          exit_price: number | null
          id: string
          notes: string | null
          pnl: number | null
          position_size: number
          result: string | null
          risk_percent: number | null
          rr_ratio: number | null
          screenshot_url: string | null
          setup_type: string | null
          stop_loss: number | null
          symbol: string
          symbol_category: string | null
          take_profit: number | null
          trade_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backtest_id: string
          created_at?: string
          direction: string
          entry_price: number
          exit_price?: number | null
          id?: string
          notes?: string | null
          pnl?: number | null
          position_size: number
          result?: string | null
          risk_percent?: number | null
          rr_ratio?: number | null
          screenshot_url?: string | null
          setup_type?: string | null
          stop_loss?: number | null
          symbol: string
          symbol_category?: string | null
          take_profit?: number | null
          trade_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          backtest_id?: string
          created_at?: string
          direction?: string
          entry_price?: number
          exit_price?: number | null
          id?: string
          notes?: string | null
          pnl?: number | null
          position_size?: number
          result?: string | null
          risk_percent?: number | null
          rr_ratio?: number | null
          screenshot_url?: string | null
          setup_type?: string | null
          stop_loss?: number | null
          symbol?: string
          symbol_category?: string | null
          take_profit?: number | null
          trade_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "backtest_trades_backtest_id_fkey"
            columns: ["backtest_id"]
            isOneToOne: false
            referencedRelation: "backtests"
            referencedColumns: ["id"]
          },
        ]
      }
      backtests: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          name: string
          notes: string | null
          start_date: string | null
          strategy_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          name: string
          notes?: string | null
          start_date?: string | null
          strategy_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          name?: string
          notes?: string | null
          start_date?: string | null
          strategy_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      behavioral_checkins: {
        Row: {
          checkin_date: string
          confidence: number | null
          created_at: string
          energy: number | null
          focus: number | null
          id: string
          mood: number | null
          notes: string | null
          sleep_hours: number | null
          stress: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_date?: string
          confidence?: number | null
          created_at?: string
          energy?: number | null
          focus?: number | null
          id?: string
          mood?: number | null
          notes?: string | null
          sleep_hours?: number | null
          stress?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          checkin_date?: string
          confidence?: number | null
          created_at?: string
          energy?: number | null
          focus?: number | null
          id?: string
          mood?: number | null
          notes?: string | null
          sleep_hours?: number | null
          stress?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      broker_account_snapshots: {
        Row: {
          balance: number | null
          broker_account_id: string
          captured_at: string
          created_at: string
          currency: string | null
          equity: number | null
          floating_pnl: number | null
          free_margin: number | null
          id: string
          leverage: number | null
          margin: number | null
          margin_level: number | null
          open_positions_count: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          broker_account_id: string
          captured_at?: string
          created_at?: string
          currency?: string | null
          equity?: number | null
          floating_pnl?: number | null
          free_margin?: number | null
          id?: string
          leverage?: number | null
          margin?: number | null
          margin_level?: number | null
          open_positions_count?: number | null
          user_id: string
        }
        Update: {
          balance?: number | null
          broker_account_id?: string
          captured_at?: string
          created_at?: string
          currency?: string | null
          equity?: number | null
          floating_pnl?: number | null
          free_margin?: number | null
          id?: string
          leverage?: number | null
          margin?: number | null
          margin_level?: number | null
          open_positions_count?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broker_account_snapshots_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      broker_accounts: {
        Row: {
          account_name: string
          account_type: string
          balance: number | null
          broker_name: string | null
          connection_status: string | null
          connector_id: string | null
          created_at: string
          currency: string | null
          equity: number | null
          floating_pnl: number | null
          free_margin: number | null
          id: string
          is_active: boolean | null
          last_deal_time: string | null
          last_error: string | null
          last_sync_at: string | null
          leverage: number | null
          login_id: string | null
          margin: number | null
          margin_level: number | null
          metaapi_account_id: string | null
          open_positions_count: number | null
          platform: string
          server_name: string | null
          sync_source: string
          total_trades_imported: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_type?: string
          balance?: number | null
          broker_name?: string | null
          connection_status?: string | null
          connector_id?: string | null
          created_at?: string
          currency?: string | null
          equity?: number | null
          floating_pnl?: number | null
          free_margin?: number | null
          id?: string
          is_active?: boolean | null
          last_deal_time?: string | null
          last_error?: string | null
          last_sync_at?: string | null
          leverage?: number | null
          login_id?: string | null
          margin?: number | null
          margin_level?: number | null
          metaapi_account_id?: string | null
          open_positions_count?: number | null
          platform?: string
          server_name?: string | null
          sync_source?: string
          total_trades_imported?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_name?: string
          account_type?: string
          balance?: number | null
          broker_name?: string | null
          connection_status?: string | null
          connector_id?: string | null
          created_at?: string
          currency?: string | null
          equity?: number | null
          floating_pnl?: number | null
          free_margin?: number | null
          id?: string
          is_active?: boolean | null
          last_deal_time?: string | null
          last_error?: string | null
          last_sync_at?: string | null
          leverage?: number | null
          login_id?: string | null
          margin?: number | null
          margin_level?: number | null
          metaapi_account_id?: string | null
          open_positions_count?: number | null
          platform?: string
          server_name?: string | null
          sync_source?: string
          total_trades_imported?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broker_accounts_connector_id_fkey"
            columns: ["connector_id"]
            isOneToOne: false
            referencedRelation: "broker_connectors"
            referencedColumns: ["id"]
          },
        ]
      }
      broker_connectors: {
        Row: {
          broker_account_id: string | null
          connector_version: string | null
          created_at: string
          id: string
          is_active: boolean
          last_error: string | null
          last_heartbeat_at: string | null
          machine_id: string | null
          name: string
          status: string
          terminal_info: NonNullable<Json>
          token_hash: string
          token_prefix: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_account_id?: string | null
          connector_version?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_heartbeat_at?: string | null
          machine_id?: string | null
          name?: string
          status?: string
          terminal_info?: NonNullable<Json>
          token_hash: string
          token_prefix: string
          updated_at?: string
          user_id: string
        }
        Update: {
          broker_account_id?: string | null
          connector_version?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_heartbeat_at?: string | null
          machine_id?: string | null
          name?: string
          status?: string
          terminal_info?: NonNullable<Json>
          token_hash?: string
          token_prefix?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broker_connectors_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      broker_credentials: {
        Row: {
          broker_account_id: string
          created_at: string
          encrypted_password: string
          encryption_iv: string
          id: string
          is_investor: boolean
          login_id: string
          server_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_account_id: string
          created_at?: string
          encrypted_password: string
          encryption_iv: string
          id?: string
          is_investor?: boolean
          login_id: string
          server_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          broker_account_id?: string
          created_at?: string
          encrypted_password?: string
          encryption_iv?: string
          id?: string
          is_investor?: boolean
          login_id?: string
          server_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broker_credentials_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      broker_sync_jobs: {
        Row: {
          broker_account_id: string
          connector_id: string | null
          created_at: string
          deals_received: number
          error_message: string | null
          finished_at: string | null
          id: string
          job_kind: string
          orders_received: number
          positions_received: number
          range_from: string | null
          range_to: string | null
          started_at: string | null
          status: string
          trades_created: number
          trades_updated: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_account_id: string
          connector_id?: string | null
          created_at?: string
          deals_received?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          job_kind?: string
          orders_received?: number
          positions_received?: number
          range_from?: string | null
          range_to?: string | null
          started_at?: string | null
          status?: string
          trades_created?: number
          trades_updated?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          broker_account_id?: string
          connector_id?: string | null
          created_at?: string
          deals_received?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          job_kind?: string
          orders_received?: number
          positions_received?: number
          range_from?: string | null
          range_to?: string | null
          started_at?: string | null
          status?: string
          trades_created?: number
          trades_updated?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broker_sync_jobs_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "broker_sync_jobs_connector_id_fkey"
            columns: ["connector_id"]
            isOneToOne: false
            referencedRelation: "broker_connectors"
            referencedColumns: ["id"]
          },
        ]
      }
      broker_sync_logs: {
        Row: {
          broker_account_id: string | null
          context: NonNullable<Json>
          created_at: string
          id: string
          job_id: string | null
          level: string
          message: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_account_id?: string | null
          context?: NonNullable<Json>
          created_at?: string
          id?: string
          job_id?: string | null
          level?: string
          message: string
          user_id: string
        }
        Update: {
          broker_account_id?: string | null
          context?: NonNullable<Json>
          created_at?: string
          id?: string
          job_id?: string | null
          level?: string
          message?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broker_sync_logs_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "broker_sync_logs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "broker_sync_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_layouts: {
        Row: {
          chart_interval: string
          chart_theme: string
          created_at: string
          id: string
          is_default: boolean
          layout: string
          name: string
          panels: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chart_interval?: string
          chart_theme?: string
          created_at?: string
          id?: string
          is_default?: boolean
          layout?: string
          name?: string
          panels?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          chart_interval?: string
          chart_theme?: string
          created_at?: string
          id?: string
          is_default?: boolean
          layout?: string
          name?: string
          panels?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      community_profiles: {
        Row: {
          avatar_path: string | null
          bio: string
          created_at: string
          display_name: string
          id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          display_name?: string
          id: string
          username: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          display_name?: string
          id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      executions: {
        Row: {
          created_at: string
          executed_at: string
          external_id: string | null
          fee: number
          id: string
          price: number
          qty: number
          side: string
          trade_id: string
          updated_at: string
          user_id: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          executed_at: string
          external_id?: string | null
          fee?: number
          id?: string
          price: number
          qty: number
          side: string
          trade_id: string
          updated_at?: string
          user_id: string
          venue?: string | null
        }
        Update: {
          created_at?: string
          executed_at?: string
          external_id?: string | null
          fee?: number
          id?: string
          price?: number
          qty?: number
          side?: string
          trade_id?: string
          updated_at?: string
          user_id?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "executions_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_requests: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "community_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_requests_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "community_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_comments: {
        Row: {
          content: string
          created_at: string
          gallery_item_id: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          gallery_item_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          gallery_item_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gallery_comments_gallery_item_id_fkey"
            columns: ["gallery_item_id"]
            isOneToOne: false
            referencedRelation: "gallery_items"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_items: {
        Row: {
          comments_count: number | null
          created_at: string
          description: string | null
          file_url: string
          id: string
          is_private: boolean | null
          likes_count: number | null
          media_type: string
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          comments_count?: number | null
          created_at?: string
          description?: string | null
          file_url: string
          id?: string
          is_private?: boolean | null
          likes_count?: number | null
          media_type: string
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          views_count?: number | null
        }
        Update: {
          comments_count?: number | null
          created_at?: string
          description?: string | null
          file_url?: string
          id?: string
          is_private?: boolean | null
          likes_count?: number | null
          media_type?: string
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          views_count?: number | null
        }
        Relationships: []
      }
      gallery_likes: {
        Row: {
          created_at: string
          gallery_item_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gallery_item_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          gallery_item_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gallery_likes_gallery_item_id_fkey"
            columns: ["gallery_item_id"]
            isOneToOne: false
            referencedRelation: "gallery_items"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          end_date: string
          goal_type: string
          id: string
          start_date: string
          target_type: string
          target_value: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          goal_type: string
          id?: string
          start_date: string
          target_type: string
          target_value: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          goal_type?: string
          id?: string
          start_date?: string
          target_type?: string
          target_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          attachments: string[] | null
          content: string
          created_at: string
          entry_date: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: string[] | null
          content: string
          created_at?: string
          entry_date: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attachments?: string[] | null
          content?: string
          created_at?: string
          entry_date?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mt5_deals: {
        Row: {
          broker_account_id: string
          comment: string | null
          commission: number | null
          created_at: string
          deal_time: string
          deal_type: number | null
          entry_type: number | null
          fee: number | null
          id: string
          magic: number | null
          order_ticket: number | null
          position_id: number | null
          price: number | null
          profit: number | null
          raw: NonNullable<Json>
          reason: number | null
          swap: number | null
          symbol: string | null
          ticket: number
          user_id: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          broker_account_id: string
          comment?: string | null
          commission?: number | null
          created_at?: string
          deal_time: string
          deal_type?: number | null
          entry_type?: number | null
          fee?: number | null
          id?: string
          magic?: number | null
          order_ticket?: number | null
          position_id?: number | null
          price?: number | null
          profit?: number | null
          raw?: NonNullable<Json>
          reason?: number | null
          swap?: number | null
          symbol?: string | null
          ticket: number
          user_id: string
          volume?: number | null
        }
        Update: {
          broker_account_id?: string
          comment?: string | null
          commission?: number | null
          created_at?: string
          deal_time?: string
          deal_type?: number | null
          entry_type?: number | null
          fee?: number | null
          id?: string
          magic?: number | null
          order_ticket?: number | null
          position_id?: number | null
          price?: number | null
          profit?: number | null
          raw?: NonNullable<Json>
          reason?: number | null
          swap?: number | null
          symbol?: string | null
          ticket?: number
          user_id?: string
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mt5_deals_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      mt5_orders: {
        Row: {
          broker_account_id: string
          comment: string | null
          created_at: string
          id: string
          magic: number | null
          order_type: number | null
          position_id: number | null
          price_current: number | null
          price_open: number | null
          raw: NonNullable<Json>
          state: number | null
          stop_loss: number | null
          symbol: string | null
          take_profit: number | null
          ticket: number
          time_done: string | null
          time_setup: string | null
          user_id: string
          volume_current: number | null
          volume_initial: number | null
        }
        ComputedFields: never
        Insert: {
          broker_account_id: string
          comment?: string | null
          created_at?: string
          id?: string
          magic?: number | null
          order_type?: number | null
          position_id?: number | null
          price_current?: number | null
          price_open?: number | null
          raw?: NonNullable<Json>
          state?: number | null
          stop_loss?: number | null
          symbol?: string | null
          take_profit?: number | null
          ticket: number
          time_done?: string | null
          time_setup?: string | null
          user_id: string
          volume_current?: number | null
          volume_initial?: number | null
        }
        Update: {
          broker_account_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          magic?: number | null
          order_type?: number | null
          position_id?: number | null
          price_current?: number | null
          price_open?: number | null
          raw?: NonNullable<Json>
          state?: number | null
          stop_loss?: number | null
          symbol?: string | null
          take_profit?: number | null
          ticket?: number
          time_done?: string | null
          time_setup?: string | null
          user_id?: string
          volume_current?: number | null
          volume_initial?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mt5_orders_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      mt5_positions: {
        Row: {
          broker_account_id: string
          comment: string | null
          commission: number | null
          created_at: string
          id: string
          is_open: boolean
          magic: number | null
          position_type: number | null
          price_current: number | null
          price_open: number | null
          profit: number | null
          raw: NonNullable<Json>
          stop_loss: number | null
          swap: number | null
          symbol: string | null
          take_profit: number | null
          ticket: number
          time_open: string | null
          updated_at: string
          user_id: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          broker_account_id: string
          comment?: string | null
          commission?: number | null
          created_at?: string
          id?: string
          is_open?: boolean
          magic?: number | null
          position_type?: number | null
          price_current?: number | null
          price_open?: number | null
          profit?: number | null
          raw?: NonNullable<Json>
          stop_loss?: number | null
          swap?: number | null
          symbol?: string | null
          take_profit?: number | null
          ticket: number
          time_open?: string | null
          updated_at?: string
          user_id: string
          volume?: number | null
        }
        Update: {
          broker_account_id?: string
          comment?: string | null
          commission?: number | null
          created_at?: string
          id?: string
          is_open?: boolean
          magic?: number | null
          position_type?: number | null
          price_current?: number | null
          price_open?: number | null
          profit?: number | null
          raw?: NonNullable<Json>
          stop_loss?: number | null
          swap?: number | null
          symbol?: string | null
          take_profit?: number | null
          ticket?: number
          time_open?: string | null
          updated_at?: string
          user_id?: string
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mt5_positions_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      pnl_snapshots: {
        Row: {
          created_at: string
          id: number
          running_pnl: number
          running_price: number
          trade_id: string
          ts: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          running_pnl: number
          running_price: number
          trade_id: string
          ts: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          running_pnl?: number
          running_price?: number
          trade_id?: string
          ts?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pnl_snapshots_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      price_ticks: {
        Row: {
          close: number
          created_at: string
          high: number
          id: number
          low: number
          open: number
          source: string
          symbol: string
          timeframe: string
          ts: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          close: number
          created_at?: string
          high: number
          id?: number
          low: number
          open: number
          source: string
          symbol: string
          timeframe: string
          ts: string
          volume?: number | null
        }
        Update: {
          close?: number
          created_at?: string
          high?: number
          id?: number
          low?: number
          open?: number
          source?: string
          symbol?: string
          timeframe?: string
          ts?: string
          volume?: number | null
        }
        Relationships: []
      }
      profile_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "community_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "community_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      prop_firm_challenges: {
        Row: {
          account_size: number
          created_at: string
          current_balance: number
          end_date: string | null
          firm: string | null
          id: string
          max_daily_dd_pct: number
          max_total_dd_pct: number
          name: string
          notes: string | null
          phase: string
          profit_target_pct: number
          start_date: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_size?: number
          created_at?: string
          current_balance?: number
          end_date?: string | null
          firm?: string | null
          id?: string
          max_daily_dd_pct?: number
          max_total_dd_pct?: number
          name: string
          notes?: string | null
          phase?: string
          profit_target_pct?: number
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_size?: number
          created_at?: string
          current_balance?: number
          end_date?: string | null
          firm?: string | null
          id?: string
          max_daily_dd_pct?: number
          max_total_dd_pct?: number
          name?: string
          notes?: string | null
          phase?: string
          profit_target_pct?: number
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      risk_settings: {
        Row: {
          account_balance: number
          created_at: string
          daily_loss_limit_percent: number
          id: string
          leverage: number
          max_position_size_percent: number
          max_risk_per_trade_percent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_balance?: number
          created_at?: string
          daily_loss_limit_percent?: number
          id?: string
          leverage?: number
          max_position_size_percent?: number
          max_risk_per_trade_percent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          account_balance?: number
          created_at?: string
          daily_loss_limit_percent?: number
          id?: string
          leverage?: number
          max_position_size_percent?: number
          max_risk_per_trade_percent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      share_links: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          password_hash: string | null
          permission: string
          resource_id: string | null
          resource_type: string
          revoked: boolean
          settings: NonNullable<Json>
          title: string | null
          token: string
          updated_at: string
          user_id: string
          views_count: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          password_hash?: string | null
          permission?: string
          resource_id?: string | null
          resource_type: string
          revoked?: boolean
          settings?: NonNullable<Json>
          title?: string | null
          token?: string
          updated_at?: string
          user_id: string
          views_count?: number
          visibility?: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          password_hash?: string | null
          permission?: string
          resource_id?: string | null
          resource_type?: string
          revoked?: boolean
          settings?: NonNullable<Json>
          title?: string | null
          token?: string
          updated_at?: string
          user_id?: string
          views_count?: number
          visibility?: string
        }
        Relationships: []
      }
      strategies: {
        Row: {
          category: string | null
          content: string | null
          created_at: string
          file_url: string | null
          folder_id: string | null
          id: string
          is_favorite: boolean | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string
          file_url?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string
          file_url?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategies_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "strategy_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      strategy_folders: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          parent_folder_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          parent_folder_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          parent_folder_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategy_folders_parent_folder_id_fkey"
            columns: ["parent_folder_id"]
            isOneToOne: false
            referencedRelation: "strategy_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_annotations: {
        Row: {
          created_at: string
          id: string
          kind: string
          note: string | null
          timestamp_ms: number
          trade_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          timestamp_ms?: number
          trade_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          timestamp_ms?: number
          trade_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_annotations_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      trades: {
        Row: {
          broker_account_id: string | null
          commission: number | null
          created_at: string
          emotion_tag: string | null
          entry_date: string
          entry_price: number
          entry_time: string | null
          exit_date: string | null
          exit_price: number | null
          exit_time: string | null
          fees: number | null
          id: string
          instrument: string
          lessons_learned: string | null
          magic_number: string | null
          market_condition: string | null
          mistake_tags: string[] | null
          notes: string | null
          position_size: number
          position_type: string | null
          reason: string | null
          screenshot_after: string | null
          screenshot_before: string | null
          session_tag: string | null
          setup_description: string | null
          source: string | null
          stop_loss: number | null
          strategy_tag: string | null
          swap: number | null
          target: number | null
          trade_duration_minutes: number | null
          trade_grade: string | null
          trade_quality_rating: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_account_id?: string | null
          commission?: number | null
          created_at?: string
          emotion_tag?: string | null
          entry_date: string
          entry_price: number
          entry_time?: string | null
          exit_date?: string | null
          exit_price?: number | null
          exit_time?: string | null
          fees?: number | null
          id?: string
          instrument: string
          lessons_learned?: string | null
          magic_number?: string | null
          market_condition?: string | null
          mistake_tags?: string[] | null
          notes?: string | null
          position_size: number
          position_type?: string | null
          reason?: string | null
          screenshot_after?: string | null
          screenshot_before?: string | null
          session_tag?: string | null
          setup_description?: string | null
          source?: string | null
          stop_loss?: number | null
          strategy_tag?: string | null
          swap?: number | null
          target?: number | null
          trade_duration_minutes?: number | null
          trade_grade?: string | null
          trade_quality_rating?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          broker_account_id?: string | null
          commission?: number | null
          created_at?: string
          emotion_tag?: string | null
          entry_date?: string
          entry_price?: number
          entry_time?: string | null
          exit_date?: string | null
          exit_price?: number | null
          exit_time?: string | null
          fees?: number | null
          id?: string
          instrument?: string
          lessons_learned?: string | null
          magic_number?: string | null
          market_condition?: string | null
          mistake_tags?: string[] | null
          notes?: string | null
          position_size?: number
          position_type?: string | null
          reason?: string | null
          screenshot_after?: string | null
          screenshot_before?: string | null
          session_tag?: string | null
          setup_description?: string | null
          source?: string | null
          stop_loss?: number | null
          strategy_tag?: string | null
          swap?: number | null
          target?: number | null
          trade_duration_minutes?: number | null
          trade_grade?: string | null
          trade_quality_rating?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_broker_account_id_fkey"
            columns: ["broker_account_id"]
            isOneToOne: false
            referencedRelation: "broker_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          occurred_at: string
          payload: NonNullable<Json>
          trade_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          occurred_at?: string
          payload?: NonNullable<Json>
          trade_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: NonNullable<Json>
          trade_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_events_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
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
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_share_view: { Args: { _token: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
