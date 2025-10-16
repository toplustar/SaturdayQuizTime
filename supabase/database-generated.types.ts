export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          operationName?: string
          query?: string
          variables?: Json
          extensions?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      anagrama_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          hints_taken: boolean
          id: string
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          hints_taken: boolean
          id?: string
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          hints_taken?: boolean
          id?: string
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anagrama_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_anagrama_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
        ]
      }
      anonymous_puzzle_reads: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          id: string
          puzzle_id: string
          updated_at: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          id?: string
          puzzle_id: string
          updated_at?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          id?: string
          puzzle_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_anonymous_puzzle_reads_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
        ]
      }
      anonymous_quiz_reads: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          id: string
          updated_at: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          id?: string
          updated_at?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_anonymous_quiz_reads_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
        ]
      }
      anonymous_users: {
        Row: {
          created_at: string | null
          fingerprint_id: string
          id: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          fingerprint_id: string
          id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          fingerprint_id?: string
          id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anonymous_users_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      artmuddle_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          gave_up: boolean
          id: string
          moves: number
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          gave_up: boolean
          id?: string
          moves: number
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          gave_up?: boolean
          id?: string
          moves?: number
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_artmuddle_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_artmuddle_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      crossword_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          grid_size: string
          hints_taken: boolean
          id: string
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          grid_size: string
          hints_taken: boolean
          id?: string
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          grid_size?: string
          hints_taken?: boolean
          id?: string
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_crossword_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_crossword_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      cryptex_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          hints_used: number
          id: string
          moves: number
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          hints_used: number
          id?: string
          moves: number
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          hints_used?: number
          id?: string
          moves?: number
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_cryptex_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_cryptex_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      cryptic_crossword_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          grid_size: string
          hints_taken: boolean
          id: string
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          grid_size: string
          hints_taken: boolean
          id?: string
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          grid_size?: string
          hints_taken?: boolean
          id?: string
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_cryptic_crossword_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_cryptic_crossword_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      edition_sends: {
        Row: {
          chunks_completed: number
          chunks_created: number
          completed_at: string | null
          edition: string | null
          edition_validated_at: string | null
          error_message: string | null
          id: string
          input_validated_at: string | null
          is_premium: boolean | null
          is_test: boolean | null
          log: Json
          scheduled_for: string | null
          submitted_at: string
          submitted_by: string | null
          time_validated_at: string | null
          updated_at: string | null
        }
        Insert: {
          chunks_completed?: number
          chunks_created?: number
          completed_at?: string | null
          edition?: string | null
          edition_validated_at?: string | null
          error_message?: string | null
          id?: string
          input_validated_at?: string | null
          is_premium?: boolean | null
          is_test?: boolean | null
          log?: Json
          scheduled_for?: string | null
          submitted_at?: string
          submitted_by?: string | null
          time_validated_at?: string | null
          updated_at?: string | null
        }
        Update: {
          chunks_completed?: number
          chunks_created?: number
          completed_at?: string | null
          edition?: string | null
          edition_validated_at?: string | null
          error_message?: string | null
          id?: string
          input_validated_at?: string | null
          is_premium?: boolean | null
          is_test?: boolean | null
          log?: Json
          scheduled_for?: string | null
          submitted_at?: string
          submitted_by?: string | null
          time_validated_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      fragments_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          hints_taken: boolean
          id: string
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          hints_taken: boolean
          id?: string
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          hints_taken?: boolean
          id?: string
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fragments_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragments_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mini_crossword_scores: {
        Row: {
          anonymous_user_id: string | null
          edition: string
          grid_size: string
          hints_taken: boolean
          id: string
          seconds: number
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          edition: string
          grid_size: string
          hints_taken: boolean
          id?: string
          seconds: number
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          edition?: string
          grid_size?: string
          hints_taken?: boolean
          id?: string
          seconds?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mini_crossword_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mini_crossword_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      moviematrix_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          id: string
          moves: number
          movies_found: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          id?: string
          moves: number
          movies_found?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          id?: string
          moves?: number
          movies_found?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_moviematrix_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_moviematrix_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      outoforder_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          guesses: Json | null
          id: string
          solved: boolean
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          guesses?: Json | null
          id?: string
          solved: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          guesses?: Json | null
          id?: string
          solved?: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_outoforder_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_outoforder_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_users: {
        Row: {
          active: boolean
          created_at: string | null
          id: string
          stripe_customer_id: string
          team_name: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string | null
          id: string
          stripe_customer_id: string
          team_name: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string | null
          id?: string
          stripe_customer_id?: string
          team_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "premium_users_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_codes: {
        Row: {
          code: string
          created_at: string
          email: string
          id: string
          session_id: string
          used_at: string | null
        }
        Insert: {
          code: string
          created_at?: string
          email: string
          id?: string
          session_id: string
          used_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          email?: string
          id?: string
          session_id?: string
          used_at?: string | null
        }
        Relationships: []
      }
      puzzle_states: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          game: Json
          id: string
          lifecycle: Json
          puzzle_id: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          game: Json
          id?: string
          lifecycle: Json
          puzzle_id: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          game?: Json
          id?: string
          lifecycle?: Json
          puzzle_id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_puzzle_states_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_puzzle_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          id: string
          questions: Json
          score: number
          submitted: boolean
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          id?: string
          questions: Json
          score: number
          submitted?: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          id?: string
          questions?: Json
          score?: number
          submitted?: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_quiz_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_quiz_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      quizmasterflash_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          distance: number
          edition: string
          guesses: number
          id: string
          solved: boolean
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          distance: number
          edition: string
          guesses: number
          id?: string
          solved: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          distance?: number
          edition?: string
          guesses?: number
          id?: string
          solved?: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_quizmasterflash_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_quizmasterflash_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      select_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          handle: string
          id: string
          questions: Json
          score: number
          submitted: boolean
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          handle: string
          id?: string
          questions: Json
          score: number
          submitted?: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          handle?: string
          id?: string
          questions?: Json
          score?: number
          submitted?: boolean
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_select_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_select_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      sudoku_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          difficulty: Database["public"]["Enums"]["public_sudoku_scores_difficulty_type"]
          edition: string
          hints_taken: boolean
          id: string
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          difficulty: Database["public"]["Enums"]["public_sudoku_scores_difficulty_type"]
          edition: string
          hints_taken: boolean
          id?: string
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          difficulty?: Database["public"]["Enums"]["public_sudoku_scores_difficulty_type"]
          edition?: string
          hints_taken?: boolean
          id?: string
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_sudoku_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_sudoku_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      titletrace_scores: {
        Row: {
          anonymous_user_id: string | null
          clues_revealed: number | null
          created_at: string
          edition: string | null
          id: string
          letters_revealed: number | null
          solved: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          clues_revealed?: number | null
          created_at?: string
          edition?: string | null
          id?: string
          letters_revealed?: number | null
          solved?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          clues_revealed?: number | null
          created_at?: string
          edition?: string | null
          id?: string
          letters_revealed?: number | null
          solved?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "titletrace_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "titletrace_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string | null
          deletion_sms_sent: string | null
          id: string
          notify: Database["public"]["Enums"]["public_users_notify_type"] | null
          pinned_games: string[]
          supertokens_id: string | null
          updated_at: string | null
          upgrade_sms_sent: string | null
          weekly_sms_sent: number
        }
        Insert: {
          created_at?: string | null
          deletion_sms_sent?: string | null
          id: string
          notify?:
            | Database["public"]["Enums"]["public_users_notify_type"]
            | null
          pinned_games?: string[]
          supertokens_id?: string | null
          updated_at?: string | null
          upgrade_sms_sent?: string | null
          weekly_sms_sent?: number
        }
        Update: {
          created_at?: string | null
          deletion_sms_sent?: string | null
          id?: string
          notify?:
            | Database["public"]["Enums"]["public_users_notify_type"]
            | null
          pinned_games?: string[]
          supertokens_id?: string | null
          updated_at?: string | null
          upgrade_sms_sent?: string | null
          weekly_sms_sent?: number
        }
        Relationships: [
          {
            foreignKeyName: "public_users_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
        ]
      }
      users_relationships: {
        Row: {
          created_at: string | null
          first_user_id: string
          second_user_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          first_user_id: string
          second_user_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          first_user_id?: string
          second_user_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_users_relationships_first_user_id_fkey"
            columns: ["first_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_users_relationships_second_user_id_fkey"
            columns: ["second_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      whoami_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          id: string
          score_key: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          id?: string
          score_key: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          id?: string
          score_key?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_whoami_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_whoami_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      wordoku_scores: {
        Row: {
          anonymous_user_id: string | null
          created_at: string | null
          edition: string
          hints_used: number
          id: string
          moves: number
          seconds: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition: string
          hints_used: number
          id?: string
          moves: number
          seconds: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          anonymous_user_id?: string | null
          created_at?: string | null
          edition?: string
          hints_used?: number
          id?: string
          moves?: number
          seconds?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_wordoku_scores_anonymous_user_id_fkey"
            columns: ["anonymous_user_id"]
            isOneToOne: false
            referencedRelation: "anonymous_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_wordoku_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      auth_users: {
        Row: {
          created_at: string | null
          email: string | null
          id: string | null
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_scores_averages: {
        Row: {
          average: number | null
          edition: string | null
        }
        Relationships: []
      }
      quiz_scores_questions_averages: {
        Row: {
          averages: Json | null
          edition: string | null
        }
        Relationships: []
      }
      select_scores_averages: {
        Row: {
          average: number | null
          handle: string | null
        }
        Relationships: []
      }
      select_scores_questions_averages: {
        Row: {
          averages: Json | null
          handle: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      append_to_log_in_row: {
        Args: {
          row_id: string
          message: string
        }
        Returns: undefined
      }
      increase_weekly_sms: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      public_sudoku_scores_difficulty_type: "easy" | "medium" | "hard"
      public_users_notify_type: "phone" | "email"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
