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
      ad_spend: {
        Row: {
          campaign: string
          clicks: number | null
          currency: string
          day: string
          imported_at: string
          impressions: number | null
          note: string | null
          platform: string
          spend_minor: number
        }
        ComputedFields: never
        Insert: {
          campaign: string
          clicks?: number | null
          currency?: string
          day: string
          imported_at?: string
          impressions?: number | null
          note?: string | null
          platform: string
          spend_minor: number
        }
        Update: {
          campaign?: string
          clicks?: number | null
          currency?: string
          day?: string
          imported_at?: string
          impressions?: number | null
          note?: string | null
          platform?: string
          spend_minor?: number
        }
        Relationships: []
      }
      admin_metric_cache: {
        Row: {
          computed_at: string
          key: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          key: string
          payload: NonNullable<Json>
        }
        Update: {
          computed_at?: string
          key?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      api_usage: {
        Row: {
          api: string
          created_at: string
          endpoint: string | null
          id: number
          units: number
        }
        ComputedFields: never
        Insert: {
          api: string
          created_at?: string
          endpoint?: string | null
          id?: never
          units?: number
        }
        Update: {
          api?: string
          created_at?: string
          endpoint?: string | null
          id?: never
          units?: number
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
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
      catalog_health_snapshots: {
        Row: {
          captured_at: string
          first_issue: number
          id: number
          image: number
          portrait: number
          stats: number
          summary: number
          total: number
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          first_issue: number
          id?: never
          image: number
          portrait: number
          stats: number
          summary: number
          total: number
        }
        Update: {
          captured_at?: string
          first_issue?: number
          id?: never
          image?: number
          portrait?: number
          stats?: number
          summary?: number
          total?: number
        }
        Relationships: []
      }
      channel_videos: {
        Row: {
          cast_hero_ids: string[] | null
          channel_id: string
          description: string | null
          discovery_at: string | null
          first_seen_at: string
          id: string
          matched_at: string | null
          published_at: string
          thumbnail_url: string | null
          title: string
          title_id: string | null
        }
        ComputedFields: never
        Insert: {
          cast_hero_ids?: string[] | null
          channel_id: string
          description?: string | null
          discovery_at?: string | null
          first_seen_at?: string
          id: string
          matched_at?: string | null
          published_at: string
          thumbnail_url?: string | null
          title: string
          title_id?: string | null
        }
        Update: {
          cast_hero_ids?: string[] | null
          channel_id?: string
          description?: string | null
          discovery_at?: string | null
          first_seen_at?: string
          id?: string
          matched_at?: string | null
          published_at?: string
          thumbnail_url?: string | null
          title?: string
          title_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "channel_videos_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "media_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_videos_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "titles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_errors: {
        Row: {
          created_at: string
          id: number
          kind: string
          message: string
          session_id: string | null
          source: string | null
          stack: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          kind: string
          message: string
          session_id?: string | null
          source?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          kind?: string
          message?: string
          session_id?: string | null
          source?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      comic_issue_appearances: {
        Row: {
          hero_id: string
          issue_id: string
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          issue_id: string
        }
        Update: {
          hero_id?: string
          issue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comic_issue_appearances_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comic_issue_appearances_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comic_issue_appearances_issue_id_fkey"
            columns: ["issue_id"]
            isOneToOne: false
            referencedRelation: "comic_issues"
            referencedColumns: ["id"]
          },
        ]
      }
      comic_issue_appearances_pre_verify_20260727: {
        Row: {
          hero_id: string | null
          issue_id: string | null
          snapshot_at: string | null
        }
        ComputedFields: never
        Insert: {
          hero_id?: string | null
          issue_id?: string | null
          snapshot_at?: string | null
        }
        Update: {
          hero_id?: string | null
          issue_id?: string | null
          snapshot_at?: string | null
        }
        Relationships: []
      }
      comic_issues: {
        Row: {
          cast_source: string | null
          cast_verified_at: string | null
          comicvine_id: string
          cover_date: string | null
          cover_url: string | null
          creators: Json | null
          description: string | null
          id: string
          issue_number: string | null
          lead_hero_id: string | null
          max_fame: number | null
          publisher: string | null
          store_date: string | null
          story_title: string | null
          synced_at: string | null
          volume_id: number | null
          volume_name: string | null
        }
        ComputedFields: never
        Insert: {
          cast_source?: string | null
          cast_verified_at?: string | null
          comicvine_id: string
          cover_date?: string | null
          cover_url?: string | null
          creators?: Json | null
          description?: string | null
          id: string
          issue_number?: string | null
          lead_hero_id?: string | null
          max_fame?: number | null
          publisher?: string | null
          store_date?: string | null
          story_title?: string | null
          synced_at?: string | null
          volume_id?: number | null
          volume_name?: string | null
        }
        Update: {
          cast_source?: string | null
          cast_verified_at?: string | null
          comicvine_id?: string
          cover_date?: string | null
          cover_url?: string | null
          creators?: Json | null
          description?: string | null
          id?: string
          issue_number?: string | null
          lead_hero_id?: string | null
          max_fame?: number | null
          publisher?: string | null
          store_date?: string | null
          story_title?: string | null
          synced_at?: string | null
          volume_id?: number | null
          volume_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comic_issues_lead_hero_id_fkey"
            columns: ["lead_hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comic_issues_lead_hero_id_fkey"
            columns: ["lead_hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      comic_issues_maxfame_pre_verify_20260727: {
        Row: {
          id: string | null
          max_fame: number | null
          snapshot_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          max_fame?: number | null
          snapshot_at?: string | null
        }
        Update: {
          id?: string | null
          max_fame?: number | null
          snapshot_at?: string | null
        }
        Relationships: []
      }
      comic_volumes: {
        Row: {
          character_ids: string[]
          lead_hero_id: string | null
          max_fame: number | null
          name: string | null
          publisher: string | null
          resolved_at: string | null
          status: string
          volume_id: number
        }
        ComputedFields: never
        Insert: {
          character_ids?: string[]
          lead_hero_id?: string | null
          max_fame?: number | null
          name?: string | null
          publisher?: string | null
          resolved_at?: string | null
          status?: string
          volume_id: number
        }
        Update: {
          character_ids?: string[]
          lead_hero_id?: string | null
          max_fame?: number | null
          name?: string | null
          publisher?: string | null
          resolved_at?: string | null
          status?: string
          volume_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "comic_volumes_lead_hero_id_fkey"
            columns: ["lead_hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comic_volumes_lead_hero_id_fkey"
            columns: ["lead_hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      contributions: {
        Row: {
          created_at: string
          hero_id: string
          id: number
          kind: string
          new_value: string | null
          note: string | null
          old_value: string | null
          reject_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_field: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hero_id: string
          id?: never
          kind: string
          new_value?: string | null
          note?: string | null
          old_value?: string | null
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_field?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          hero_id?: string
          id?: never
          kind?: string
          new_value?: string | null
          note?: string | null
          old_value?: string | null
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_field?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contributions_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      contributor_stats: {
        Row: {
          approved: number
          level: string
          pending: number
          rejected: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: number
          level?: string
          pending?: number
          rejected?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          approved?: number
          level?: string
          pending?: number
          rejected?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cv_ingestion_state: {
        Row: {
          error: string | null
          id: number
          last_offset: number
          last_run_at: string | null
          status: string
          target: number
          total_ingested: number
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          id?: number
          last_offset?: number
          last_run_at?: string | null
          status?: string
          target?: number
          total_ingested?: number
        }
        Update: {
          error?: string | null
          id?: number
          last_offset?: number
          last_run_at?: string | null
          status?: string
          target?: number
          total_ingested?: number
        }
        Relationships: []
      }
      daily_debate: {
        Row: {
          created_at: string
          debate_date: string
          final_votes_a: number | null
          final_votes_b: number | null
          hero_a_id: string
          hero_b_id: string
          hook_text: string | null
          top_take_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          debate_date: string
          final_votes_a?: number | null
          final_votes_b?: number | null
          hero_a_id: string
          hero_b_id: string
          hook_text?: string | null
          top_take_id?: string | null
        }
        Update: {
          created_at?: string
          debate_date?: string
          final_votes_a?: number | null
          final_votes_b?: number | null
          hero_a_id?: string
          hero_b_id?: string
          hook_text?: string | null
          top_take_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_debate_hero_a_id_fkey"
            columns: ["hero_a_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_debate_hero_a_id_fkey"
            columns: ["hero_a_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_debate_hero_b_id_fkey"
            columns: ["hero_b_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_debate_hero_b_id_fkey"
            columns: ["hero_b_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_debate_top_take_id_fkey"
            columns: ["top_take_id"]
            isOneToOne: false
            referencedRelation: "matchup_takes"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_game_results: {
        Row: {
          created_at: string
          guesses: number | null
          id: number
          puzzle_date: string
          won: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guesses?: number | null
          id?: never
          puzzle_date: string
          won: boolean
        }
        Update: {
          created_at?: string
          guesses?: number | null
          id?: never
          puzzle_date?: string
          won?: boolean
        }
        Relationships: []
      }
      edge_invocations: {
        Row: {
          error_msg: string | null
          fn: string
          id: number
          jobname: string
          queued_at: string
          request_id: number | null
          settled_at: string | null
          status_code: number | null
          timed_out: boolean | null
        }
        ComputedFields: never
        Insert: {
          error_msg?: string | null
          fn: string
          id?: number
          jobname: string
          queued_at?: string
          request_id?: number | null
          settled_at?: string | null
          status_code?: number | null
          timed_out?: boolean | null
        }
        Update: {
          error_msg?: string | null
          fn?: string
          id?: number
          jobname?: string
          queued_at?: string
          request_id?: number | null
          settled_at?: string | null
          status_code?: number | null
          timed_out?: boolean | null
        }
        Relationships: []
      }
      edition_mover_hits: {
        Row: {
          baseline: number | null
          edition_slug: string
          found_at: string
          hero_id: string
          peak: number
          season_ratio: number | null
          slug: string
          spike: number
          window_pctile: number | null
        }
        ComputedFields: never
        Insert: {
          baseline?: number | null
          edition_slug: string
          found_at?: string
          hero_id: string
          peak: number
          season_ratio?: number | null
          slug: string
          spike: number
          window_pctile?: number | null
        }
        Update: {
          baseline?: number | null
          edition_slug?: string
          found_at?: string
          hero_id?: string
          peak?: number
          season_ratio?: number | null
          slug?: string
          spike?: number
          window_pctile?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "edition_mover_hits_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edition_mover_hits_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      enrichment_run_heroes: {
        Row: {
          hero_id: string
          run_id: number
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          run_id: number
        }
        Update: {
          hero_id?: string
          run_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "enrichment_run_heroes_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrichment_run_heroes_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrichment_run_heroes_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "enrichment_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      enrichment_runs: {
        Row: {
          cancel_requested: boolean
          created_at: string
          done: number
          duration_ms: number | null
          failed: number
          id: number
          processed: number
          remaining: number | null
          retry: number
          run_type: string
          started_at: string | null
          status: string
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          cancel_requested?: boolean
          created_at?: string
          done?: number
          duration_ms?: number | null
          failed?: number
          id?: never
          processed?: number
          remaining?: number | null
          retry?: number
          run_type: string
          started_at?: string | null
          status?: string
          triggered_by?: string
        }
        Update: {
          cancel_requested?: boolean
          created_at?: string
          done?: number
          duration_ms?: number | null
          failed?: number
          id?: never
          processed?: number
          remaining?: number | null
          retry?: number
          run_type?: string
          started_at?: string | null
          status?: string
          triggered_by?: string
        }
        Relationships: []
      }
      event_editions: {
        Row: {
          accent: string | null
          baseline: number | null
          edition_slug: string
          edits_recent: number | null
          first_detected_at: string | null
          frozen_at: string
          headline: string
          live_from: string
          live_to: string
          peak: number | null
          recap: string | null
          shape: string | null
          slug: string
          spike_ratio: number | null
          suppressed_reason: string | null
          surges: NonNullable<Json>
          venue: string | null
          venue_city: string | null
          venue_lat: number | null
          venue_lon: number | null
          views_daily: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          baseline?: number | null
          edition_slug: string
          edits_recent?: number | null
          first_detected_at?: string | null
          frozen_at?: string
          headline: string
          live_from: string
          live_to: string
          peak?: number | null
          recap?: string | null
          shape?: string | null
          slug: string
          spike_ratio?: number | null
          suppressed_reason?: string | null
          surges?: NonNullable<Json>
          venue?: string | null
          venue_city?: string | null
          venue_lat?: number | null
          venue_lon?: number | null
          views_daily: NonNullable<Json>
        }
        Update: {
          accent?: string | null
          baseline?: number | null
          edition_slug?: string
          edits_recent?: number | null
          first_detected_at?: string | null
          frozen_at?: string
          headline?: string
          live_from?: string
          live_to?: string
          peak?: number | null
          recap?: string | null
          shape?: string | null
          slug?: string
          spike_ratio?: number | null
          suppressed_reason?: string | null
          surges?: NonNullable<Json>
          venue?: string | null
          venue_city?: string | null
          venue_lat?: number | null
          venue_lon?: number | null
          views_daily?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "event_editions_slug_fkey"
            columns: ["slug"]
            isOneToOne: false
            referencedRelation: "watched_events"
            referencedColumns: ["slug"]
          },
        ]
      }
      explore_bundle_cache: {
        Row: {
          id: number
          payload: NonNullable<Json>
          per_slug: number
          refreshed_at: string
          slugs: string[]
        }
        ComputedFields: never
        Insert: {
          id: number
          payload: NonNullable<Json>
          per_slug: number
          refreshed_at?: string
          slugs: string[]
        }
        Update: {
          id?: number
          payload?: NonNullable<Json>
          per_slug?: number
          refreshed_at?: string
          slugs?: string[]
        }
        Relationships: []
      }
      featured_campaigns: {
        Row: {
          accent: string | null
          blurb: string | null
          created_at: string
          ends_at: string
          franchise: string | null
          headline: string
          hero_ids: string[] | null
          id: string
          label: string
          priority: number
          starts_at: string
          title_id: string | null
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          blurb?: string | null
          created_at?: string
          ends_at: string
          franchise?: string | null
          headline: string
          hero_ids?: string[] | null
          id?: string
          label: string
          priority?: number
          starts_at?: string
          title_id?: string | null
        }
        Update: {
          accent?: string | null
          blurb?: string | null
          created_at?: string
          ends_at?: string
          franchise?: string | null
          headline?: string
          hero_ids?: string[] | null
          id?: string
          label?: string
          priority?: number
          starts_at?: string
          title_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "featured_campaigns_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "titles"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_cast_tags: {
        Row: {
          cast_tag: string
          hero_id: string
        }
        ComputedFields: never
        Insert: {
          cast_tag: string
          hero_id: string
        }
        Update: {
          cast_tag?: string
          hero_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hero_cast_tags_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_cast_tags_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_facts: {
        Row: {
          hero_id: string
          key: string
          source: string
          value: string
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          key: string
          source?: string
          value: string
        }
        Update: {
          hero_id?: string
          key?: string
          source?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "hero_facts_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_facts_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_images: {
        Row: {
          caption: string | null
          created_at: string
          hero_id: string
          id: string
          issue_id: string | null
          sort_order: number
          source: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          hero_id: string
          id?: string
          issue_id?: string | null
          sort_order?: number
          source: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          hero_id?: string
          id?: string
          issue_id?: string | null
          sort_order?: number
          source?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "hero_images_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_images_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_media_appearances: {
        Row: {
          cv_name: string | null
          cv_url: string | null
          hero_id: string
          media_type: string | null
          rank: number | null
          source: string | null
          title_id: string
          tmdb_id: string | null
        }
        ComputedFields: never
        Insert: {
          cv_name?: string | null
          cv_url?: string | null
          hero_id: string
          media_type?: string | null
          rank?: number | null
          source?: string | null
          title_id: string
          tmdb_id?: string | null
        }
        Update: {
          cv_name?: string | null
          cv_url?: string | null
          hero_id?: string
          media_type?: string | null
          rank?: number | null
          source?: string | null
          title_id?: string
          tmdb_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hero_film_appearances_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_film_appearances_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_media_appearances_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "titles"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_mentions: {
        Row: {
          cv: number[]
          hero_id: string
          n: number[]
        }
        ComputedFields: never
        Insert: {
          cv: number[]
          hero_id: string
          n: number[]
        }
        Update: {
          cv?: number[]
          hero_id?: string
          n?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "hero_mentions_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: true
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_mentions_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: true
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_narrative_facts: {
        Row: {
          content: string
          generated_at: string
          hero_id: string
          id: number
          kind: string
          needs_review: boolean
          position: number | null
          source_model: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          generated_at?: string
          hero_id: string
          id?: never
          kind: string
          needs_review?: boolean
          position?: number | null
          source_model: string
          subject?: string | null
        }
        Update: {
          content?: string
          generated_at?: string
          hero_id?: string
          id?: never
          kind?: string
          needs_review?: boolean
          position?: number | null
          source_model?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hero_narrative_facts_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_narrative_facts_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_people: {
        Row: {
          hero_id: string
          id: number
          person_name: string
          role: string
          source: string
          title_id: string | null
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          id?: never
          person_name: string
          role: string
          source?: string
          title_id?: string | null
        }
        Update: {
          hero_id?: string
          id?: never
          person_name?: string
          role?: string
          source?: string
          title_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hero_people_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_people_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_people_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "titles"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_relationship_blurbs: {
        Row: {
          author: string
          blurb: string | null
          hero_a: string
          hero_b: string
          kind_correction: string | null
          note: string | null
          status: string
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          author?: string
          blurb?: string | null
          hero_a: string
          hero_b: string
          kind_correction?: string | null
          note?: string | null
          status?: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          author?: string
          blurb?: string | null
          hero_a?: string
          hero_b?: string
          kind_correction?: string | null
          note?: string | null
          status?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "hero_relationship_blurbs_hero_a_fkey"
            columns: ["hero_a"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relationship_blurbs_hero_a_fkey"
            columns: ["hero_a"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relationship_blurbs_hero_b_fkey"
            columns: ["hero_b"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relationship_blurbs_hero_b_fkey"
            columns: ["hero_b"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_relationships: {
        Row: {
          cross_universe: boolean
          hero_id: string
          kind: string
          rank: number | null
          related_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          cross_universe?: boolean
          hero_id: string
          kind: string
          rank?: number | null
          related_id: string
          source?: string
        }
        Update: {
          cross_universe?: boolean
          hero_id?: string
          kind?: string
          rank?: number | null
          related_id?: string
          source?: string
        }
        Relationships: []
      }
      hero_relatives: {
        Row: {
          alias: string | null
          branch_side: string | null
          created_at: string
          hero_id: string
          id: string
          modifiers: string[]
          name: string
          position: number
          related_hero_id: string | null
          relation: Database["public"]["Enums"]["relation_kind"]
          role: string
          status: string | null
          tier: number
          tree_parent_id: string | null
        }
        ComputedFields: never
        Insert: {
          alias?: string | null
          branch_side?: string | null
          created_at?: string
          hero_id: string
          id?: string
          modifiers?: string[]
          name: string
          position?: number
          related_hero_id?: string | null
          relation: Database["public"]["Enums"]["relation_kind"]
          role: string
          status?: string | null
          tier: number
          tree_parent_id?: string | null
        }
        Update: {
          alias?: string | null
          branch_side?: string | null
          created_at?: string
          hero_id?: string
          id?: string
          modifiers?: string[]
          name?: string
          position?: number
          related_hero_id?: string | null
          relation?: Database["public"]["Enums"]["relation_kind"]
          role?: string
          status?: string | null
          tier?: number
          tree_parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hero_relatives_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relatives_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relatives_related_hero_id_fkey"
            columns: ["related_hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relatives_related_hero_id_fkey"
            columns: ["related_hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_relatives_tree_parent_id_fkey"
            columns: ["tree_parent_id"]
            isOneToOne: false
            referencedRelation: "hero_relatives"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_tag_vocab: {
        Row: {
          category: string
          description: string
          label: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          category: string
          description: string
          label: string
          slug: string
        }
        Update: {
          category?: string
          description?: string
          label?: string
          slug?: string
        }
        Relationships: []
      }
      hero_tags: {
        Row: {
          hero_id: string
          tag: string
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          tag: string
        }
        Update: {
          hero_id?: string
          tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "hero_tags_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_tags_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hero_tags_tag_fkey"
            columns: ["tag"]
            isOneToOne: false
            referencedRelation: "hero_tag_vocab"
            referencedColumns: ["slug"]
          },
        ]
      }
      heroes: {
        Row: {
          added_at: string
          ai_stats_status: string | null
          aliases: string[] | null
          alignment: string | null
          alter_egos: string | null
          avatar_url: string | null
          base: string | null
          born: string | null
          category: string | null
          combat: number | null
          comicvine_enriched_at: string | null
          comicvine_id: string | null
          comicvine_status: string | null
          creators: string[] | null
          description: string | null
          died: string | null
          durability: number | null
          enemies: string[] | null
          enriched_at: string | null
          enwiki_title: string | null
          eye_color: string | null
          fame_rated_at: string | null
          fame_rated_by: string | null
          fame_score: number | null
          fame_score_version: number | null
          fame_tier: number
          first_appearance: string | null
          first_issue_data: Json | null
          first_issue_id: string | null
          first_issue_image_url: string | null
          franchise: string | null
          friends: string[] | null
          full_name: string | null
          gallery_enriched_at: string | null
          gender: string | null
          group_affiliation: string | null
          hair_color: string | null
          height_imperial: string | null
          height_metric: string | null
          id: string
          igdb_id: string | null
          igdb_status: string | null
          image_md_url: string | null
          image_url: string | null
          intelligence: number | null
          issue_count: number | null
          issue_covers: Json | null
          movers_backfilled_at: string | null
          movie_count: number | null
          movies: Json[] | null
          name: string
          narrative_status: string
          occupation: string | null
          origin: string | null
          pageviews_at: string | null
          pageviews_prev: number | null
          pageviews_spike: number | null
          pageviews_week: number | null
          place_of_birth: string | null
          portrait_blurhash: string | null
          portrait_url: string | null
          power: number | null
          power_rating: number | null
          powers: string[] | null
          powerstats_total: number | null
          publisher: string | null
          race: string | null
          reign_end: string | null
          reign_start: string | null
          relatives: string | null
          search_text: string | null
          speed: number | null
          stats_source: string | null
          strength: number | null
          summary: string | null
          superhero_api_id: string | null
          teams: string[] | null
          views_daily: Json | null
          weight_imperial: string | null
          weight_metric: string | null
          wikidata_candidates: Json | null
          wikidata_enriched_at: string | null
          wikidata_qid: string | null
          wikidata_sitelinks: number | null
          wikidata_status: string
          has_description: boolean | null
        }
        ComputedFields: "has_description"
        Insert: {
          added_at?: string
          ai_stats_status?: string | null
          aliases?: string[] | null
          alignment?: string | null
          alter_egos?: string | null
          avatar_url?: string | null
          base?: string | null
          born?: string | null
          category?: string | null
          combat?: number | null
          comicvine_enriched_at?: string | null
          comicvine_id?: string | null
          comicvine_status?: string | null
          creators?: string[] | null
          description?: string | null
          died?: string | null
          durability?: number | null
          enemies?: string[] | null
          enriched_at?: string | null
          enwiki_title?: string | null
          eye_color?: string | null
          fame_rated_at?: string | null
          fame_rated_by?: string | null
          fame_score?: number | null
          fame_score_version?: number | null
          fame_tier?: number
          first_appearance?: string | null
          first_issue_data?: Json | null
          first_issue_id?: string | null
          first_issue_image_url?: string | null
          franchise?: string | null
          friends?: string[] | null
          full_name?: string | null
          gallery_enriched_at?: string | null
          gender?: string | null
          group_affiliation?: string | null
          hair_color?: string | null
          height_imperial?: string | null
          height_metric?: string | null
          id: string
          igdb_id?: string | null
          igdb_status?: string | null
          image_md_url?: string | null
          image_url?: string | null
          intelligence?: number | null
          issue_count?: number | null
          issue_covers?: Json | null
          movers_backfilled_at?: string | null
          movie_count?: number | null
          movies?: Json[] | null
          name: string
          narrative_status?: string
          occupation?: string | null
          origin?: string | null
          pageviews_at?: string | null
          pageviews_prev?: number | null
          pageviews_spike?: number | null
          pageviews_week?: number | null
          place_of_birth?: string | null
          portrait_blurhash?: string | null
          portrait_url?: string | null
          power?: number | null
          power_rating?: number | null
          powers?: string[] | null
          powerstats_total?: never
          publisher?: string | null
          race?: string | null
          reign_end?: string | null
          reign_start?: string | null
          relatives?: string | null
          search_text?: never
          speed?: number | null
          stats_source?: string | null
          strength?: number | null
          summary?: string | null
          superhero_api_id?: string | null
          teams?: string[] | null
          views_daily?: Json | null
          weight_imperial?: string | null
          weight_metric?: string | null
          wikidata_candidates?: Json | null
          wikidata_enriched_at?: string | null
          wikidata_qid?: string | null
          wikidata_sitelinks?: number | null
          wikidata_status?: string
        }
        Update: {
          added_at?: string
          ai_stats_status?: string | null
          aliases?: string[] | null
          alignment?: string | null
          alter_egos?: string | null
          avatar_url?: string | null
          base?: string | null
          born?: string | null
          category?: string | null
          combat?: number | null
          comicvine_enriched_at?: string | null
          comicvine_id?: string | null
          comicvine_status?: string | null
          creators?: string[] | null
          description?: string | null
          died?: string | null
          durability?: number | null
          enemies?: string[] | null
          enriched_at?: string | null
          enwiki_title?: string | null
          eye_color?: string | null
          fame_rated_at?: string | null
          fame_rated_by?: string | null
          fame_score?: number | null
          fame_score_version?: number | null
          fame_tier?: number
          first_appearance?: string | null
          first_issue_data?: Json | null
          first_issue_id?: string | null
          first_issue_image_url?: string | null
          franchise?: string | null
          friends?: string[] | null
          full_name?: string | null
          gallery_enriched_at?: string | null
          gender?: string | null
          group_affiliation?: string | null
          hair_color?: string | null
          height_imperial?: string | null
          height_metric?: string | null
          id?: string
          igdb_id?: string | null
          igdb_status?: string | null
          image_md_url?: string | null
          image_url?: string | null
          intelligence?: number | null
          issue_count?: number | null
          issue_covers?: Json | null
          movers_backfilled_at?: string | null
          movie_count?: number | null
          movies?: Json[] | null
          name?: string
          narrative_status?: string
          occupation?: string | null
          origin?: string | null
          pageviews_at?: string | null
          pageviews_prev?: number | null
          pageviews_spike?: number | null
          pageviews_week?: number | null
          place_of_birth?: string | null
          portrait_blurhash?: string | null
          portrait_url?: string | null
          power?: number | null
          power_rating?: number | null
          powers?: string[] | null
          powerstats_total?: never
          publisher?: string | null
          race?: string | null
          reign_end?: string | null
          reign_start?: string | null
          relatives?: string | null
          search_text?: never
          speed?: number | null
          stats_source?: string | null
          strength?: number | null
          summary?: string | null
          superhero_api_id?: string | null
          teams?: string[] | null
          views_daily?: Json | null
          weight_imperial?: string | null
          weight_metric?: string | null
          wikidata_candidates?: Json | null
          wikidata_enriched_at?: string | null
          wikidata_qid?: string | null
          wikidata_sitelinks?: number | null
          wikidata_status?: string
        }
        Relationships: []
      }
      house_members: {
        Row: {
          hero_id: string
          house_slug: string
          via: string
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          house_slug: string
          via: string
        }
        Update: {
          hero_id?: string
          house_slug?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_members_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "house_members_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "house_members_house_slug_fkey"
            columns: ["house_slug"]
            isOneToOne: false
            referencedRelation: "houses"
            referencedColumns: ["slug"]
          },
        ]
      }
      houses: {
        Row: {
          blurb: string | null
          created_at: string
          name: string
          position: number
          seat: string | null
          sigil_tint: string | null
          slug: string
          universe: string
          words: string | null
        }
        ComputedFields: never
        Insert: {
          blurb?: string | null
          created_at?: string
          name: string
          position?: number
          seat?: string | null
          sigil_tint?: string | null
          slug: string
          universe: string
          words?: string | null
        }
        Update: {
          blurb?: string | null
          created_at?: string
          name?: string
          position?: number
          seat?: string | null
          sigil_tint?: string | null
          slug?: string
          universe?: string
          words?: string | null
        }
        Relationships: []
      }
      igdb_ingestion_state: {
        Row: {
          franchise: string
          igdb_franchise_id: number | null
          inserted: number
          last_synced_at: string | null
          publisher: string
          rehomed: number
          skipped: number
          status: string
        }
        ComputedFields: never
        Insert: {
          franchise: string
          igdb_franchise_id?: number | null
          inserted?: number
          last_synced_at?: string | null
          publisher: string
          rehomed?: number
          skipped?: number
          status?: string
        }
        Update: {
          franchise?: string
          igdb_franchise_id?: number | null
          inserted?: number
          last_synced_at?: string | null
          publisher?: string
          rehomed?: number
          skipped?: number
          status?: string
        }
        Relationships: []
      }
      maintenance_runs: {
        Row: {
          job: string
          last_result: Json | null
          last_run_at: string
        }
        ComputedFields: never
        Insert: {
          job: string
          last_result?: Json | null
          last_run_at?: string
        }
        Update: {
          job?: string
          last_result?: Json | null
          last_run_at?: string
        }
        Relationships: []
      }
      matchup_takes: {
        Row: {
          agree_count: number
          body: string
          created_at: string
          hero_a_id: string
          hero_b_id: string
          id: string
          picked_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agree_count?: number
          body: string
          created_at?: string
          hero_a_id: string
          hero_b_id: string
          id?: string
          picked_id: string
          status?: string
          user_id: string
        }
        Update: {
          agree_count?: number
          body?: string
          created_at?: string
          hero_a_id?: string
          hero_b_id?: string
          id?: string
          picked_id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      matchup_vote_seeds: {
        Row: {
          hero_a_id: string
          hero_b_id: string
          votes_a: number
          votes_b: number
        }
        ComputedFields: never
        Insert: {
          hero_a_id: string
          hero_b_id: string
          votes_a?: number
          votes_b?: number
        }
        Update: {
          hero_a_id?: string
          hero_b_id?: string
          votes_a?: number
          votes_b?: number
        }
        Relationships: []
      }
      matchup_votes: {
        Row: {
          created_at: string
          hero_a_id: string
          hero_b_id: string
          picked_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hero_a_id: string
          hero_b_id: string
          picked_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          hero_a_id?: string
          hero_b_id?: string
          picked_id?: string
          user_id?: string
        }
        Relationships: []
      }
      matchup_votes_anon: {
        Row: {
          created_at: string
          hero_a_id: string
          hero_b_id: string
          picked_id: string
          voter_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hero_a_id: string
          hero_b_id: string
          picked_id: string
          voter_key: string
        }
        Update: {
          created_at?: string
          hero_a_id?: string
          hero_b_id?: string
          picked_id?: string
          voter_key?: string
        }
        Relationships: []
      }
      media_channels: {
        Row: {
          checked_at: string | null
          created_at: string
          enabled: boolean
          id: string
          last_video_at: string | null
          name: string
          official: boolean
          slug: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          created_at?: string
          enabled?: boolean
          id: string
          last_video_at?: string | null
          name: string
          official?: boolean
          slug: string
        }
        Update: {
          checked_at?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          last_video_at?: string | null
          name?: string
          official?: boolean
          slug?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          bot_reason: string | null
          browser: string | null
          city: string | null
          country: string | null
          created_at: string
          device: string | null
          id: number
          ip: string | null
          is_bot: boolean
          lang: string | null
          os: string | null
          path: string
          referrer: string | null
          region: string | null
          route: string
          screen_h: number | null
          screen_w: number | null
          session_id: string | null
          timezone: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          bot_reason?: string | null
          browser?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          id?: never
          ip?: string | null
          is_bot?: boolean
          lang?: string | null
          os?: string | null
          path: string
          referrer?: string | null
          region?: string | null
          route: string
          screen_h?: number | null
          screen_w?: number | null
          session_id?: string | null
          timezone?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          bot_reason?: string | null
          browser?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          id?: never
          ip?: string | null
          is_bot?: boolean
          lang?: string | null
          os?: string | null
          path?: string
          referrer?: string | null
          region?: string | null
          route?: string
          screen_h?: number | null
          screen_w?: number | null
          session_id?: string | null
          timezone?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      platform_credentials: {
        Row: {
          access_token: string
          expires_at: string | null
          external_id: string | null
          platform: string
          refresh_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          expires_at?: string | null
          external_id?: string | null
          platform: string
          refresh_token?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          expires_at?: string | null
          external_id?: string | null
          platform?: string
          refresh_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          failed_at: string | null
          id: string
          last_ok_at: string | null
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          failed_at?: string | null
          id?: string
          last_ok_at?: string | null
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          failed_at?: string | null
          id?: string
          last_ok_at?: string | null
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          detail: string | null
          hero_id: string
          id: number
          image_url: string | null
          reason: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          take_id: string | null
          target_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          hero_id: string
          id?: never
          image_url?: string | null
          reason: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          take_id?: string | null
          target_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          hero_id?: string
          id?: never
          image_url?: string | null
          reason?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          take_id?: string | null
          target_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_take_id_fkey"
            columns: ["take_id"]
            isOneToOne: false
            referencedRelation: "matchup_takes"
            referencedColumns: ["id"]
          },
        ]
      }
      section_cache: {
        Row: {
          key: string
          payload: NonNullable<Json>
          refreshed_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          payload: NonNullable<Json>
          refreshed_at?: string
        }
        Update: {
          key?: string
          payload?: NonNullable<Json>
          refreshed_at?: string
        }
        Relationships: []
      }
      session_attribution: {
        Row: {
          first_seen: string
          landing_path: string | null
          referrer: string | null
          session_id: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          first_seen?: string
          landing_path?: string | null
          referrer?: string | null
          session_id: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          first_seen?: string
          landing_path?: string | null
          referrer?: string | null
          session_id?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      social_channel_stats: {
        Row: {
          comments: number | null
          day: string
          follower_change: number | null
          followers: number | null
          imported_at: string
          likes: number | null
          platform: string
          profile_views: number | null
          shares: number | null
          views: number | null
        }
        ComputedFields: never
        Insert: {
          comments?: number | null
          day: string
          follower_change?: number | null
          followers?: number | null
          imported_at?: string
          likes?: number | null
          platform: string
          profile_views?: number | null
          shares?: number | null
          views?: number | null
        }
        Update: {
          comments?: number | null
          day?: string
          follower_change?: number | null
          followers?: number | null
          imported_at?: string
          likes?: number | null
          platform?: string
          profile_views?: number | null
          shares?: number | null
          views?: number | null
        }
        Relationships: []
      }
      social_post_results: {
        Row: {
          comments: number | null
          id: string
          likes: number | null
          note: string | null
          platform: string
          post_id: string
          post_url: string | null
          recorded_at: string
          shares: number | null
          source: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          comments?: number | null
          id?: string
          likes?: number | null
          note?: string | null
          platform: string
          post_id: string
          post_url?: string | null
          recorded_at?: string
          shares?: number | null
          source?: string
          views?: number | null
        }
        Update: {
          comments?: number | null
          id?: string
          likes?: number | null
          note?: string | null
          platform?: string
          post_id?: string
          post_url?: string | null
          recorded_at?: string
          shares?: number | null
          source?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "social_post_results_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_posts: {
        Row: {
          ad_safety: string
          angle: string | null
          batch: string
          caption: string
          created_at: string
          day: string | null
          guide_music: string | null
          guide_when: string | null
          guide_where: string | null
          id: string
          image_url: string
          kind: string
          media_type: string
          ord: number
          posted_at: string | null
          slide_urls: string[]
          source_key: string | null
          title: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          ad_safety?: string
          angle?: string | null
          batch: string
          caption?: string
          created_at?: string
          day?: string | null
          guide_music?: string | null
          guide_when?: string | null
          guide_where?: string | null
          id?: string
          image_url: string
          kind?: string
          media_type?: string
          ord: number
          posted_at?: string | null
          slide_urls?: string[]
          source_key?: string | null
          title: string
          video_url?: string | null
        }
        Update: {
          ad_safety?: string
          angle?: string | null
          batch?: string
          caption?: string
          created_at?: string
          day?: string | null
          guide_music?: string | null
          guide_when?: string | null
          guide_where?: string | null
          id?: string
          image_url?: string
          kind?: string
          media_type?: string
          ord?: number
          posted_at?: string | null
          slide_urls?: string[]
          source_key?: string | null
          title?: string
          video_url?: string | null
        }
        Relationships: []
      }
      take_agreements: {
        Row: {
          created_at: string
          take_id: string
          voter_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          take_id: string
          voter_key: string
        }
        Update: {
          created_at?: string
          take_id?: string
          voter_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "take_agreements_take_id_fkey"
            columns: ["take_id"]
            isOneToOne: false
            referencedRelation: "matchup_takes"
            referencedColumns: ["id"]
          },
        ]
      }
      team_battle_votes: {
        Row: {
          created_at: string
          picked_team_id: string
          team_a_id: string
          team_b_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          picked_team_id: string
          team_a_id: string
          team_b_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          picked_team_id?: string
          team_a_id?: string
          team_b_id?: string
          user_id?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          hero_id: string
          rank: number | null
          team_id: string
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          rank?: number | null
          team_id: string
        }
        Update: {
          hero_id?: string
          rank?: number | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_verdicts: {
        Row: {
          created_at: string
          team_a_id: string
          team_b_id: string
          verdict: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          team_a_id: string
          team_b_id: string
          verdict: string
        }
        Update: {
          created_at?: string
          team_a_id?: string
          team_b_id?: string
          verdict?: string
        }
        Relationships: []
      }
      teams: {
        Row: {
          id: string
          is_featured: boolean
          logo_url: string | null
          member_count: number
          name: string
          popularity: number
          publisher: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          is_featured?: boolean
          logo_url?: string | null
          member_count?: number
          name: string
          popularity?: number
          publisher?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          is_featured?: boolean
          logo_url?: string | null
          member_count?: number
          name?: string
          popularity?: number
          publisher?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      title_videos: {
        Row: {
          first_seen_at: string
          id: string
          key: string
          language: string | null
          name: string | null
          official: boolean | null
          published_at: string | null
          site: string | null
          size: number | null
          title_id: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          first_seen_at?: string
          id: string
          key: string
          language?: string | null
          name?: string | null
          official?: boolean | null
          published_at?: string | null
          site?: string | null
          size?: number | null
          title_id: string
          type?: string | null
        }
        Update: {
          first_seen_at?: string
          id?: string
          key?: string
          language?: string | null
          name?: string | null
          official?: boolean | null
          published_at?: string | null
          site?: string | null
          size?: number | null
          title_id?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "title_videos_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "titles"
            referencedColumns: ["id"]
          },
        ]
      }
      titles: {
        Row: {
          backdrop_url: string | null
          cast_members: Json | null
          details: Json | null
          enrich_status: string
          enriched_at: string | null
          external_id: string
          id: string
          media_type: string
          overview: string | null
          popularity: number | null
          poster_url: string | null
          release_date: string | null
          revenue: number | null
          runtime: number | null
          source: string
          stills: Json | null
          title: string
          title_norm: string | null
          tmdb_id: string | null
          trailer_key: string | null
          trending_at: string | null
          trending_rank: number | null
          videos_checked_at: string | null
          vote_average: number | null
          watch_providers: Json | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          backdrop_url?: string | null
          cast_members?: Json | null
          details?: Json | null
          enrich_status?: string
          enriched_at?: string | null
          external_id: string
          id: string
          media_type?: string
          overview?: string | null
          popularity?: number | null
          poster_url?: string | null
          release_date?: string | null
          revenue?: number | null
          runtime?: number | null
          source: string
          stills?: Json | null
          title: string
          title_norm?: never
          tmdb_id?: string | null
          trailer_key?: string | null
          trending_at?: string | null
          trending_rank?: number | null
          videos_checked_at?: string | null
          vote_average?: number | null
          watch_providers?: Json | null
          year?: never
        }
        Update: {
          backdrop_url?: string | null
          cast_members?: Json | null
          details?: Json | null
          enrich_status?: string
          enriched_at?: string | null
          external_id?: string
          id?: string
          media_type?: string
          overview?: string | null
          popularity?: number | null
          poster_url?: string | null
          release_date?: string | null
          revenue?: number | null
          runtime?: number | null
          source?: string
          stills?: Json | null
          title?: string
          title_norm?: never
          tmdb_id?: string | null
          trailer_key?: string | null
          trending_at?: string | null
          trending_rank?: number | null
          videos_checked_at?: string | null
          vote_average?: number | null
          watch_providers?: Json | null
          year?: never
        }
        Relationships: []
      }
      tmdb_match_queue: {
        Row: {
          attempts: number
          cv_name: string
          cv_year: string | null
          status: string
          tmdb_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          cv_name: string
          cv_year?: string | null
          status?: string
          tmdb_id?: string | null
        }
        Update: {
          attempts?: number
          cv_name?: string
          cv_year?: string | null
          status?: string
          tmdb_id?: string | null
        }
        Relationships: []
      }
      user_daily_completions: {
        Row: {
          created_at: string
          day: string
          surface: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          surface: string
          user_id: string
        }
        Update: {
          created_at?: string
          day?: string
          surface?: string
          user_id?: string
        }
        Relationships: []
      }
      user_favourites: {
        Row: {
          created_at: string | null
          hero_id: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hero_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          hero_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_favourites_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "hero_cast_untagged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_favourites_hero_id_fkey"
            columns: ["hero_id"]
            isOneToOne: false
            referencedRelation: "heroes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          cover_url: string | null
          created_at: string | null
          display_name: string | null
          id: string
          is_admin: boolean
          is_supporter: boolean
          last_seen_at: string | null
          supporter_since: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cover_url?: string | null
          created_at?: string | null
          display_name?: string | null
          id: string
          is_admin?: boolean
          is_supporter?: boolean
          last_seen_at?: string | null
          supporter_since?: string | null
        }
        Update: {
          avatar_url?: string | null
          cover_url?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          is_admin?: boolean
          is_supporter?: boolean
          last_seen_at?: string | null
          supporter_since?: string | null
        }
        Relationships: []
      }
      user_view_history: {
        Row: {
          hero_id: string
          id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          hero_id: string
          id?: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          hero_id?: string
          id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: []
      }
      verdicts: {
        Row: {
          created_at: string
          hero_a_id: string
          hero_b_id: string
          verdict: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hero_a_id: string
          hero_b_id: string
          verdict: string
        }
        Update: {
          created_at?: string
          hero_a_id?: string
          hero_b_id?: string
          verdict?: string
        }
        Relationships: []
      }
      visitor_own_sessions: {
        Row: {
          noted_at: string
          session_id: string
          why: string
        }
        ComputedFields: never
        Insert: {
          noted_at?: string
          session_id: string
          why: string
        }
        Update: {
          noted_at?: string
          session_id?: string
          why?: string
        }
        Relationships: []
      }
      visitor_signals: {
        Row: {
          first_at: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          first_at?: string
          session_id: string
        }
        Update: {
          first_at?: string
          session_id?: string
        }
        Relationships: []
      }
      watched_events: {
        Row: {
          accent: string | null
          approval: string
          approval_at: string | null
          attendance: number | null
          attendance_note: string | null
          baseline: number | null
          blurb: string | null
          channel_slugs: string[] | null
          checked_at: string | null
          created_at: string
          edit_burst_ratio: number | null
          edits_recent: number | null
          enabled: boolean
          enwiki_title: string
          first_detected_at: string | null
          headline: string
          live_from: string | null
          live_to: string | null
          ongoing: boolean
          peak: number | null
          publishers: string[] | null
          shape: string | null
          slug: string
          spike_ratio: number | null
          verdict: string
          views_daily: Json | null
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          approval?: string
          approval_at?: string | null
          attendance?: number | null
          attendance_note?: string | null
          baseline?: number | null
          blurb?: string | null
          channel_slugs?: string[] | null
          checked_at?: string | null
          created_at?: string
          edit_burst_ratio?: number | null
          edits_recent?: number | null
          enabled?: boolean
          enwiki_title: string
          first_detected_at?: string | null
          headline: string
          live_from?: string | null
          live_to?: string | null
          ongoing?: boolean
          peak?: number | null
          publishers?: string[] | null
          shape?: string | null
          slug: string
          spike_ratio?: number | null
          verdict?: string
          views_daily?: Json | null
        }
        Update: {
          accent?: string | null
          approval?: string
          approval_at?: string | null
          attendance?: number | null
          attendance_note?: string | null
          baseline?: number | null
          blurb?: string | null
          channel_slugs?: string[] | null
          checked_at?: string | null
          created_at?: string
          edit_burst_ratio?: number | null
          edits_recent?: number | null
          enabled?: boolean
          enwiki_title?: string
          first_detected_at?: string | null
          headline?: string
          live_from?: string | null
          live_to?: string | null
          ongoing?: boolean
          peak?: number | null
          publishers?: string[] | null
          shape?: string | null
          slug?: string
          spike_ratio?: number | null
          verdict?: string
          views_daily?: Json | null
        }
        Relationships: []
      }
    }
    Views: {
      hero_cast_untagged: {
        Row: {
          fame_score: number | null
          id: string | null
          name: string | null
          publisher: string | null
        }
        ComputedFields: never
        Insert: {
          fame_score?: number | null
          id?: string | null
          name?: string | null
          publisher?: string | null
        }
        Update: {
          fame_score?: number | null
          id?: string | null
          name?: string | null
          publisher?: string | null
        }
        Relationships: []
      }
      hero_relationship_blurb_queue: {
        Row: {
          fame_a: number | null
          fame_b: number | null
          fame_total: number | null
          hero_a: string | null
          hero_b: string | null
          kind: string | null
          name_a: string | null
          name_b: string | null
          publisher: string | null
          same_cast: boolean | null
          shared_casts: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      social_post_results_latest: {
        Row: {
          comments: number | null
          id: string | null
          likes: number | null
          note: string | null
          platform: string | null
          post_id: string | null
          post_url: string | null
          recorded_at: string | null
          shares: number | null
          source: string | null
          views: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "social_post_results_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _apply_hero_field: {
        Args: { p_field: string; p_hero_id: string; p_value: string }
        Returns: undefined
      }
      _contrib_field_type: { Args: { p_field: string }; Returns: string }
      _parse_str_list: { Args: { p_raw: string }; Returns: string[] }
      _report_reason_ok: {
        Args: { p_reason: string; p_target: string }
        Returns: boolean
      }
      admin_activity_feed: {
        Args: { p_before?: string; p_kind?: string; p_limit?: number }
        Returns: Json
      }
      admin_add_comicvine_heroes: {
        Args: { p_heroes: Json }
        Returns: {
          comicvine_id: string
          id: string
        }[]
      }
      admin_audience_breakdown: {
        Args: { p_days?: number; p_who?: string }
        Returns: Json
      }
      admin_audience_sessions: {
        Args: {
          p_before?: string
          p_browser?: string
          p_country?: string
          p_days?: number
          p_device?: string
          p_limit?: number
          p_source?: string
          p_who?: string
        }
        Returns: Json
      }
      admin_community_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_cron_status: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_data_quality: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_delete_campaign: { Args: { p_id: string }; Returns: number }
      admin_delete_hero: { Args: { p_hero_id: string }; Returns: number }
      admin_edit_hero: {
        Args: {
          p_hero_id: string
          p_kind: string
          p_new_value: string
          p_target_field: string
        }
        Returns: Json
      }
      admin_events_health: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_list_watched_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          accent: string | null
          approval: string
          approval_at: string | null
          attendance: number | null
          attendance_note: string | null
          baseline: number | null
          blurb: string | null
          channel_slugs: string[] | null
          checked_at: string | null
          created_at: string
          edit_burst_ratio: number | null
          edits_recent: number | null
          enabled: boolean
          enwiki_title: string
          first_detected_at: string | null
          headline: string
          live_from: string | null
          live_to: string | null
          ongoing: boolean
          peak: number | null
          publishers: string[] | null
          shape: string | null
          slug: string
          spike_ratio: number | null
          verdict: string
          views_daily: Json | null
        }[]
        SetofOptions: {
          from: "*"
          to: "watched_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_mark_comicvine_unmatched: {
        Args: { p_hero_id: string }
        Returns: undefined
      }
      admin_member_detail: { Args: { p_user_id: string }; Returns: Json }
      admin_merge_heroes: {
        Args: { p_loser: string; p_winner: string }
        Returns: undefined
      }
      admin_recent_client_errors: {
        Args: { p_days?: number; p_limit?: number }
        Returns: Json
      }
      admin_reenrich_hero: { Args: { p_id: string }; Returns: string }
      admin_refresh_fame: { Args: Record<PropertyKey, never>; Returns: number }
      admin_refresh_metrics: {
        Args: { p_max_age_seconds?: number; p_scope?: string }
        Returns: boolean
      }
      admin_reports_queue: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_reason?: string
          p_status?: string
        }
        Returns: Json
      }
      admin_reschedule_cron: {
        Args: { p_jobname: string; p_limit?: number; p_schedule: string }
        Returns: string
      }
      admin_resolve_report: {
        Args: { p_decision: string; p_id: number; p_note: string }
        Returns: Json
      }
      admin_retry_failed: { Args: Record<PropertyKey, never>; Returns: number }
      admin_review_contribution: {
        Args: { p_decision: string; p_id: number; p_reason: string }
        Returns: Json
      }
      admin_review_queue: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: Json
      }
      admin_run_drain: { Args: { p_limit?: number }; Returns: string }
      admin_run_wikidata_enrich: { Args: { p_limit?: number }; Returns: string }
      admin_run_wikidata_resolve: {
        Args: { p_limit?: number }
        Returns: string
      }
      admin_set_comicvine_match: {
        Args: { p_comicvine_id: string; p_hero_id: string }
        Returns: undefined
      }
      admin_set_drain_cron: { Args: { p_enabled: boolean }; Returns: string }
      admin_set_supporter: {
        Args: { p_on: boolean; p_user_id: string }
        Returns: undefined
      }
      admin_set_universe: {
        Args: { p_hero_id: string; p_publisher: string }
        Returns: Json
      }
      admin_set_watched_event_approval: {
        Args: { p_approval: string; p_slug: string }
        Returns: number
      }
      admin_set_watched_event_enabled: {
        Args: { p_enabled: boolean; p_slug: string }
        Returns: number
      }
      admin_snapshot_now: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_stop_run: { Args: { p_run_id: number }; Returns: boolean }
      admin_toggle_cron: {
        Args: { p_enabled: boolean; p_jobname: string }
        Returns: string
      }
      admin_traffic_overview: { Args: { p_days?: number }; Returns: Json }
      admin_upsert_campaign: {
        Args: {
          p_accent?: string
          p_blurb?: string
          p_ends_at: string
          p_franchise?: string
          p_headline: string
          p_hero_ids?: string[]
          p_id?: string
          p_label: string
          p_priority?: number
          p_starts_at?: string
          p_title_id?: string
        }
        Returns: string
      }
      apply_backfilled_movers: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      attribute_surge: {
        Args: { p_breakout: string; p_hero_id: string }
        Returns: {
          cause_date: string
          cause_id: string
          cause_kind: string
          cause_label: string
          confidence: string
          lag_days: number
        }[]
      }
      auth_lookup_email: { Args: { p_email: string }; Returns: Json }
      auto_tier_unrated_pool: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      biography_chapters: { Args: { p_hero_id: string }; Returns: Json }
      browse_cover_pool: {
        Args: { p_limit: number; p_slug: string }
        Returns: {
          id: string
          image_md_url: string
          image_url: string
          name: string
          portrait_url: string
        }[]
      }
      cache_hero_comicvine_data: {
        Args: { p_id: string; p_powers: string[]; p_summary: string }
        Returns: undefined
      }
      cast_matchup_vote: {
        Args: { p_a: string; p_b: string; p_picked: string }
        Returns: Json
      }
      cast_matchup_vote_v2: {
        Args: {
          p_a: string
          p_b: string
          p_picked: string
          p_voter_key: string
        }
        Returns: Json
      }
      cast_team_battle_vote: {
        Args: { p_a: string; p_b: string; p_picked: string }
        Returns: Json
      }
      catalog_distributions: { Args: Record<PropertyKey, never>; Returns: Json }
      catalog_health: { Args: Record<PropertyKey, never>; Returns: Json }
      category_base_rows: {
        Args: { p_search?: string; p_slug: string }
        Returns: {
          alignment: string
          gender: string
          powerstats_total: number
          publisher: string
        }[]
      }
      category_facet_counts: {
        Args: {
          p_alignment?: string
          p_gender?: string
          p_has_stats?: boolean
          p_publisher?: string
          p_search?: string
          p_slug: string
        }
        Returns: Json
      }
      channel_videos_needing_discovery: {
        Args: { p_limit?: number }
        Returns: {
          id: string
          matched_title: string
          title: string
        }[]
      }
      classify_bot_traffic: {
        Args: {
          p_days?: number
          p_max_sessions?: number
          p_max_views_hour?: number
        }
        Returns: number
      }
      classify_user_agent: { Args: { p_ua: string }; Returns: string }
      compute_admin_community_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      compute_catalog_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      compute_enrichment_progress: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      compute_explore_bundle: {
        Args: { p_browse_per_slug?: number; p_browse_slugs: string[] }
        Returns: Json
      }
      compute_fame_score: {
        Args: {
          p_n_issue: number
          p_n_movie: number
          p_n_site: number
          p_tier: number
        }
        Returns: number
      }
      compute_get_source_coverage: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      compute_most_feared: {
        Args: { p_limit: number }
        Returns: {
          feared_by: number
          id: string
        }[]
      }
      compute_pulse_sections: {
        Args: { p_per_kind: number }
        Returns: {
          accent: string
          cause_confidence: string
          cause_date: string
          cause_kind: string
          cause_label: string
          character_count: number
          edition_slug: string
          entity_id: string
          event_id: string
          headline: string
          image_url: string
          kind: string
          max_fame: number
          media_key: string
          occurred_at: string
          provider: string
          publisher: string
          release_date: string
          subtype: string
          window_from: string
          window_to: string
        }[]
      }
      debut_month_of: { Args: { p_first_issue: Json }; Returns: number }
      enrichment_progress: { Args: Record<PropertyKey, never>; Returns: Json }
      extract_revealed_cast: { Args: { p_text: string }; Returns: string[] }
      find_duplicate_heroes: {
        Args: { p_limit?: number }
        Returns: {
          comicvine_id: string
          comicvine_status: string
          hero_id: string
          image_url: string
          issue_count: number
          name: string
          publisher: string
          superhero_api_id: string
          wikidata_qid: string
        }[]
      }
      freeze_event_edition: { Args: { p_slug: string }; Returns: string }
      freeze_live_editions: { Args: Record<PropertyKey, never>; Returns: Json }
      get_active_campaigns: {
        Args: { p_chars?: number; p_limit?: number }
        Returns: {
          accent: string
          backdrop_url: string
          blurb: string
          campaign_id: string
          headline: string
          hero_avatar_url: string
          hero_id: string
          hero_image_url: string
          hero_name: string
          hero_portrait_url: string
          label: string
          poster_url: string
          title_id: string
        }[]
      }
      get_browse_covers: {
        Args: { p_per_slug?: number; p_slugs: string[] }
        Returns: {
          id: string
          image_md_url: string
          image_url: string
          name: string
          portrait_url: string
          pos: number
          slug: string
        }[]
      }
      get_daily_distribution: { Args: { p_date: string }; Returns: Json }
      get_daily_hero: { Args: { p_date?: string }; Returns: Json }
      get_debuts_this_month: {
        Args: { p_limit?: number; p_max_chars?: number; p_min_fame?: number }
        Returns: {
          characters: Json
          cover_url: string
          debut_year: number
          issue_id: string
          issue_number: string
          series_name: string
        }[]
      }
      get_era_timeline: {
        Args: { per_era?: number }
        Returns: {
          era: string
          hero_id: string
          image_url: string
          name: string
          portrait_url: string
          year: number
        }[]
      }
      get_event_dossier: { Args: { p_slug: string }; Returns: Json }
      get_event_edition: {
        Args: { p_edition: string; p_slug: string }
        Returns: Json
      }
      get_event_hub: { Args: { p_slug: string }; Returns: Json }
      get_event_index: { Args: Record<PropertyKey, never>; Returns: Json }
      get_explore_bundle: {
        Args: { p_browse_per_slug?: number; p_browse_slugs: string[] }
        Returns: Json
      }
      get_family_opponents: {
        Args: { p_hero_id: string; p_limit?: number }
        Returns: {
          alignment: string
          id: string
          image_md_url: string
          image_url: string
          name: string
          portrait_url: string
          publisher: string
        }[]
      }
      get_hero_event_moments: {
        Args: { p_hero_id: string; p_limit?: number }
        Returns: Json
      }
      get_hero_neighborhood: {
        Args: { p_hero_id: string; p_limit?: number }
        Returns: Json
      }
      get_house: { Args: { p_slug: string }; Returns: Json }
      get_live_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          accent: string
          blurb: string
          headline: string
          live_from: string
          live_to: string
          ongoing: boolean
          shape: string
          slug: string
          spike_ratio: number
        }[]
      }
      get_matchup_tally: { Args: { p_a: string; p_b: string }; Returns: Json }
      get_matchup_tally_v2: {
        Args: { p_a: string; p_b: string; p_voter_key: string }
        Returns: Json
      }
      get_most_feared: {
        Args: { p_limit?: number }
        Returns: {
          alignment: string
          feared_by: number
          id: string
          image_md_url: string
          image_url: string
          name: string
          portrait_url: string
          publisher: string
        }[]
      }
      get_my_battle_record: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_contributions: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_daily_streak: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_for_you: {
        Args: { p_limit?: number }
        Returns: {
          id: string
          image_url: string
          name: string
          portrait_url: string
        }[]
      }
      get_my_taste_profile: { Args: Record<PropertyKey, never>; Returns: Json }
      get_new_comics: {
        Args: {
          p_chars_per_issue?: number
          p_days?: number
          p_limit?: number
          p_min_fame?: number
        }
        Returns: {
          cover_url: string
          hero_id: string
          hero_image_url: string
          hero_name: string
          hero_portrait_url: string
          issue_id: string
          issue_number: string
          max_fame: number
          publisher: string
          store_date: string
          volume_name: string
        }[]
      }
      get_pending_build_ids: { Args: { p_limit?: number }; Returns: string[] }
      get_public_profiles: {
        Args: { p_ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
        }[]
      }
      get_pulse_candidates: {
        Args: { p_per_kind?: number }
        Returns: {
          accent: string
          cause_confidence: string
          cause_date: string
          cause_kind: string
          cause_label: string
          character_count: number
          edition_slug: string
          entity_id: string
          event_id: string
          headline: string
          image_url: string
          kind: string
          max_fame: number
          media_key: string
          occurred_at: string
          provider: string
          publisher: string
          release_date: string
          subtype: string
          window_from: string
          window_to: string
        }[]
      }
      get_recent_trailers: {
        Args: { p_hours?: number; p_limit?: number }
        Returns: {
          backdrop_url: string
          character_count: number
          max_fame: number
          media_type: string
          poster_url: string
          published_at: string
          release_date: string
          title: string
          title_id: string
          video_key: string
          video_name: string
          video_type: string
        }[]
      }
      get_related_heroes: {
        Args: {
          p_hero_id: string
          p_kind?: string
          p_limit?: number
          p_same_universe?: boolean
        }
        Returns: {
          alignment: string
          id: string
          image_md_url: string
          image_url: string
          name: string
          portrait_url: string
          publisher: string
          rank: number
          source: string
        }[]
      }
      get_relationship: {
        Args: { p_a: string; p_b: string }
        Returns: {
          cross_universe: boolean
          family_relation: string
          is_ally: boolean
          is_curated: boolean
          is_enemy: boolean
          is_teammate: boolean
        }[]
      }
      get_shared_titles: {
        Args: { p_a: string; p_b: string; p_limit?: number }
        Returns: Json
      }
      get_source_coverage: { Args: Record<PropertyKey, never>; Returns: Json }
      get_streaks_at_risk: {
        Args: { p_min?: number }
        Returns: {
          streak: number
          user_id: string
        }[]
      }
      get_team_battle_tally: {
        Args: { p_a: string; p_b: string }
        Returns: Json
      }
      get_team_roster: {
        Args: { p_limit?: number; p_team_id: string }
        Returns: {
          combat: number
          durability: number
          id: string
          image_url: string
          intelligence: number
          name: string
          portrait_url: string
          power: number
          publisher: string
          rank: number
          speed: number
          strength: number
        }[]
      }
      get_team_synergy: { Args: { p_hero_ids: string[] }; Returns: Json }
      get_top_rivalries: {
        Args: { p_limit?: number }
        Returns: {
          a_id: string
          a_image_url: string
          a_name: string
          a_portrait_url: string
          a_publisher: string
          b_id: string
          b_image_url: string
          b_name: string
          b_portrait_url: string
          b_publisher: string
          cross_universe: boolean
        }[]
      }
      get_trending_for_user: {
        Args: { p_limit?: number; p_user_id: string }
        Returns: {
          context_title: string
          id: string
          image_url: string
          name: string
          portrait_url: string
        }[]
      }
      get_trending_heroes: {
        Args: { p_bucket?: string; p_limit?: number }
        Returns: {
          context_title: string
          id: string
          image_url: string
          media_type: string
          name: string
          portrait_url: string
          provider: string
          release_date: string
        }[]
      }
      get_trending_heroes_wiki: {
        Args: { p_limit?: number; p_min_week?: number }
        Returns: {
          avatar_url: string
          id: string
          image_url: string
          name: string
          pageviews_spike: number
          pageviews_week: number
          portrait_url: string
        }[]
      }
      get_trending_on_screen: {
        Args: { p_chars_per_title?: number; p_limit?: number }
        Returns: {
          backdrop_url: string
          hero_id: string
          hero_image_url: string
          hero_name: string
          hero_portrait_url: string
          media_type: string
          poster_url: string
          provider: string
          release_date: string
          title: string
          title_id: string
          trailer_key: string
        }[]
      }
      get_trending_titles: {
        Args: {
          p_bucket: string
          p_chars_per_title?: number
          p_title_limit?: number
        }
        Returns: {
          backdrop_url: string
          hero_avatar_url: string
          hero_id: string
          hero_image_url: string
          hero_name: string
          hero_portrait_url: string
          media_type: string
          overview: string
          poster_url: string
          provider: string
          provider_logo: string
          release_date: string
          title: string
          title_id: string
        }[]
      }
      get_trending_titles_multi: {
        Args: {
          p_buckets: string[]
          p_chars_per_title?: number
          p_title_limit?: number
        }
        Returns: {
          backdrop_url: string
          bucket: string
          hero_avatar_url: string
          hero_id: string
          hero_image_url: string
          hero_name: string
          hero_portrait_url: string
          media_type: string
          overview: string
          poster_url: string
          provider: string
          provider_logo: string
          release_date: string
          title: string
          title_id: string
        }[]
      }
      has_description: {
        Args: {
          h: Omit<
            Database["public"]["Tables"]["heroes"]["Row"],
            Database["public"]["Tables"]["heroes"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      hero_mentions_in: {
        Args: { p_text: string }
        Returns: Record<string, unknown>
      }
      heroes_aliases_text: { Args: { arr: string[] }; Returns: string }
      invoke_edge_function: {
        Args: {
          p_body?: Json
          p_fn: string
          p_jobname?: string
          p_timeout_ms?: number
        }
        Returns: number
      }
      link_tmdb_cast: { Args: Record<PropertyKey, never>; Returns: number }
      link_tmdb_cast_if_new_enrichment: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      mark_hero_unresolved: { Args: { p_hero_id: string }; Returns: undefined }
      match_channel_videos: { Args: Record<PropertyKey, never>; Returns: Json }
      match_title_for_video: { Args: { p_text: string }; Returns: string }
      merge_backfilled_edition: {
        Args: {
          p_accent: string
          p_baseline: number
          p_curve: Json
          p_edition: string
          p_headline: string
          p_live_from: string
          p_live_to: string
          p_peak: number
          p_slug: string
          p_spike: number
        }
        Returns: string
      }
      name_key: { Args: { p: string }; Returns: string }
      nightly_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      normalize_match_text: { Args: { p_text: string }; Returns: string }
      note_own_sessions: { Args: { p_since: string }; Returns: undefined }
      pick_daily_debate: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      post_take: {
        Args: { p_a: string; p_b: string; p_body: string; p_picked: string }
        Returns: Json
      }
      prune_operational_logs: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      pulse_face_weight: {
        Args: { p_fame: number; p_spike: number }
        Returns: number
      }
      purge_page_view_ips: { Args: { p_keep_days?: number }; Returns: number }
      rebuild_backfilled_movers: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      rebuild_hero_relationships: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      rebuild_teams: { Args: Record<PropertyKey, never>; Returns: undefined }
      recompute_fame_scores: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      recompute_issue_max_fame: {
        Args: { p_issue_id: string }
        Returns: number
      }
      reconcile_edge_invocations: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      record_daily_completion: {
        Args: { p_surface: string }
        Returns: undefined
      }
      record_daily_result: {
        Args: { p_date: string; p_guesses: number; p_won: boolean }
        Returns: undefined
      }
      refresh_admin_metrics: { Args: { p_scope?: string }; Returns: undefined }
      refresh_explore_bundle: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      refresh_fame: { Args: Record<PropertyKey, never>; Returns: number }
      refresh_section_cache: { Args: { p_key: string }; Returns: undefined }
      register_film_match: {
        Args: {
          p_cv_name: string
          p_media_type: string
          p_title: string
          p_tmdb_id: string
        }
        Returns: undefined
      }
      register_media_match: {
        Args: {
          p_cv_name: string
          p_external_id: string
          p_media_type: string
          p_source: string
          p_title: string
        }
        Returns: undefined
      }
      resolve_daily_debate: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      resolve_hero_qid: {
        Args: { p_hero_id: string; p_qid: string }
        Returns: undefined
      }
      resolve_revealed_cast: { Args: { p_names: string[] }; Returns: string[] }
      search_heroes: {
        Args: {
          alignment_filter?: string
          publisher_filter?: string
          result_limit?: number
          result_offset?: number
          search_query: string
        }
        Returns: {
          aliases: string[]
          alignment: string
          avatar_url: string
          fame_score: number
          full_name: string
          id: string
          image_md_url: string
          image_url: string
          name: string
          portrait_url: string
          publisher: string
        }[]
      }
      set_daily_debate: {
        Args: { p_a: string; p_b: string; p_date: string; p_hook: string }
        Returns: undefined
      }
      set_take_status: {
        Args: { p_status: string; p_take_id: string }
        Returns: Json
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      slugify_team: { Args: { p_name: string }; Returns: string }
      snapshot_catalog_health: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      submit_contribution: {
        Args: {
          p_hero_id: string
          p_kind: string
          p_new_value: string
          p_note: string
          p_target_field: string
        }
        Returns: Json
      }
      submit_report: {
        Args: {
          p_detail: string
          p_hero_id: string
          p_image_url: string
          p_reason: string
          p_take_id?: string
          p_target_type: string
        }
        Returns: Json
      }
      surge_started_at: { Args: { p_series: Json }; Returns: string }
      toggle_take_agreement: {
        Args: { p_take_id: string; p_voter_key: string }
        Returns: Json
      }
      touch_last_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
      video_segment_names_title: {
        Args: { p_name: string; p_segment: string }
        Returns: boolean
      }
      video_title_match_is_credible: {
        Args: { p_title: string; p_video: string }
        Returns: boolean
      }
      viewer_blocks_author: { Args: { p_author: string }; Returns: boolean }
      visitor_labels: {
        Args: { p_since: string }
        Returns: {
          kind: string
          session_id: string
          visitor: string
          why: string
        }[]
      }
    }
    Enums: {
      relation_kind:
        | "parent"
        | "child"
        | "sibling"
        | "spouse"
        | "grandparent"
        | "grandchild"
        | "aunt_uncle"
        | "niece_nephew"
        | "cousin"
        | "in_law"
        | "ancestor"
        | "clone"
        | "other"
        | "descendant"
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
      relation_kind: [
        "parent",
        "child",
        "sibling",
        "spouse",
        "grandparent",
        "grandchild",
        "aunt_uncle",
        "niece_nephew",
        "cousin",
        "in_law",
        "ancestor",
        "clone",
        "other",
        "descendant",
      ],
    },
  },
} as const
