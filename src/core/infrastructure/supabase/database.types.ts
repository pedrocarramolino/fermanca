/**
 * Tipos de la base de datos, regenerados desde el proyecto Supabase
 * enlazado (fwfwqzpxhwwxodqyrfdx). No editar a mano: tras cada migración,
 * regenerar con el MCP de Supabase (`generate_typescript_types`) o con
 *   npx supabase gen types typescript --linked > src/core/infrastructure/supabase/database.types.ts
 */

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
      announcements: {
        Row: {
          author_id: string
          author_username: string
          body: string
          created_at: string
          id: string
        }
        Insert: {
          author_id: string
          author_username: string
          body: string
          created_at?: string
          id?: string
        }
        Update: {
          author_id?: string
          author_username?: string
          body?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      app_errors: {
        Row: {
          context: Json | null
          fingerprint: string
          first_seen_at: string
          last_emailed_at: string | null
          last_seen_at: string
          message: string
          occurrences: number
          path: string | null
          route: string | null
          source: string
          stack: string | null
          user_id: string | null
        }
        Insert: {
          context?: Json | null
          fingerprint: string
          first_seen_at?: string
          last_emailed_at?: string | null
          last_seen_at?: string
          message: string
          occurrences?: number
          path?: string | null
          route?: string | null
          source: string
          stack?: string | null
          user_id?: string | null
        }
        Update: {
          context?: Json | null
          fingerprint?: string
          first_seen_at?: string
          last_emailed_at?: string | null
          last_seen_at?: string
          message?: string
          occurrences?: number
          path?: string | null
          route?: string | null
          source?: string
          stack?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          created_at: string
          event_date: string
          id: string
          notified_at: string | null
          notify_at: string | null
          owner_id: string
          qstash_schedule_id: string | null
          title: string
        }
        Insert: {
          created_at?: string
          event_date: string
          id?: string
          notified_at?: string | null
          notify_at?: string | null
          owner_id: string
          qstash_schedule_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          event_date?: string
          id?: string
          notified_at?: string | null
          notify_at?: string | null
          owner_id?: string
          qstash_schedule_id?: string | null
          title?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string
          created_at: string
          id: string
          is_ghost: boolean
          kind: Database["public"]["Enums"]["category_kind"]
          name: string
          owner_id: string | null
          slug: string | null
        }
        Insert: {
          color: string
          created_at?: string
          id?: string
          is_ghost?: boolean
          kind: Database["public"]["Enums"]["category_kind"]
          name: string
          owner_id?: string | null
          slug?: string | null
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_ghost?: boolean
          kind?: Database["public"]["Enums"]["category_kind"]
          name?: string
          owner_id?: string | null
          slug?: string | null
        }
        Relationships: []
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          high_id: string | null
          id: string
          low_id: string | null
          requester_id: string
          responded_at: string | null
          status: string
        }
        Insert: {
          addressee_id: string
          created_at?: string
          high_id?: string | null
          id?: string
          low_id?: string | null
          requester_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          high_id?: string | null
          id?: string
          low_id?: string | null
          requester_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: []
      }
      group_activity_events: {
        Row: {
          actor_id: string
          created_at: string
          group_id: string
          id: string
          kind: string
          session_id: string | null
        }
        Insert: {
          actor_id: string
          created_at?: string
          group_id: string
          id?: string
          kind: string
          session_id?: string | null
        }
        Update: {
          actor_id?: string
          created_at?: string
          group_id?: string
          id?: string
          kind?: string
          session_id?: string | null
        }
        Relationships: []
      }
      group_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          group_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: []
      }
      group_weekly_goal_completions: {
        Row: {
          completed_at: string
          group_weekly_goal_id: string
          id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          group_weekly_goal_id: string
          id?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          group_weekly_goal_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      group_weekly_goals: {
        Row: {
          created_at: string
          group_id: string
          id: string
          target_days: number
          target_seconds: number
          week_start: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          target_days: number
          target_seconds: number
          week_start: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          target_days?: number
          target_seconds?: number
          week_start?: string
        }
        Relationships: []
      }
      groups: {
        Row: {
          created_at: string
          id: string
          invite_code: string
          kind: string
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invite_code: string
          kind: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invite_code?: string
          kind?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      push_opens: {
        Row: {
          id: number
          owner_id: string
          source: string
          opened_at: string
        }
        Insert: {
          id?: never
          owner_id: string
          source: string
          opened_at?: string
        }
        Update: {
          id?: never
          owner_id?: string
          source?: string
          opened_at?: string
        }
        Relationships: []
      }
      probespiel_event_solos: {
        Row: {
          event_id: string
          position: number
          solo_id: string
        }
        Insert: {
          event_id: string
          position?: number
          solo_id: string
        }
        Update: {
          event_id?: string
          position?: number
          solo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "probespiel_event_solos_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "probespiel_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "probespiel_event_solos_solo_id_fkey"
            columns: ["solo_id"]
            isOneToOne: false
            referencedRelation: "probespiel_solos"
            referencedColumns: ["id"]
          },
        ]
      }
      probespiel_events: {
        Row: {
          created_at: string
          event_date: string | null
          event_time: string | null
          finished: boolean
          id: string
          name: string
          notes: string | null
          notify: boolean
          owner_id: string
          place: string | null
          type: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          event_date?: string | null
          event_time?: string | null
          finished?: boolean
          id?: string
          name: string
          notes?: string | null
          notify?: boolean
          owner_id: string
          place?: string | null
          type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_date?: string | null
          event_time?: string | null
          finished?: boolean
          id?: string
          name?: string
          notes?: string | null
          notify?: boolean
          owner_id?: string
          place?: string | null
          type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      probespiel_solos: {
        Row: {
          composer: string | null
          created_at: string
          id: string
          notes: string | null
          owner_id: string
          section: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          composer?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          owner_id: string
          section?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          composer?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          owner_id?: string
          section?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      probespiel_study_sessions: {
        Row: {
          created_at: string
          id: string
          minutes: number | null
          mock_ok: boolean | null
          notes: string | null
          owner_id: string
          solo_id: string
          studied_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          minutes?: number | null
          mock_ok?: boolean | null
          notes?: string | null
          owner_id: string
          solo_id: string
          studied_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          minutes?: number | null
          mock_ok?: boolean | null
          notes?: string | null
          owner_id?: string
          solo_id?: string
          studied_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "probespiel_study_sessions_solo_id_fkey"
            columns: ["solo_id"]
            isOneToOne: false
            referencedRelation: "probespiel_solos"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          invite_code: string
          is_admin: boolean
          owner_id: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          invite_code: string
          is_admin?: boolean
          owner_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          invite_code?: string
          is_admin?: boolean
          owner_id?: string
          username?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          owner_id: string
          p256dh: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          owner_id: string
          p256dh: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          owner_id?: string
          p256dh?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          days_of_week: number[]
          enabled: boolean
          id: string
          last_fired_at: string | null
          owner_id: string
          qstash_schedule_id: string | null
          time_of_day: string
        }
        Insert: {
          created_at?: string
          days_of_week?: number[]
          enabled?: boolean
          id?: string
          last_fired_at?: string | null
          owner_id: string
          qstash_schedule_id?: string | null
          time_of_day: string
        }
        Update: {
          created_at?: string
          days_of_week?: number[]
          enabled?: boolean
          id?: string
          last_fired_at?: string | null
          owner_id?: string
          qstash_schedule_id?: string | null
          time_of_day?: string
        }
        Relationships: []
      }
      session_blocks: {
        Row: {
          actual_duration_seconds: number
          category_id: string
          color: string
          ended_at: string | null
          id: string
          name: string
          note: string | null
          paused_remaining_seconds: number | null
          phase_alert_sent: boolean
          phase_five_min_alert_sent: boolean
          phase_reminder_sent: boolean
          planned_duration_seconds: number
          position: number
          qstash_five_min_message_id: string | null
          qstash_message_id: string | null
          session_id: string
          solo_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["session_block_status"]
        }
        Insert: {
          actual_duration_seconds?: number
          category_id: string
          color: string
          ended_at?: string | null
          id?: string
          name: string
          note?: string | null
          paused_remaining_seconds?: number | null
          phase_alert_sent?: boolean
          phase_five_min_alert_sent?: boolean
          phase_reminder_sent?: boolean
          planned_duration_seconds: number
          position: number
          qstash_five_min_message_id?: string | null
          qstash_message_id?: string | null
          session_id: string
          solo_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["session_block_status"]
        }
        Update: {
          actual_duration_seconds?: number
          category_id?: string
          color?: string
          ended_at?: string | null
          id?: string
          name?: string
          note?: string | null
          paused_remaining_seconds?: number | null
          phase_alert_sent?: boolean
          phase_five_min_alert_sent?: boolean
          phase_reminder_sent?: boolean
          planned_duration_seconds?: number
          position?: number
          qstash_five_min_message_id?: string | null
          qstash_message_id?: string | null
          session_id?: string
          solo_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["session_block_status"]
        }
        Relationships: [
          {
            foreignKeyName: "session_blocks_solo_id_fkey"
            columns: ["solo_id"]
            isOneToOne: false
            referencedRelation: "probespiel_solos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_blocks_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_blocks_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_events: {
        Row: {
          actor_id: string
          actor_username: string
          created_at: string
          id: string
          session_id: string
          type: string
        }
        Insert: {
          actor_id: string
          actor_username: string
          created_at?: string
          id?: string
          session_id: string
          type: string
        }
        Update: {
          actor_id?: string
          actor_username?: string
          created_at?: string
          id?: string
          session_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_invites: {
        Row: {
          blocks: Json
          created_at: string
          id: string
          invitee_id: string
          invitee_session_id: string | null
          inviter_id: string
          inviter_session_id: string | null
          responded_at: string | null
          status: string
          template_id: string | null
        }
        Insert: {
          blocks: Json
          created_at?: string
          id?: string
          invitee_id: string
          invitee_session_id?: string | null
          inviter_id: string
          inviter_session_id?: string | null
          responded_at?: string | null
          status?: string
          template_id?: string | null
        }
        Update: {
          blocks?: Json
          created_at?: string
          id?: string
          invitee_id?: string
          invitee_session_id?: string | null
          inviter_id?: string
          inviter_session_id?: string | null
          responded_at?: string | null
          status?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_invites_invitee_session_id_fkey"
            columns: ["invitee_session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_invites_inviter_session_id_fkey"
            columns: ["inviter_session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_invites_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      session_share_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          owner_id: string
          session_share_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          owner_id: string
          session_share_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          owner_id?: string
          session_share_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_share_reactions_session_share_id_fkey"
            columns: ["session_share_id"]
            isOneToOne: false
            referencedRelation: "session_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      session_shares: {
        Row: {
          blocks: Json
          created_at: string
          id: string
          owner_avatar_url: string | null
          owner_id: string
          owner_username: string
          session_id: string
          started_at: string
          title: string | null
          total_duration_seconds: number
        }
        Insert: {
          blocks: Json
          created_at?: string
          id?: string
          owner_avatar_url?: string | null
          owner_id: string
          owner_username: string
          session_id: string
          started_at: string
          title?: string | null
          total_duration_seconds: number
        }
        Update: {
          blocks?: Json
          created_at?: string
          id?: string
          owner_avatar_url?: string | null
          owner_id?: string
          owner_username?: string
          session_id?: string
          started_at?: string
          title?: string | null
          total_duration_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "session_shares_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          actual_duration_seconds: number
          created_at: string
          ended_at: string | null
          final_note: string | null
          id: string
          linked_session_id: string | null
          linked_session_peer_username: string | null
          owner_id: string
          planned_duration_seconds: number
          started_at: string
          status: Database["public"]["Enums"]["session_status"]
          template_id: string | null
        }
        Insert: {
          actual_duration_seconds?: number
          created_at?: string
          ended_at?: string | null
          final_note?: string | null
          id?: string
          linked_session_id?: string | null
          linked_session_peer_username?: string | null
          owner_id: string
          planned_duration_seconds: number
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          template_id?: string | null
        }
        Update: {
          actual_duration_seconds?: number
          created_at?: string
          ended_at?: string | null
          final_note?: string | null
          id?: string
          linked_session_id?: string | null
          linked_session_peer_username?: string | null
          owner_id?: string
          planned_duration_seconds?: number
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_linked_session_id_fkey"
            columns: ["linked_session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      template_blocks: {
        Row: {
          category_id: string
          color: string
          created_at: string
          duration_seconds: number
          id: string
          name: string
          position: number
          solo_id: string | null
          template_id: string
        }
        Insert: {
          category_id: string
          color: string
          created_at?: string
          duration_seconds: number
          id?: string
          name: string
          position: number
          solo_id?: string | null
          template_id: string
        }
        Update: {
          category_id?: string
          color?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          name?: string
          position?: number
          solo_id?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_blocks_solo_id_fkey"
            columns: ["solo_id"]
            isOneToOne: false
            referencedRelation: "probespiel_solos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_blocks_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_blocks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      user_reports: {
        Row: {
          content_id: string | null
          context: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_id: string
          reporter_id: string | null
          resolved_at: string | null
          status: string
        }
        Insert: {
          content_id?: string | null
          context: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_id: string
          reporter_id?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          content_id?: string | null
          context?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_id?: string
          reporter_id?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          accent_color: string | null
          glass_intensity: number
          locale: string
          owner_id: string
          sound: Database["public"]["Enums"]["sound_choice"]
          theme: Database["public"]["Enums"]["theme_preference"]
          timezone: string
          updated_at: string
          vibration_enabled: boolean
          visual_alert_duration_ms: number
          volume: number
        }
        Insert: {
          accent_color?: string | null
          glass_intensity?: number
          locale?: string
          owner_id: string
          sound?: Database["public"]["Enums"]["sound_choice"]
          theme?: Database["public"]["Enums"]["theme_preference"]
          timezone?: string
          updated_at?: string
          vibration_enabled?: boolean
          visual_alert_duration_ms?: number
          volume?: number
        }
        Update: {
          accent_color?: string | null
          glass_intensity?: number
          locale?: string
          owner_id?: string
          sound?: Database["public"]["Enums"]["sound_choice"]
          theme?: Database["public"]["Enums"]["theme_preference"]
          timezone?: string
          updated_at?: string
          vibration_enabled?: boolean
          visual_alert_duration_ms?: number
          volume?: number
        }
        Relationships: []
      }
      weekly_goal_share_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          owner_id: string
          weekly_goal_share_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          owner_id: string
          weekly_goal_share_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          owner_id?: string
          weekly_goal_share_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_goal_share_reactions_weekly_goal_share_id_fkey"
            columns: ["weekly_goal_share_id"]
            isOneToOne: false
            referencedRelation: "weekly_goal_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_goal_shares: {
        Row: {
          created_at: string
          id: string
          owner_avatar_url: string | null
          owner_id: string
          owner_username: string
          practiced_days: number
          practiced_seconds: number
          streak_days: number
          target_days: number
          target_seconds: number
          week_start: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_avatar_url?: string | null
          owner_id: string
          owner_username: string
          practiced_days: number
          practiced_seconds: number
          streak_days: number
          target_days: number
          target_seconds: number
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_avatar_url?: string | null
          owner_id?: string
          owner_username?: string
          practiced_days?: number
          practiced_seconds?: number
          streak_days?: number
          target_days?: number
          target_seconds?: number
          week_start?: string
        }
        Relationships: []
      }
      weekly_goals: {
        Row: {
          completed: boolean
          created_at: string
          id: string
          owner_id: string
          target_days: number
          target_seconds: number
          week_start: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          id?: string
          owner_id: string
          target_days: number
          target_seconds: number
          week_start: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          id?: string
          owner_id?: string
          target_days?: number
          target_seconds?: number
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_due_broadcasts: {
        Args: { p_now?: string }
        Returns: {
          id: string
          title: string
          body: string
          url: string
        }[]
      }
      claim_probespiel_notices: {
        Args: { p_now?: string }
        Returns: {
          owner_id: string
          event_id: string
          name: string
          days_before: number
          total: number
          ready: number
          locale: string
        }[]
      }
      claim_reengagement_pushes: {
        Args: { p_now?: string; p_email_limit?: number }
        Returns: {
          owner_id: string
          stage: number
          channel: string
          days_away: number
          total_seconds: number
          session_count: number
          top_category: string | null
          locale: string
          username: string | null
          email: string | null
          unsubscribe_token: string | null
        }[]
      }
      record_push_open: {
        Args: { p_source: string }
        Returns: undefined
      }
      unsubscribe_emails: {
        Args: { p_token: string }
        Returns: boolean
      }
      reengagement_stats: {
        Args: { p_days?: number }
        Returns: {
          stage: number
          channel: string
          sent: number
          opened: number
          returned: number
        }[]
      }
      claim_due_notifications: {
        Args: { p_now?: string }
        Returns: {
          id: string
          kind: string
          owner_id: string
          title: string | null
        }[]
      }
      verify_notifications_cron_secret: {
        Args: { p_secret: string }
        Returns: boolean
      }
      email_registered: {
        Args: { check_email: string }
        Returns: boolean
      }
      feed_session_shares: {
        Args: { p_limit: number }
        Returns: {
          blocks: Json
          created_at: string
          id: string
          owner_avatar_url: string | null
          owner_id: string
          owner_username: string
          session_id: string
          started_at: string
          title: string | null
          total_duration_seconds: number
        }[]
        SetofOptions: {
          from: "*"
          to: "session_shares"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      feed_weekly_goal_shares: {
        Args: { p_limit: number }
        Returns: {
          created_at: string
          id: string
          owner_avatar_url: string | null
          owner_id: string
          owner_username: string
          practiced_days: number
          practiced_seconds: number
          streak_days: number
          target_days: number
          target_seconds: number
          week_start: string
        }[]
        SetofOptions: {
          from: "*"
          to: "weekly_goal_shares"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      friends_progress: {
        Args: Record<PropertyKey, never>
        Returns: {
          friendship_id: string
          friend_owner_id: string
          username: string
          avatar_url: string | null
          weekly_seconds: number
          monthly_seconds: number
          current_streak: number
        }[]
      }
      record_app_error: {
        Args: {
          p_context: Json | null
          p_fingerprint: string
          p_message: string
          p_path: string | null
          p_route: string | null
          p_source: string
          p_stack: string | null
          p_user_id: string | null
        }
        Returns: {
          first_seen_at: string
          occurrences: number
          should_email: boolean
        }[]
      }
    }
    Enums: {
      category_kind: "system" | "custom"
      session_block_status: "pending" | "active" | "completed" | "skipped"
      session_status: "in_progress" | "completed" | "abandoned"
      sound_choice:
        | "classic"
        | "bell"
        | "metronome"
        | "piano"
        | "none"
        | "alarm"
      theme_preference: "light" | "dark" | "system"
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
      category_kind: ["system", "custom"],
      session_block_status: ["pending", "active", "completed", "skipped"],
      session_status: ["in_progress", "completed", "abandoned"],
      sound_choice: ["classic", "bell", "metronome", "piano", "none", "alarm"],
      theme_preference: ["light", "dark", "system"],
    },
  },
} as const
