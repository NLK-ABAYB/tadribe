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
      absence_reminders: {
        Row: {
          channel: string
          created_at: string
          enrollment_id: string
          id: string
          organization_id: string
          sent_by: string | null
          sent_on: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          enrollment_id: string
          id?: string
          organization_id: string
          sent_by?: string | null
          sent_on?: string
        }
        Update: {
          channel?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          organization_id?: string
          sent_by?: string | null
          sent_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "absence_reminders_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absence_reminders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absence_reminders_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          cost_usd: number
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          input_tokens: number
          kind: string
          organization_id: string | null
          output_tokens: number
          status: string
          user_id: string | null
          web_searches: number
        }
        ComputedFields: never
        Insert: {
          cost_usd?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          input_tokens?: number
          kind: string
          organization_id?: string | null
          output_tokens?: number
          status?: string
          user_id?: string | null
          web_searches?: number
        }
        Update: {
          cost_usd?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          input_tokens?: number
          kind?: string
          organization_id?: string | null
          output_tokens?: number
          status?: string
          user_id?: string | null
          web_searches?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_emails: {
        Row: {
          alerts: Json
          created_at: string
          error: string | null
          id: string
          profile_id: string
          sent_for: string
          status: string
        }
        ComputedFields: never
        Insert: {
          alerts: Json
          created_at?: string
          error?: string | null
          id?: string
          profile_id: string
          sent_for: string
          status?: string
        }
        Update: {
          alerts?: Json
          created_at?: string
          error?: string | null
          id?: string
          profile_id?: string
          sent_for?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_emails_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_preferences: {
        Row: {
          days: Json
          email_frequency: string
          muted: string[]
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          days?: Json
          email_frequency?: string
          muted?: string[]
          profile_id: string
          updated_at?: string
        }
        Update: {
          days?: Json
          email_frequency?: string
          muted?: string[]
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      apprentice_visits: {
        Row: {
          apprentice_present: boolean | null
          created_at: string | null
          document_url: string | null
          enrollment_id: string
          id: string
          next_actions: string | null
          objectives_review: Json | null
          organization_id: string
          summary: string | null
          trainer_id: string | null
          tutor_present: boolean | null
          visit_date: string
          visit_type: string | null
        }
        ComputedFields: never
        Insert: {
          apprentice_present?: boolean | null
          created_at?: string | null
          document_url?: string | null
          enrollment_id: string
          id?: string
          next_actions?: string | null
          objectives_review?: Json | null
          organization_id: string
          summary?: string | null
          trainer_id?: string | null
          tutor_present?: boolean | null
          visit_date: string
          visit_type?: string | null
        }
        Update: {
          apprentice_present?: boolean | null
          created_at?: string | null
          document_url?: string | null
          enrollment_id?: string
          id?: string
          next_actions?: string | null
          objectives_review?: Json | null
          organization_id?: string
          summary?: string | null
          trainer_id?: string | null
          tutor_present?: boolean | null
          visit_date?: string
          visit_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apprentice_visits_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apprentice_visits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apprentice_visits_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
        ]
      }
      apprenticeship_periods: {
        Row: {
          apprentice_comment: string | null
          apprentice_comment_at: string | null
          centre_work: string
          company_work: string
          created_at: string
          enrollment_id: string
          id: string
          next_goals: string | null
          organization_id: string
          period_end: string
          period_start: string
          tutor_comment: string | null
          tutor_comment_at: string | null
        }
        ComputedFields: never
        Insert: {
          apprentice_comment?: string | null
          apprentice_comment_at?: string | null
          centre_work: string
          company_work: string
          created_at?: string
          enrollment_id: string
          id?: string
          next_goals?: string | null
          organization_id: string
          period_end: string
          period_start: string
          tutor_comment?: string | null
          tutor_comment_at?: string | null
        }
        Update: {
          apprentice_comment?: string | null
          apprentice_comment_at?: string | null
          centre_work?: string
          company_work?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          next_goals?: string | null
          organization_id?: string
          period_end?: string
          period_start?: string
          tutor_comment?: string | null
          tutor_comment_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apprenticeship_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apprenticeship_periods_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      attendances: {
        Row: {
          absence_justified: boolean | null
          absence_reason: string | null
          created_at: string | null
          enrollment_id: string
          id: string
          is_present: boolean | null
          organization_id: string
          session_slot_id: string
          signaled_to_funder: boolean | null
          signature_data: string | null
          signed_at: string | null
        }
        ComputedFields: never
        Insert: {
          absence_justified?: boolean | null
          absence_reason?: string | null
          created_at?: string | null
          enrollment_id: string
          id?: string
          is_present?: boolean | null
          organization_id: string
          session_slot_id: string
          signaled_to_funder?: boolean | null
          signature_data?: string | null
          signed_at?: string | null
        }
        Update: {
          absence_justified?: boolean | null
          absence_reason?: string | null
          created_at?: string | null
          enrollment_id?: string
          id?: string
          is_present?: boolean | null
          organization_id?: string
          session_slot_id?: string
          signaled_to_funder?: boolean | null
          signature_data?: string | null
          signed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendances_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendances_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendances_session_slot_id_fkey"
            columns: ["session_slot_id"]
            isOneToOne: false
            referencedRelation: "session_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          actor_id: string | null
          actor_role: Database["public"]["Enums"]["user_role"] | null
          diff: NonNullable<Json>
          hash: string
          id: string
          occurred_at: string
          operation: string
          organization_id: string
          prev_hash: string
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          diff: NonNullable<Json>
          hash: string
          id?: string
          occurred_at?: string
          operation: string
          organization_id: string
          prev_hash: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          diff?: NonNullable<Json>
          hash?: string
          id?: string
          occurred_at?: string
          operation?: string
          organization_id?: string
          prev_hash?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      beneficiaries: {
        Row: {
          address: Json | null
          apprentice_contract_end: string | null
          apprentice_contract_start: string | null
          birth_date: string | null
          company_id: string | null
          cpf_holder: boolean | null
          created_at: string | null
          disability_consent: boolean | null
          disability_details: string | null
          email: string | null
          first_name: string
          france_travail_id: string | null
          has_disability: boolean | null
          id: string
          is_apprentice: boolean | null
          job_title: string | null
          last_name: string
          notes: string | null
          organization_id: string
          phone: string | null
          profile_id: string | null
          qualification_level: string | null
          status: string | null
          tutor_contact_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: Json | null
          apprentice_contract_end?: string | null
          apprentice_contract_start?: string | null
          birth_date?: string | null
          company_id?: string | null
          cpf_holder?: boolean | null
          created_at?: string | null
          disability_consent?: boolean | null
          disability_details?: string | null
          email?: string | null
          first_name: string
          france_travail_id?: string | null
          has_disability?: boolean | null
          id?: string
          is_apprentice?: boolean | null
          job_title?: string | null
          last_name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          profile_id?: string | null
          qualification_level?: string | null
          status?: string | null
          tutor_contact_id?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: Json | null
          apprentice_contract_end?: string | null
          apprentice_contract_start?: string | null
          birth_date?: string | null
          company_id?: string | null
          cpf_holder?: boolean | null
          created_at?: string | null
          disability_consent?: boolean | null
          disability_details?: string | null
          email?: string | null
          first_name?: string
          france_travail_id?: string | null
          has_disability?: boolean | null
          id?: string
          is_apprentice?: boolean | null
          job_title?: string | null
          last_name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          profile_id?: string | null
          qualification_level?: string | null
          status?: string | null
          tutor_contact_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beneficiaries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiaries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiaries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiaries_tutor_contact_id_fkey"
            columns: ["tutor_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      beneficiary_private: {
        Row: {
          disability_consent: boolean
          disability_details: string | null
          has_disability: boolean
          id: string
          notes: string | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          disability_consent?: boolean
          disability_details?: string | null
          has_disability?: boolean
          id: string
          notes?: string | null
          organization_id: string
        }
        Update: {
          disability_consent?: boolean
          disability_details?: string | null
          has_disability?: boolean
          id?: string
          notes?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beneficiary_private_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiary_private_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bpf_declarations: {
        Row: {
          aggregates: Json | null
          created_at: string | null
          created_by: string | null
          generated_at: string | null
          id: string
          notes: string | null
          organization_id: string
          pdf_hash: string | null
          status: Database["public"]["Enums"]["bpf_status"]
          submitted_at: string | null
          updated_at: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          aggregates?: Json | null
          created_at?: string | null
          created_by?: string | null
          generated_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          pdf_hash?: string | null
          status?: Database["public"]["Enums"]["bpf_status"]
          submitted_at?: string | null
          updated_at?: string | null
          year: number
        }
        Update: {
          aggregates?: Json | null
          created_at?: string | null
          created_by?: string | null
          generated_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          pdf_hash?: string | null
          status?: Database["public"]["Enums"]["bpf_status"]
          submitted_at?: string | null
          updated_at?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "bpf_declarations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bpf_declarations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          assessment_result: string | null
          blocks_obtained: Json | null
          certificate_type: string
          certification_id: string | null
          certification_obtained: boolean | null
          created_at: string | null
          created_by: string | null
          duration_hours: number | null
          end_date: string | null
          enrollment_id: string
          id: string
          issued_date: string
          objectives_achieved: string[] | null
          objectives_pending: string[] | null
          organization_id: string
          pdf_url: string | null
          sent_to_beneficiary: boolean | null
          sent_to_funder: boolean | null
          start_date: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          assessment_result?: string | null
          blocks_obtained?: Json | null
          certificate_type: string
          certification_id?: string | null
          certification_obtained?: boolean | null
          created_at?: string | null
          created_by?: string | null
          duration_hours?: number | null
          end_date?: string | null
          enrollment_id: string
          id?: string
          issued_date: string
          objectives_achieved?: string[] | null
          objectives_pending?: string[] | null
          organization_id: string
          pdf_url?: string | null
          sent_to_beneficiary?: boolean | null
          sent_to_funder?: boolean | null
          start_date?: string | null
          title: string
        }
        Update: {
          assessment_result?: string | null
          blocks_obtained?: Json | null
          certificate_type?: string
          certification_id?: string | null
          certification_obtained?: boolean | null
          created_at?: string | null
          created_by?: string | null
          duration_hours?: number | null
          end_date?: string | null
          enrollment_id?: string
          id?: string
          issued_date?: string
          objectives_achieved?: string[] | null
          objectives_pending?: string[] | null
          organization_id?: string
          pdf_url?: string | null
          sent_to_beneficiary?: boolean | null
          sent_to_funder?: boolean | null
          start_date?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_certification_id_fkey"
            columns: ["certification_id"]
            isOneToOne: false
            referencedRelation: "certifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      certifications: {
        Row: {
          blocks: Json | null
          certifier: string | null
          code: string
          created_at: string | null
          equivalences: string | null
          france_competences_url: string | null
          id: string
          level: number | null
          organization_id: string | null
          outcomes: string | null
          pathways: string | null
          registry: string
          title: string
          updated_at: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          blocks?: Json | null
          certifier?: string | null
          code: string
          created_at?: string | null
          equivalences?: string | null
          france_competences_url?: string | null
          id?: string
          level?: number | null
          organization_id?: string | null
          outcomes?: string | null
          pathways?: string | null
          registry: string
          title: string
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          blocks?: Json | null
          certifier?: string | null
          code?: string
          created_at?: string | null
          equivalences?: string | null
          france_competences_url?: string | null
          id?: string
          level?: number | null
          organization_id?: string | null
          outcomes?: string | null
          pathways?: string | null
          registry?: string
          title?: string
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          address: Json | null
          created_at: string | null
          email: string | null
          id: string
          idcc: string | null
          is_client: boolean | null
          is_prospect: boolean | null
          naf_code: string | null
          name: string
          notes: string | null
          opco_id: string | null
          organization_id: string
          phone: string | null
          siren: string | null
          siret: string | null
          updated_at: string | null
          website: string | null
          workforce_size: number | null
        }
        ComputedFields: never
        Insert: {
          address?: Json | null
          created_at?: string | null
          email?: string | null
          id?: string
          idcc?: string | null
          is_client?: boolean | null
          is_prospect?: boolean | null
          naf_code?: string | null
          name: string
          notes?: string | null
          opco_id?: string | null
          organization_id: string
          phone?: string | null
          siren?: string | null
          siret?: string | null
          updated_at?: string | null
          website?: string | null
          workforce_size?: number | null
        }
        Update: {
          address?: Json | null
          created_at?: string | null
          email?: string | null
          id?: string
          idcc?: string | null
          is_client?: boolean | null
          is_prospect?: boolean | null
          naf_code?: string | null
          name?: string
          notes?: string | null
          opco_id?: string | null
          organization_id?: string
          phone?: string | null
          siren?: string | null
          siret?: string | null
          updated_at?: string | null
          website?: string | null
          workforce_size?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_opco_id_fkey"
            columns: ["opco_id"]
            isOneToOne: false
            referencedRelation: "opcos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "companies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          acknowledged_at: string | null
          assigned_to: string | null
          beneficiary_id: string | null
          category: string | null
          closed_at: string | null
          company_id: string | null
          complainant_name: string | null
          complainant_type: string | null
          created_at: string | null
          description: string
          id: string
          improvement_action_id: string | null
          organization_id: string
          reference: string
          resolution: string | null
          resolved_at: string | null
          root_cause: string | null
          session_id: string | null
          severity: Database["public"]["Enums"]["complaint_severity"] | null
          status: Database["public"]["Enums"]["complaint_status"] | null
          subject: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          assigned_to?: string | null
          beneficiary_id?: string | null
          category?: string | null
          closed_at?: string | null
          company_id?: string | null
          complainant_name?: string | null
          complainant_type?: string | null
          created_at?: string | null
          description: string
          id?: string
          improvement_action_id?: string | null
          organization_id: string
          reference: string
          resolution?: string | null
          resolved_at?: string | null
          root_cause?: string | null
          session_id?: string | null
          severity?: Database["public"]["Enums"]["complaint_severity"] | null
          status?: Database["public"]["Enums"]["complaint_status"] | null
          subject: string
          updated_at?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          assigned_to?: string | null
          beneficiary_id?: string | null
          category?: string | null
          closed_at?: string | null
          company_id?: string | null
          complainant_name?: string | null
          complainant_type?: string | null
          created_at?: string | null
          description?: string
          id?: string
          improvement_action_id?: string | null
          organization_id?: string
          reference?: string
          resolution?: string | null
          resolved_at?: string | null
          root_cause?: string | null
          session_id?: string | null
          severity?: Database["public"]["Enums"]["complaint_severity"] | null
          status?: Database["public"]["Enums"]["complaint_status"] | null
          subject?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_complaints_improvement"
            columns: ["improvement_action_id"]
            isOneToOne: false
            referencedRelation: "improvement_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: string | null
          contact_type: string | null
          created_at: string | null
          email: string | null
          first_name: string
          id: string
          is_active: boolean | null
          job_title: string | null
          last_name: string
          notes: string | null
          organization_id: string
          phone: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          contact_type?: string | null
          created_at?: string | null
          email?: string | null
          first_name: string
          id?: string
          is_active?: boolean | null
          job_title?: string | null
          last_name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          contact_type?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string
          id?: string
          is_active?: boolean | null
          job_title?: string | null
          last_name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conventions: {
        Row: {
          amount_ht: number
          company_id: string
          created_at: string
          end_date: string | null
          funding_type: Database["public"]["Enums"]["funding_type"] | null
          id: string
          notes: string | null
          organization_id: string
          pdf_url: string | null
          reference: string
          sent_at: string | null
          session_id: string | null
          signed_at: string | null
          signed_by_name: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["convention_status"]
          terms: string | null
          type: Database["public"]["Enums"]["convention_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_ht?: number
          company_id: string
          created_at?: string
          end_date?: string | null
          funding_type?: Database["public"]["Enums"]["funding_type"] | null
          id?: string
          notes?: string | null
          organization_id: string
          pdf_url?: string | null
          reference: string
          sent_at?: string | null
          session_id?: string | null
          signed_at?: string | null
          signed_by_name?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["convention_status"]
          terms?: string | null
          type?: Database["public"]["Enums"]["convention_type"]
          updated_at?: string
        }
        Update: {
          amount_ht?: number
          company_id?: string
          created_at?: string
          end_date?: string | null
          funding_type?: Database["public"]["Enums"]["funding_type"] | null
          id?: string
          notes?: string | null
          organization_id?: string
          pdf_url?: string | null
          reference?: string
          sent_at?: string | null
          session_id?: string | null
          signed_at?: string | null
          signed_by_name?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["convention_status"]
          terms?: string | null
          type?: Database["public"]["Enums"]["convention_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conventions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conventions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conventions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      disability_partners: {
        Row: {
          checked_on: string
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          missions: string[]
          name: string
          notes: string | null
          organization_id: string
          phone: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          checked_on?: string
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          missions?: string[]
          name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          website?: string | null
        }
        Update: {
          checked_on?: string
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          missions?: string[]
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "disability_partners_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      document_emails: {
        Row: {
          body: string | null
          cc_email: string | null
          click_count: number
          document_id: string
          document_type: string
          error_message: string | null
          first_opened_at: string | null
          id: string
          last_opened_at: string | null
          open_count: number
          organization_id: string
          resend_message_id: string | null
          sent_at: string | null
          sent_by: string | null
          status: string
          subject: string
          template_id: string | null
          to_email: string
          tracking_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          cc_email?: string | null
          click_count?: number
          document_id: string
          document_type: string
          error_message?: string | null
          first_opened_at?: string | null
          id?: string
          last_opened_at?: string | null
          open_count?: number
          organization_id: string
          resend_message_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          subject: string
          template_id?: string | null
          to_email: string
          tracking_id?: string | null
        }
        Update: {
          body?: string | null
          cc_email?: string | null
          click_count?: number
          document_id?: string
          document_type?: string
          error_message?: string | null
          first_opened_at?: string | null
          id?: string
          last_opened_at?: string | null
          open_count?: number
          organization_id?: string
          resend_message_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          subject?: string
          template_id?: string | null
          to_email?: string
          tracking_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_emails_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_emails_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_emails_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      document_seals: {
        Row: {
          document_id: string
          document_type: Database["public"]["Enums"]["document_seal_type"]
          file_hash: string
          file_size: number | null
          id: string
          organization_id: string
          sealed_at: string
          sealed_by: string | null
          ts_authority: string | null
          ts_proof: Json | null
          verification_token: string
        }
        ComputedFields: never
        Insert: {
          document_id: string
          document_type: Database["public"]["Enums"]["document_seal_type"]
          file_hash: string
          file_size?: number | null
          id?: string
          organization_id: string
          sealed_at?: string
          sealed_by?: string | null
          ts_authority?: string | null
          ts_proof?: Json | null
          verification_token?: string
        }
        Update: {
          document_id?: string
          document_type?: Database["public"]["Enums"]["document_seal_type"]
          file_hash?: string
          file_size?: number | null
          id?: string
          organization_id?: string
          sealed_at?: string
          sealed_by?: string | null
          ts_authority?: string | null
          ts_proof?: Json | null
          verification_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_seals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_seals_sealed_by_fkey"
            columns: ["sealed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          beneficiary_id: string | null
          company_id: string | null
          created_at: string | null
          document_type: Database["public"]["Enums"]["document_type"]
          enrollment_id: string | null
          file_size: number | null
          file_url: string
          funding_dossier_id: string | null
          id: string
          invoice_id: string | null
          is_signed: boolean | null
          mime_type: string | null
          notes: string | null
          organization_id: string
          partnership_id: string | null
          session_id: string | null
          signed_at: string | null
          subcontractor_id: string | null
          title: string
          trainer_id: string | null
          uploaded_by: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          beneficiary_id?: string | null
          company_id?: string | null
          created_at?: string | null
          document_type: Database["public"]["Enums"]["document_type"]
          enrollment_id?: string | null
          file_size?: number | null
          file_url: string
          funding_dossier_id?: string | null
          id?: string
          invoice_id?: string | null
          is_signed?: boolean | null
          mime_type?: string | null
          notes?: string | null
          organization_id: string
          partnership_id?: string | null
          session_id?: string | null
          signed_at?: string | null
          subcontractor_id?: string | null
          title: string
          trainer_id?: string | null
          uploaded_by?: string | null
          version?: number | null
        }
        Update: {
          beneficiary_id?: string | null
          company_id?: string | null
          created_at?: string | null
          document_type?: Database["public"]["Enums"]["document_type"]
          enrollment_id?: string | null
          file_size?: number | null
          file_url?: string
          funding_dossier_id?: string | null
          id?: string
          invoice_id?: string | null
          is_signed?: boolean | null
          mime_type?: string | null
          notes?: string | null
          organization_id?: string
          partnership_id?: string | null
          session_id?: string | null
          signed_at?: string | null
          subcontractor_id?: string | null
          title?: string
          trainer_id?: string | null
          uploaded_by?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_funding_dossier_id_fkey"
            columns: ["funding_dossier_id"]
            isOneToOne: false
            referencedRelation: "funding_dossiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_partnership_id_fkey"
            columns: ["partnership_id"]
            isOneToOne: false
            referencedRelation: "partnerships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_events: {
        Row: {
          email_id: string
          event_type: Database["public"]["Enums"]["email_event_type"]
          id: string
          ip: unknown
          occurred_at: string | null
          organization_id: string
          url: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          email_id: string
          event_type: Database["public"]["Enums"]["email_event_type"]
          id?: string
          ip?: unknown
          occurred_at?: string | null
          organization_id: string
          url?: string | null
          user_agent?: string | null
        }
        Update: {
          email_id?: string
          event_type?: Database["public"]["Enums"]["email_event_type"]
          id?: string
          ip?: unknown
          occurred_at?: string | null
          organization_id?: string
          url?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_events_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "document_emails"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body: string
          created_at: string | null
          created_by: string | null
          document_type: string
          id: string
          is_default: boolean
          name: string
          organization_id: string
          subject: string
          updated_at: string | null
          variables_used: string[] | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string | null
          created_by?: string | null
          document_type: string
          id?: string
          is_default?: boolean
          name: string
          organization_id: string
          subject: string
          updated_at?: string | null
          variables_used?: string[] | null
        }
        Update: {
          body?: string
          created_at?: string | null
          created_by?: string | null
          document_type?: string
          id?: string
          is_default?: boolean
          name?: string
          organization_id?: string
          subject?: string
          updated_at?: string | null
          variables_used?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollment_welcomes: {
        Row: {
          enrollment_id: string
          organization_id: string
          rules_accepted_at: string | null
          rules_accepted_name: string | null
          rules_document_id: string | null
          rules_title: string | null
          sent_at: string | null
          token: string
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          enrollment_id: string
          organization_id: string
          rules_accepted_at?: string | null
          rules_accepted_name?: string | null
          rules_document_id?: string | null
          rules_title?: string | null
          sent_at?: string | null
          token?: string
          viewed_at?: string | null
        }
        Update: {
          enrollment_id?: string
          organization_id?: string
          rules_accepted_at?: string | null
          rules_accepted_name?: string | null
          rules_document_id?: string | null
          rules_title?: string | null
          sent_at?: string | null
          token?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_welcomes_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_welcomes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_welcomes_rules_document_id_fkey"
            columns: ["rules_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          apprentice_checklist: Json
          beneficiary_id: string
          company_id: string | null
          completion_date: string | null
          contract_remote: boolean | null
          contract_type: string | null
          convention_date: string | null
          convention_signed: boolean | null
          convocation_date: string | null
          convocation_sent: boolean | null
          created_at: string | null
          dropout_date: string | null
          dropout_reason: string | null
          enrollment_date: string | null
          id: string
          notes: string | null
          organization_id: string
          positioning_date: string | null
          positioning_done: boolean | null
          positioning_notes: string | null
          positioning_result: Json | null
          retraction_deadline: string | null
          rules_acknowledged: boolean | null
          session_id: string
          status: Database["public"]["Enums"]["inscription_status"] | null
          updated_at: string | null
          welcome_booklet_sent: boolean | null
          withdrawn_on: string | null
        }
        ComputedFields: never
        Insert: {
          apprentice_checklist?: Json
          beneficiary_id: string
          company_id?: string | null
          completion_date?: string | null
          contract_remote?: boolean | null
          contract_type?: string | null
          convention_date?: string | null
          convention_signed?: boolean | null
          convocation_date?: string | null
          convocation_sent?: boolean | null
          created_at?: string | null
          dropout_date?: string | null
          dropout_reason?: string | null
          enrollment_date?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          positioning_date?: string | null
          positioning_done?: boolean | null
          positioning_notes?: string | null
          positioning_result?: Json | null
          retraction_deadline?: string | null
          rules_acknowledged?: boolean | null
          session_id: string
          status?: Database["public"]["Enums"]["inscription_status"] | null
          updated_at?: string | null
          welcome_booklet_sent?: boolean | null
          withdrawn_on?: string | null
        }
        Update: {
          apprentice_checklist?: Json
          beneficiary_id?: string
          company_id?: string | null
          completion_date?: string | null
          contract_remote?: boolean | null
          contract_type?: string | null
          convention_date?: string | null
          convention_signed?: boolean | null
          convocation_date?: string | null
          convocation_sent?: boolean | null
          created_at?: string | null
          dropout_date?: string | null
          dropout_reason?: string | null
          enrollment_date?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          positioning_date?: string | null
          positioning_done?: boolean | null
          positioning_notes?: string | null
          positioning_result?: Json | null
          retraction_deadline?: string | null
          rules_acknowledged?: boolean | null
          session_id?: string
          status?: Database["public"]["Enums"]["inscription_status"] | null
          updated_at?: string | null
          welcome_booklet_sent?: boolean | null
          withdrawn_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_analyses: {
        Row: {
          content: string
          evaluation_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          evaluation_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: string
          evaluation_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_analyses_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: true
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_analyses_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_answer_keys: {
        Row: {
          answers: NonNullable<Json>
          evaluation_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          evaluation_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          evaluation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_answer_keys_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: true
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_responses: {
        Row: {
          answers: NonNullable<Json>
          beneficiary_id: string | null
          created_at: string | null
          enrollment_id: string | null
          evaluation_id: string
          id: string
          is_anonymous: boolean | null
          respondent_name: string | null
          respondent_type: string | null
          score: number | null
          submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          beneficiary_id?: string | null
          created_at?: string | null
          enrollment_id?: string | null
          evaluation_id: string
          id?: string
          is_anonymous?: boolean | null
          respondent_name?: string | null
          respondent_type?: string | null
          score?: number | null
          submitted_at?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          beneficiary_id?: string | null
          created_at?: string | null
          enrollment_id?: string | null
          evaluation_id?: string
          id?: string
          is_anonymous?: boolean | null
          respondent_name?: string | null
          respondent_type?: string | null
          score?: number | null
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_responses_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_responses_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_responses_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          created_at: string | null
          created_by: string | null
          deadline_date: string | null
          description: string | null
          eval_type: Database["public"]["Enums"]["eval_type"]
          formation_id: string | null
          id: string
          is_active: boolean | null
          organization_id: string
          public_token: string
          questions: NonNullable<Json>
          scheduled_date: string | null
          session_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deadline_date?: string | null
          description?: string | null
          eval_type: Database["public"]["Enums"]["eval_type"]
          formation_id?: string | null
          id?: string
          is_active?: boolean | null
          organization_id: string
          public_token?: string
          questions?: NonNullable<Json>
          scheduled_date?: string | null
          session_id?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deadline_date?: string | null
          description?: string | null
          eval_type?: Database["public"]["Enums"]["eval_type"]
          formation_id?: string | null
          id?: string
          is_active?: boolean | null
          organization_id?: string
          public_token?: string
          questions?: NonNullable<Json>
          scheduled_date?: string | null
          session_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          created_at: string
          enrollment_id: string
          exam_date: string
          id: string
          instructions: string | null
          organization_id: string
          place: string | null
          registered_on: string | null
          registration_deadline: string | null
          result: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrollment_id: string
          exam_date: string
          id?: string
          instructions?: string | null
          organization_id: string
          place?: string | null
          registered_on?: string | null
          registration_deadline?: string | null
          result?: string | null
          title: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string
          exam_date?: string
          id?: string
          instructions?: string | null
          organization_id?: string
          place?: string | null
          registered_on?: string | null
          registration_deadline?: string | null
          result?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "exams_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      formation_versions: {
        Row: {
          change_reason: string | null
          created_at: string | null
          created_by: string | null
          formation_id: string
          id: string
          objectives: string[] | null
          program_content: NonNullable<Json>
          version_number: number
        }
        ComputedFields: never
        Insert: {
          change_reason?: string | null
          created_at?: string | null
          created_by?: string | null
          formation_id: string
          id?: string
          objectives?: string[] | null
          program_content: NonNullable<Json>
          version_number: number
        }
        Update: {
          change_reason?: string | null
          created_at?: string | null
          created_by?: string | null
          formation_id?: string
          id?: string
          objectives?: string[] | null
          program_content?: NonNullable<Json>
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "formation_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formation_versions_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
        ]
      }
      formations: {
        Row: {
          access_delay: string | null
          accessibility: string | null
          assessment_methods: string | null
          category: Database["public"]["Enums"]["action_category"]
          certification_id: string | null
          certification_mapping: Json | null
          code: string | null
          completion_rate: number | null
          created_at: string | null
          duration_days: number | null
          duration_hours: number | null
          id: string
          insertion_rate: number | null
          is_active: boolean | null
          is_cpf_eligible: boolean | null
          mcf_id: string | null
          modality: string | null
          objectives: string[] | null
          organization_id: string
          pedagogical_scenario: string | null
          prerequisites: string | null
          price_ht: number | null
          price_per_hour: number | null
          price_ttc: number | null
          program_content: Json | null
          published_at: string | null
          results_updated_at: string | null
          satisfaction_rate: number | null
          success_rate: number | null
          target_audience: string | null
          teaching_methods: string | null
          title: string
          updated_at: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          access_delay?: string | null
          accessibility?: string | null
          assessment_methods?: string | null
          category?: Database["public"]["Enums"]["action_category"]
          certification_id?: string | null
          certification_mapping?: Json | null
          code?: string | null
          completion_rate?: number | null
          created_at?: string | null
          duration_days?: number | null
          duration_hours?: number | null
          id?: string
          insertion_rate?: number | null
          is_active?: boolean | null
          is_cpf_eligible?: boolean | null
          mcf_id?: string | null
          modality?: string | null
          objectives?: string[] | null
          organization_id: string
          pedagogical_scenario?: string | null
          prerequisites?: string | null
          price_ht?: number | null
          price_per_hour?: number | null
          price_ttc?: number | null
          program_content?: Json | null
          published_at?: string | null
          results_updated_at?: string | null
          satisfaction_rate?: number | null
          success_rate?: number | null
          target_audience?: string | null
          teaching_methods?: string | null
          title: string
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          access_delay?: string | null
          accessibility?: string | null
          assessment_methods?: string | null
          category?: Database["public"]["Enums"]["action_category"]
          certification_id?: string | null
          certification_mapping?: Json | null
          code?: string | null
          completion_rate?: number | null
          created_at?: string | null
          duration_days?: number | null
          duration_hours?: number | null
          id?: string
          insertion_rate?: number | null
          is_active?: boolean | null
          is_cpf_eligible?: boolean | null
          mcf_id?: string | null
          modality?: string | null
          objectives?: string[] | null
          organization_id?: string
          pedagogical_scenario?: string | null
          prerequisites?: string | null
          price_ht?: number | null
          price_per_hour?: number | null
          price_ttc?: number | null
          program_content?: Json | null
          published_at?: string | null
          results_updated_at?: string | null
          satisfaction_rate?: number | null
          success_rate?: number | null
          target_audience?: string | null
          teaching_methods?: string | null
          title?: string
          updated_at?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "formations_certification_id_fkey"
            columns: ["certification_id"]
            isOneToOne: false
            referencedRelation: "certifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      funding_dossiers: {
        Row: {
          amount_granted: number | null
          amount_paid: number | null
          amount_requested: number | null
          beneficiary_id: string | null
          company_id: string | null
          cpf_dossier_id: string | null
          cpf_reste_charge: number | null
          created_at: string | null
          deadline_date: string | null
          decision_date: string | null
          enrollment_id: string | null
          funder_name: string | null
          funder_reference: string | null
          funding_type: Database["public"]["Enums"]["funding_type"]
          id: string
          is_subrogation: boolean | null
          notes: string | null
          opco_id: string | null
          organization_id: string
          payment_date: string | null
          remainder_beneficiary: number | null
          remainder_company: number | null
          session_id: string | null
          status: Database["public"]["Enums"]["funding_status"] | null
          submitted_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_granted?: number | null
          amount_paid?: number | null
          amount_requested?: number | null
          beneficiary_id?: string | null
          company_id?: string | null
          cpf_dossier_id?: string | null
          cpf_reste_charge?: number | null
          created_at?: string | null
          deadline_date?: string | null
          decision_date?: string | null
          enrollment_id?: string | null
          funder_name?: string | null
          funder_reference?: string | null
          funding_type: Database["public"]["Enums"]["funding_type"]
          id?: string
          is_subrogation?: boolean | null
          notes?: string | null
          opco_id?: string | null
          organization_id: string
          payment_date?: string | null
          remainder_beneficiary?: number | null
          remainder_company?: number | null
          session_id?: string | null
          status?: Database["public"]["Enums"]["funding_status"] | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          amount_granted?: number | null
          amount_paid?: number | null
          amount_requested?: number | null
          beneficiary_id?: string | null
          company_id?: string | null
          cpf_dossier_id?: string | null
          cpf_reste_charge?: number | null
          created_at?: string | null
          deadline_date?: string | null
          decision_date?: string | null
          enrollment_id?: string | null
          funder_name?: string | null
          funder_reference?: string | null
          funding_type?: Database["public"]["Enums"]["funding_type"]
          id?: string
          is_subrogation?: boolean | null
          notes?: string | null
          opco_id?: string | null
          organization_id?: string
          payment_date?: string | null
          remainder_beneficiary?: number | null
          remainder_company?: number | null
          session_id?: string | null
          status?: Database["public"]["Enums"]["funding_status"] | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funding_dossiers_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funding_dossiers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funding_dossiers_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funding_dossiers_opco_id_fkey"
            columns: ["opco_id"]
            isOneToOne: false
            referencedRelation: "opcos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funding_dossiers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funding_dossiers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      improvement_actions: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string | null
          description: string | null
          due_date: string | null
          id: string
          indicator_after: string | null
          indicator_before: string | null
          notes: string | null
          organization_id: string
          priority: string | null
          qualiopi_indicators: number[] | null
          reference: string
          source_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["improvement_status"] | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          indicator_after?: string | null
          indicator_before?: string | null
          notes?: string | null
          organization_id: string
          priority?: string | null
          qualiopi_indicators?: number[] | null
          reference: string
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["improvement_status"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          indicator_after?: string | null
          indicator_before?: string | null
          notes?: string | null
          organization_id?: string
          priority?: string | null
          qualiopi_indicators?: number[] | null
          reference?: string
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["improvement_status"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "improvement_actions_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "improvement_actions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      individual_adaptations: {
        Row: {
          adaptation_type: string
          created_at: string | null
          description: string
          disability_partner_id: string | null
          enrollment_id: string
          id: string
          implemented_at: string | null
          implemented_by: string | null
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          adaptation_type: string
          created_at?: string | null
          description: string
          disability_partner_id?: string | null
          enrollment_id: string
          id?: string
          implemented_at?: string | null
          implemented_by?: string | null
          notes?: string | null
        }
        Update: {
          adaptation_type?: string
          created_at?: string | null
          description?: string
          disability_partner_id?: string | null
          enrollment_id?: string
          id?: string
          implemented_at?: string | null
          implemented_by?: string | null
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "individual_adaptations_disability_partner_id_fkey"
            columns: ["disability_partner_id"]
            isOneToOne: false
            referencedRelation: "disability_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "individual_adaptations_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "individual_adaptations_implemented_by_fkey"
            columns: ["implemented_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      interactions: {
        Row: {
          company_id: string | null
          contact_id: string | null
          content: string | null
          created_at: string | null
          id: string
          interaction_date: string | null
          interaction_type: string
          opportunity_id: string | null
          organization_id: string
          performed_by: string | null
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          contact_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          interaction_date?: string | null
          interaction_type: string
          opportunity_id?: string | null
          organization_id: string
          performed_by?: string | null
          subject?: string | null
        }
        Update: {
          company_id?: string | null
          contact_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          interaction_date?: string | null
          interaction_type?: string
          opportunity_id?: string | null
          organization_id?: string
          performed_by?: string | null
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interactions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interactions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interactions_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_lines: {
        Row: {
          created_at: string | null
          description: string
          formation_id: string | null
          id: string
          invoice_id: string
          line_order: number | null
          quantity: number
          total_ht: number
          unit_price_ht: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description: string
          formation_id?: string | null
          id?: string
          invoice_id: string
          line_order?: number | null
          quantity?: number
          total_ht: number
          unit_price_ht: number
        }
        Update: {
          created_at?: string | null
          description?: string
          formation_id?: string | null
          id?: string
          invoice_id?: string
          line_order?: number | null
          quantity?: number
          total_ht?: number
          unit_price_ht?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_lines_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number | null
          beneficiary_id: string | null
          company_id: string | null
          contract_installment: number | null
          created_at: string | null
          due_date: string
          funding_dossier_id: string | null
          id: string
          invoice_number: string
          invoice_type: string | null
          issue_date: string
          nda_mention: string | null
          notes: string | null
          organization_id: string
          payment_date: string | null
          payment_schedule: Json | null
          pdf_url: string | null
          recipient_address: Json | null
          recipient_name: string
          session_id: string | null
          status: Database["public"]["Enums"]["invoice_status"] | null
          total_ht: number
          total_ttc: number
          training_contract_id: string | null
          tva_amount: number | null
          tva_mention: string | null
          tva_rate: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          beneficiary_id?: string | null
          company_id?: string | null
          contract_installment?: number | null
          created_at?: string | null
          due_date: string
          funding_dossier_id?: string | null
          id?: string
          invoice_number: string
          invoice_type?: string | null
          issue_date: string
          nda_mention?: string | null
          notes?: string | null
          organization_id: string
          payment_date?: string | null
          payment_schedule?: Json | null
          pdf_url?: string | null
          recipient_address?: Json | null
          recipient_name: string
          session_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"] | null
          total_ht: number
          total_ttc: number
          training_contract_id?: string | null
          tva_amount?: number | null
          tva_mention?: string | null
          tva_rate?: number | null
          updated_at?: string | null
        }
        Update: {
          amount_paid?: number | null
          beneficiary_id?: string | null
          company_id?: string | null
          contract_installment?: number | null
          created_at?: string | null
          due_date?: string
          funding_dossier_id?: string | null
          id?: string
          invoice_number?: string
          invoice_type?: string | null
          issue_date?: string
          nda_mention?: string | null
          notes?: string | null
          organization_id?: string
          payment_date?: string | null
          payment_schedule?: Json | null
          pdf_url?: string | null
          recipient_address?: Json | null
          recipient_name?: string
          session_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"] | null
          total_ht?: number
          total_ttc?: number
          training_contract_id?: string | null
          tva_amount?: number | null
          tva_mention?: string | null
          tva_rate?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_training_contract_id_fkey"
            columns: ["training_contract_id"]
            isOneToOne: false
            referencedRelation: "training_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_funding_dossier_id_fkey"
            columns: ["funding_dossier_id"]
            isOneToOne: false
            referencedRelation: "funding_dossiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          accessibility_checked_on: string | null
          accessibility_checks: Json
          accessibility_plan: string | null
          address: Json | null
          capacity: number | null
          created_at: string | null
          equipment: string[] | null
          id: string
          is_accessible: boolean | null
          is_active: boolean | null
          is_erp: boolean | null
          name: string
          notes: string | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          accessibility_checked_on?: string | null
          accessibility_checks?: Json
          accessibility_plan?: string | null
          address?: Json | null
          capacity?: number | null
          created_at?: string | null
          equipment?: string[] | null
          id?: string
          is_accessible?: boolean | null
          is_active?: boolean | null
          is_erp?: boolean | null
          name: string
          notes?: string | null
          organization_id: string
        }
        Update: {
          accessibility_checked_on?: string | null
          accessibility_checks?: Json
          accessibility_plan?: string | null
          address?: Json | null
          capacity?: number | null
          created_at?: string | null
          equipment?: string[] | null
          id?: string
          is_accessible?: boolean | null
          is_active?: boolean | null
          is_erp?: boolean | null
          name?: string
          notes?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      needs_analyses: {
        Row: {
          adaptations: string | null
          analysis_date: string
          conclusion: string | null
          constraints: string | null
          context: string | null
          created_at: string
          created_by: string | null
          current_level: string | null
          enrollment_id: string
          expectations: string
          id: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adaptations?: string | null
          analysis_date?: string
          conclusion?: string | null
          constraints?: string | null
          context?: string | null
          created_at?: string
          created_by?: string | null
          current_level?: string | null
          enrollment_id: string
          expectations: string
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          adaptations?: string | null
          analysis_date?: string
          conclusion?: string | null
          constraints?: string | null
          context?: string | null
          created_at?: string
          created_by?: string | null
          current_level?: string | null
          enrollment_id?: string
          expectations?: string
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "needs_analyses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "needs_analyses_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "needs_analyses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_settings: {
        Row: {
          auto_send: boolean
          booklet_document_id: string | null
          days_before: number
          organization_id: string
          rules_document_id: string | null
          survey_auto_companies: boolean
          survey_auto_trainees: boolean
          survey_reminder: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_send?: boolean
          booklet_document_id?: string | null
          days_before?: number
          organization_id: string
          rules_document_id?: string | null
          survey_auto_companies?: boolean
          survey_auto_trainees?: boolean
          survey_reminder?: boolean
          updated_at?: string
        }
        Update: {
          auto_send?: boolean
          booklet_document_id?: string | null
          days_before?: number
          organization_id?: string
          rules_document_id?: string | null
          survey_auto_companies?: boolean
          survey_auto_trainees?: boolean
          survey_reminder?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_settings_booklet_document_id_fkey"
            columns: ["booklet_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_settings_rules_document_id_fkey"
            columns: ["rules_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      opcos: {
        Row: {
          code: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          id: string
          name: string
          notes: string | null
          portal_url: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          name: string
          notes?: string | null
          portal_url?: string | null
          website?: string | null
        }
        Update: {
          code?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          portal_url?: string | null
          website?: string | null
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          amount: number | null
          assigned_to: string | null
          company_id: string | null
          contact_id: string | null
          created_at: string | null
          description: string | null
          expected_close: string | null
          id: string
          lost_reason: string | null
          organization_id: string
          probability: number | null
          source: string | null
          stage: Database["public"]["Enums"]["pipeline_stage"] | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          assigned_to?: string | null
          company_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          description?: string | null
          expected_close?: string | null
          id?: string
          lost_reason?: string | null
          organization_id: string
          probability?: number | null
          source?: string | null
          stage?: Database["public"]["Enums"]["pipeline_stage"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          assigned_to?: string | null
          company_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          description?: string | null
          expected_close?: string | null
          id?: string
          lost_reason?: string | null
          organization_id?: string
          probability?: number | null
          source?: string | null
          stage?: Database["public"]["Enums"]["pipeline_stage"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: Json | null
          created_at: string | null
          email: string | null
          id: string
          legal_form: string | null
          logo_url: string | null
          name: string
          nda: string | null
          nda_valid_until: string | null
          phone: string | null
          qualiopi: boolean | null
          qualiopi_categories:
            | Database["public"]["Enums"]["action_category"][]
            | null
          qualiopi_valid_until: string | null
          settings: Json | null
          siret: string
          tva_exempt: boolean | null
          tva_number: string | null
          updated_at: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: Json | null
          created_at?: string | null
          email?: string | null
          id?: string
          legal_form?: string | null
          logo_url?: string | null
          name: string
          nda?: string | null
          nda_valid_until?: string | null
          phone?: string | null
          qualiopi?: boolean | null
          qualiopi_categories?:
            | Database["public"]["Enums"]["action_category"][]
            | null
          qualiopi_valid_until?: string | null
          settings?: Json | null
          siret: string
          tva_exempt?: boolean | null
          tva_number?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          address?: Json | null
          created_at?: string | null
          email?: string | null
          id?: string
          legal_form?: string | null
          logo_url?: string | null
          name?: string
          nda?: string | null
          nda_valid_until?: string | null
          phone?: string | null
          qualiopi?: boolean | null
          qualiopi_categories?:
            | Database["public"]["Enums"]["action_category"][]
            | null
          qualiopi_valid_until?: string | null
          settings?: Json | null
          siret?: string
          tva_exempt?: boolean | null
          tva_number?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      outcome_followups: {
        Row: {
          answered_on: string
          comment: string | null
          created_at: string
          enrollment_id: string
          id: string
          months: number
          organization_id: string
          related: boolean | null
          situation: string
        }
        ComputedFields: never
        Insert: {
          answered_on: string
          comment?: string | null
          created_at?: string
          enrollment_id: string
          id?: string
          months: number
          organization_id: string
          related?: boolean | null
          situation: string
        }
        Update: {
          answered_on?: string
          comment?: string | null
          created_at?: string
          enrollment_id?: string
          id?: string
          months?: number
          organization_id?: string
          related?: boolean | null
          situation?: string
        }
        Relationships: [
          {
            foreignKeyName: "outcome_followups_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outcome_followups_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_exchanges: {
        Row: {
          created_at: string
          held_on: string
          id: string
          kind: string
          organization_id: string
          outcome: string | null
          partnership_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          held_on: string
          id?: string
          kind: string
          organization_id: string
          outcome?: string | null
          partnership_id: string
          summary: string
        }
        Update: {
          created_at?: string
          held_on?: string
          id?: string
          kind?: string
          organization_id?: string
          outcome?: string | null
          partnership_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_exchanges_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_exchanges_partnership_id_fkey"
            columns: ["partnership_id"]
            isOneToOne: false
            referencedRelation: "partnerships"
            referencedColumns: ["id"]
          },
        ]
      }
      partnerships: {
        Row: {
          company_id: string | null
          contributions: string[]
          created_at: string
          id: string
          is_active: boolean
          kind: string
          name: string
          notes: string | null
          organization_id: string
          signed_on: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          contributions?: string[]
          created_at?: string
          id?: string
          is_active?: boolean
          kind: string
          name: string
          notes?: string | null
          organization_id: string
          signed_on?: string | null
        }
        Update: {
          company_id?: string | null
          contributions?: string[]
          created_at?: string
          id?: string
          is_active?: boolean
          kind?: string
          name?: string
          notes?: string | null
          organization_id?: string
          signed_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partnerships_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partnerships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_reminders: {
        Row: {
          channel: string | null
          created_at: string | null
          id: string
          invoice_id: string
          notes: string | null
          reminder_level: number
          sent_at: string
          sent_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string | null
          id?: string
          invoice_id: string
          notes?: string | null
          reminder_level: number
          sent_at: string
          sent_by?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string | null
          id?: string
          invoice_id?: string
          notes?: string | null
          reminder_level?: number
          sent_at?: string
          sent_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_reminders_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_reminders_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          invoice_id: string
          notes: string | null
          organization_id: string
          payer_name: string | null
          payment_date: string
          payment_method: string | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          invoice_id: string
          notes?: string | null
          organization_id: string
          payer_name?: string | null
          payment_date: string
          payment_method?: string | null
          reference?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          invoice_id?: string
          notes?: string | null
          organization_id?: string
          payer_name?: string | null
          payment_date?: string
          payment_method?: string | null
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pedagogical_resources: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          file_url: string | null
          formation_id: string | null
          id: string
          is_public: boolean | null
          link_url: string | null
          organization_id: string
          resource_type: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          file_url?: string | null
          formation_id?: string | null
          id?: string
          is_public?: boolean | null
          link_url?: string | null
          organization_id: string
          resource_type?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          file_url?: string | null
          formation_id?: string | null
          id?: string
          is_public?: boolean | null
          link_url?: string | null
          organization_id?: string
          resource_type?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedagogical_resources_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedagogical_resources_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedagogical_resources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_interviews: {
        Row: {
          created_at: string | null
          document_url: string | null
          id: string
          interview_date: string
          interviewer_id: string | null
          next_interview: string | null
          objectives: string[] | null
          organization_id: string
          profile_id: string
          summary: string | null
          training_needs: string[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          document_url?: string | null
          id?: string
          interview_date: string
          interviewer_id?: string | null
          next_interview?: string | null
          objectives?: string[] | null
          organization_id: string
          profile_id: string
          summary?: string | null
          training_needs?: string[] | null
        }
        Update: {
          created_at?: string | null
          document_url?: string | null
          id?: string
          interview_date?: string
          interviewer_id?: string | null
          next_interview?: string | null
          objectives?: string[] | null
          organization_id?: string
          profile_id?: string
          summary?: string | null
          training_needs?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "professional_interviews_interviewer_id_fkey"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_interviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_interviews_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          beneficiary_id: string | null
          contact_id: string | null
          created_at: string | null
          email: string
          first_name: string
          id: string
          invited_at: string | null
          invited_by: string | null
          is_active: boolean | null
          is_referent_handicap: boolean | null
          is_referent_mobilite: boolean | null
          job_title: string | null
          last_login_at: string | null
          last_name: string
          organization_id: string | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          beneficiary_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          email: string
          first_name: string
          id: string
          invited_at?: string | null
          invited_by?: string | null
          is_active?: boolean | null
          is_referent_handicap?: boolean | null
          is_referent_mobilite?: boolean | null
          job_title?: string | null
          last_login_at?: string | null
          last_name: string
          organization_id?: string | null
          phone?: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          beneficiary_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          email?: string
          first_name?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          is_active?: boolean | null
          is_referent_handicap?: boolean | null
          is_referent_mobilite?: boolean | null
          job_title?: string | null
          last_login_at?: string | null
          last_name?: string
          organization_id?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      qualiopi_assessments: {
        Row: {
          assessed_at: string
          assessed_by: string | null
          created_at: string
          evidence: string | null
          id: string
          indicator_number: number
          organization_id: string
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessed_at?: string
          assessed_by?: string | null
          created_at?: string
          evidence?: string | null
          id?: string
          indicator_number: number
          organization_id: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          assessed_at?: string
          assessed_by?: string | null
          created_at?: string
          evidence?: string | null
          id?: string
          indicator_number?: number
          organization_id?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qualiopi_assessments_assessed_by_fkey"
            columns: ["assessed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualiopi_assessments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      qualiopi_evidence: {
        Row: {
          audit_type: string | null
          created_at: string | null
          description: string | null
          document_id: string | null
          evidence_url: string | null
          id: string
          indicator_number: number
          notes: string | null
          organization_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          audit_type?: string | null
          created_at?: string | null
          description?: string | null
          document_id?: string | null
          evidence_url?: string | null
          id?: string
          indicator_number: number
          notes?: string | null
          organization_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          audit_type?: string | null
          created_at?: string | null
          description?: string | null
          document_id?: string | null
          evidence_url?: string | null
          id?: string
          indicator_number?: number
          notes?: string | null
          organization_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qualiopi_evidence_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualiopi_evidence_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualiopi_evidence_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_reviews: {
        Row: {
          created_at: string | null
          created_by: string | null
          decisions: Json | null
          external_participants: string[]
          findings: Json | null
          id: string
          kind: string
          minutes_url: string | null
          organization_id: string
          participants: string[] | null
          represented: string[]
          review_date: string
          summary: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          decisions?: Json | null
          external_participants?: string[]
          findings?: Json | null
          id?: string
          kind?: string
          minutes_url?: string | null
          organization_id: string
          participants?: string[] | null
          represented?: string[]
          review_date: string
          summary?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          decisions?: Json | null
          external_participants?: string[]
          findings?: Json | null
          id?: string
          kind?: string
          minutes_url?: string | null
          organization_id?: string
          participants?: string[] | null
          represented?: string[]
          review_date?: string
          summary?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_reviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_lines: {
        Row: {
          created_at: string
          description: string
          formation_id: string | null
          id: string
          line_order: number
          quantity: number
          quote_id: string
          total_ht: number | null
          unit_price_ht: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          formation_id?: string | null
          id?: string
          line_order?: number
          quantity?: number
          quote_id: string
          total_ht?: never
          unit_price_ht?: number
        }
        Update: {
          created_at?: string
          description?: string
          formation_id?: string | null
          id?: string
          line_order?: number
          quantity?: number
          quote_id?: string
          total_ht?: never
          unit_price_ht?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_lines_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_lines_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          accepted_at: string | null
          company_id: string
          contact_id: string | null
          converted_convention_id: string | null
          converted_invoice_id: string | null
          created_at: string
          id: string
          notes: string | null
          opportunity_id: string | null
          organization_id: string
          quote_number: string
          rejected_at: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["quote_status"]
          subtotal_ht: number
          tax_amount: number
          tax_rate: number
          terms: string | null
          total_ttc: number
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          company_id: string
          contact_id?: string | null
          converted_convention_id?: string | null
          converted_invoice_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          opportunity_id?: string | null
          organization_id: string
          quote_number: string
          rejected_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_ht?: number
          tax_amount?: number
          tax_rate?: number
          terms?: string | null
          total_ttc?: number
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          accepted_at?: string | null
          company_id?: string
          contact_id?: string | null
          converted_convention_id?: string | null
          converted_invoice_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          opportunity_id?: string | null
          organization_id?: string
          quote_number?: string
          rejected_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_ht?: number
          tax_amount?: number
          tax_rate?: number
          terms?: string | null
          total_ttc?: number
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_converted_convention_id_fkey"
            columns: ["converted_convention_id"]
            isOneToOne: false
            referencedRelation: "conventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_converted_invoice_id_fkey"
            columns: ["converted_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      session_slots: {
        Row: {
          created_at: string | null
          end_time: string
          id: string
          location_id: string | null
          period: string | null
          session_id: string
          signature_token: string | null
          slot_date: string
          start_time: string
          topic: string | null
          trainer_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          end_time: string
          id?: string
          location_id?: string | null
          period?: string | null
          session_id: string
          signature_token?: string | null
          slot_date: string
          start_time: string
          topic?: string | null
          trainer_id?: string | null
        }
        Update: {
          created_at?: string | null
          end_time?: string
          id?: string
          location_id?: string | null
          period?: string | null
          session_id?: string
          signature_token?: string | null
          slot_date?: string
          start_time?: string
          topic?: string | null
          trainer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_slots_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_slots_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_slots_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
        ]
      }
      session_waitlist: {
        Row: {
          beneficiary_id: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          session_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          beneficiary_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          session_id: string
          status?: string
        }
        Update: {
          beneficiary_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_waitlist_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_waitlist_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_waitlist_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_waitlist_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          alternance_calendar: Json | null
          code: string | null
          coordinator_id: string | null
          created_at: string | null
          end_date: string
          formation_id: string
          id: string
          is_remote: boolean | null
          location_id: string | null
          max_participants: number | null
          min_participants: number | null
          notes: string | null
          organization_id: string
          remote_url: string | null
          start_date: string
          status: Database["public"]["Enums"]["session_status"] | null
          trainer_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alternance_calendar?: Json | null
          code?: string | null
          coordinator_id?: string | null
          created_at?: string | null
          end_date: string
          formation_id: string
          id?: string
          is_remote?: boolean | null
          location_id?: string | null
          max_participants?: number | null
          min_participants?: number | null
          notes?: string | null
          organization_id: string
          remote_url?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["session_status"] | null
          trainer_id?: string | null
          updated_at?: string | null
        }
        Update: {
          alternance_calendar?: Json | null
          code?: string | null
          coordinator_id?: string | null
          created_at?: string | null
          end_date?: string
          formation_id?: string
          id?: string
          is_remote?: boolean | null
          location_id?: string | null
          max_participants?: number | null
          min_participants?: number | null
          notes?: string | null
          organization_id?: string
          remote_url?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["session_status"] | null
          trainer_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_coordinator_id_fkey"
            columns: ["coordinator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_requests: {
        Row: {
          created_at: string | null
          created_by: string | null
          decline_reason: string | null
          document_hash: string | null
          document_id: string | null
          document_name: string
          document_type: string
          id: string
          last_event_at: string | null
          organization_id: string
          provider: Database["public"]["Enums"]["signature_provider"]
          provider_request_id: string | null
          signatories: NonNullable<Json>
          signed_pdf_url: string | null
          status: Database["public"]["Enums"]["signature_status"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          decline_reason?: string | null
          document_hash?: string | null
          document_id?: string | null
          document_name: string
          document_type: string
          id?: string
          last_event_at?: string | null
          organization_id: string
          provider?: Database["public"]["Enums"]["signature_provider"]
          provider_request_id?: string | null
          signatories?: NonNullable<Json>
          signed_pdf_url?: string | null
          status?: Database["public"]["Enums"]["signature_status"]
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          decline_reason?: string | null
          document_hash?: string | null
          document_id?: string | null
          document_name?: string
          document_type?: string
          id?: string
          last_event_at?: string | null
          organization_id?: string
          provider?: Database["public"]["Enums"]["signature_provider"]
          provider_request_id?: string | null
          signatories?: NonNullable<Json>
          signed_pdf_url?: string | null
          status?: Database["public"]["Enums"]["signature_status"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signature_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_training: {
        Row: {
          certificate_url: string | null
          cost: number | null
          created_at: string | null
          description: string | null
          duration_hours: number | null
          end_date: string | null
          id: string
          notes: string | null
          organization_id: string
          profile_id: string
          provider: string | null
          start_date: string | null
          title: string
          training_type: string | null
        }
        ComputedFields: never
        Insert: {
          certificate_url?: string | null
          cost?: number | null
          created_at?: string | null
          description?: string | null
          duration_hours?: number | null
          end_date?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          profile_id: string
          provider?: string | null
          start_date?: string | null
          title: string
          training_type?: string | null
        }
        Update: {
          certificate_url?: string | null
          cost?: number | null
          created_at?: string | null
          description?: string | null
          duration_hours?: number | null
          end_date?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          profile_id?: string
          provider?: string | null
          start_date?: string | null
          title?: string
          training_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_training_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_training_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subcontractor_evaluations: {
        Row: {
          comment: string | null
          created_at: string | null
          evaluated_at: string
          evaluated_by: string | null
          id: string
          score: number
          session_id: string | null
          subcontractor_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string | null
          evaluated_at?: string
          evaluated_by?: string | null
          id?: string
          score: number
          session_id?: string | null
          subcontractor_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          evaluated_at?: string
          evaluated_by?: string | null
          id?: string
          score?: number
          session_id?: string | null
          subcontractor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcontractor_evaluations_evaluated_by_fkey"
            columns: ["evaluated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcontractor_evaluations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcontractor_evaluations_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
        ]
      }
      subcontractors: {
        Row: {
          company_id: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contract_end: string | null
          contract_start: string | null
          contract_url: string | null
          created_at: string | null
          has_quality_charter: boolean | null
          id: string
          is_active: boolean | null
          last_evaluation_date: string | null
          last_evaluation_score: number | null
          name: string
          notes: string | null
          organization_id: string
          quality_charter_url: string | null
          siret: string | null
          specialties: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_url?: string | null
          created_at?: string | null
          has_quality_charter?: boolean | null
          id?: string
          is_active?: boolean | null
          last_evaluation_date?: string | null
          last_evaluation_score?: number | null
          name: string
          notes?: string | null
          organization_id: string
          quality_charter_url?: string | null
          siret?: string | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_url?: string | null
          created_at?: string | null
          has_quality_charter?: boolean | null
          id?: string
          is_active?: boolean | null
          last_evaluation_date?: string | null
          last_evaluation_score?: number | null
          name?: string
          notes?: string | null
          organization_id?: string
          quality_charter_url?: string | null
          siret?: string | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subcontractors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcontractors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_interval: string | null
          cancel_at: string | null
          complimentary: boolean
          created_at: string
          current_period_end: string | null
          organization_id: string
          plan: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          terms_accepted_at: string | null
          terms_accepted_by: string | null
          terms_version: string | null
          trial_ends_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string | null
          cancel_at?: string | null
          complimentary?: boolean
          created_at?: string
          current_period_end?: string | null
          organization_id: string
          plan?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          terms_accepted_at?: string | null
          terms_accepted_by?: string | null
          terms_version?: string | null
          trial_ends_at?: string
          updated_at?: string
        }
        Update: {
          billing_interval?: string | null
          cancel_at?: string | null
          complimentary?: boolean
          created_at?: string
          current_period_end?: string | null
          organization_id?: string
          plan?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          terms_accepted_at?: string | null
          terms_accepted_by?: string | null
          terms_version?: string | null
          trial_ends_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_terms_accepted_by_fkey"
            columns: ["terms_accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_actions: {
        Row: {
          action_date: string
          created_at: string
          description: string | null
          id: string
          kind: string
          organization_id: string
          partners: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action_date: string
          created_at?: string
          description?: string | null
          id?: string
          kind: string
          organization_id: string
          partners?: string | null
          title: string
        }
        Update: {
          action_date?: string
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          organization_id?: string
          partners?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_actions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      support_cases: {
        Row: {
          closed_on: string | null
          created_at: string
          description: string
          enrollment_id: string
          handled_on: string | null
          handling: string | null
          id: string
          organization_id: string
          outcome: string | null
          reason: string
          reported_on: string
        }
        ComputedFields: never
        Insert: {
          closed_on?: string | null
          created_at?: string
          description: string
          enrollment_id: string
          handled_on?: string | null
          handling?: string | null
          id?: string
          organization_id: string
          outcome?: string | null
          reason: string
          reported_on: string
        }
        Update: {
          closed_on?: string | null
          created_at?: string
          description?: string
          enrollment_id?: string
          handled_on?: string | null
          handling?: string | null
          id?: string
          organization_id?: string
          outcome?: string | null
          reason?: string
          reported_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_cases_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_cases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_invitations: {
        Row: {
          beneficiary_id: string | null
          company_id: string | null
          evaluation_id: string
          failures: number
          id: string
          last_error: string | null
          organization_id: string
          reminded_at: string | null
          sent_at: string | null
          to_email: string
        }
        ComputedFields: never
        Insert: {
          beneficiary_id?: string | null
          company_id?: string | null
          evaluation_id: string
          failures?: number
          id?: string
          last_error?: string | null
          organization_id: string
          reminded_at?: string | null
          sent_at?: string | null
          to_email: string
        }
        Update: {
          beneficiary_id?: string | null
          company_id?: string | null
          evaluation_id?: string
          failures?: number
          id?: string
          last_error?: string | null
          organization_id?: string
          reminded_at?: string | null
          sent_at?: string | null
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_invitations_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_invitations_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_reviews: {
        Row: {
          created_at: string
          evaluation_id: string
          id: string
          organization_id: string
          participants: string
          session_id: string
          shared_on: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evaluation_id: string
          id?: string
          organization_id: string
          participants: string
          session_id: string
          shared_on: string
          summary: string
        }
        Update: {
          created_at?: string
          evaluation_id?: string
          id?: string
          organization_id?: string
          participants?: string
          session_id?: string
          shared_on?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_reviews_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: true
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_reviews_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_competencies: {
        Row: {
          formation_id: string
          id: string
          notes: string | null
          trainer_id: string
          validated: boolean | null
          validated_at: string | null
          validated_by: string | null
        }
        ComputedFields: never
        Insert: {
          formation_id: string
          id?: string
          notes?: string | null
          trainer_id: string
          validated?: boolean | null
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          formation_id?: string
          id?: string
          notes?: string | null
          trainer_id?: string
          validated?: boolean | null
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_competencies_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainer_competencies_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainer_competencies_validated_by_fkey"
            columns: ["validated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_unavailabilities: {
        Row: {
          created_at: string
          end_date: string
          id: string
          organization_id: string
          reason: string | null
          start_date: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          organization_id: string
          reason?: string | null
          start_date: string
          trainer_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          organization_id?: string
          reason?: string | null
          start_date?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainer_unavailabilities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainer_unavailabilities_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
        ]
      }
      training_contracts: {
        Row: {
          created_at: string
          dropout_terms: string
          enrollment_id: string
          id: string
          installments: Json
          mediator: string | null
          organization_id: string
          price_ttc: number
          reference: string
          signed_remotely: boolean
          trainer_credentials: string
          tva_rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dropout_terms: string
          enrollment_id: string
          id?: string
          installments: Json
          mediator?: string | null
          organization_id: string
          price_ttc: number
          reference: string
          signed_remotely?: boolean
          trainer_credentials: string
          tva_rate?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          dropout_terms?: string
          enrollment_id?: string
          id?: string
          installments?: Json
          mediator?: string | null
          organization_id?: string
          price_ttc?: number
          reference?: string
          signed_remotely?: boolean
          trainer_credentials?: string
          tva_rate?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_contracts_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      trainers: {
        Row: {
          bio: string | null
          certifications: Json | null
          company_id: string | null
          created_at: string | null
          cv_updated_at: string | null
          cv_url: string | null
          daily_rate: number | null
          email: string | null
          first_name: string
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          is_internal: boolean | null
          last_name: string
          organization_id: string
          phone: string | null
          profile_id: string | null
          qualifications: Json | null
          siret: string | null
          specialties: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          certifications?: Json | null
          company_id?: string | null
          created_at?: string | null
          cv_updated_at?: string | null
          cv_url?: string | null
          daily_rate?: number | null
          email?: string | null
          first_name: string
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          is_internal?: boolean | null
          last_name: string
          organization_id: string
          phone?: string | null
          profile_id?: string | null
          qualifications?: Json | null
          siret?: string | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Update: {
          bio?: string | null
          certifications?: Json | null
          company_id?: string | null
          created_at?: string | null
          cv_updated_at?: string | null
          cv_url?: string | null
          daily_rate?: number | null
          email?: string | null
          first_name?: string
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          is_internal?: boolean | null
          last_name?: string
          organization_id?: string
          phone?: string | null
          profile_id?: string | null
          qualifications?: Json | null
          siret?: string | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trainers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_entries: {
        Row: {
          action_taken: string | null
          category: Database["public"]["Enums"]["watch_category"]
          content: string | null
          created_at: string | null
          id: string
          impact: string | null
          organization_id: string
          qualiopi_indicators: number[] | null
          recorded_at: string | null
          recorded_by: string | null
          source: string | null
          source_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          category: Database["public"]["Enums"]["watch_category"]
          content?: string | null
          created_at?: string | null
          id?: string
          impact?: string | null
          organization_id: string
          qualiopi_indicators?: number[] | null
          recorded_at?: string | null
          recorded_by?: string | null
          source?: string | null
          source_url?: string | null
          title: string
        }
        Update: {
          action_taken?: string | null
          category?: Database["public"]["Enums"]["watch_category"]
          content?: string | null
          created_at?: string | null
          id?: string
          impact?: string | null
          organization_id?: string
          qualiopi_indicators?: number[] | null
          recorded_at?: string | null
          recorded_by?: string | null
          source?: string | null
          source_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "watch_entries_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_suggestions: {
        Row: {
          advice: string | null
          category: Database["public"]["Enums"]["watch_category"]
          created_at: string
          id: string
          published_on: string | null
          source: string
          source_url: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          advice?: string | null
          category: Database["public"]["Enums"]["watch_category"]
          created_at?: string
          id?: string
          published_on?: string | null
          source: string
          source_url: string
          summary: string
          title: string
        }
        Update: {
          advice?: string | null
          category?: Database["public"]["Enums"]["watch_category"]
          created_at?: string
          id?: string
          published_on?: string | null
          source?: string
          source_url?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      founder_places_left: { Args: never; Returns: number }
      my_plan_limits: { Args: never; Returns: Json }
      invoice_contract_installment: {
        Args: { p_contract_id: string; p_number: number }
        Returns: string
      }
      save_training_contract: {
        Args: { p_contract: Json; p_enrollment_id: string }
        Returns: string
      }
      accept_internal_rules: {
        Args: { p_name: string; p_token: string }
        Returns: undefined
      }
      apprenant_beneficiary_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      apprenant_enrollment_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      apprenant_session_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_alerts: {
        Args: never
        Returns: {
          count: number
          days: number | null
          kind: string
          target: string | null
        }[]
      }
      bootstrap_organization: {
        Args: {
          org_address?: Json
          org_name: string
          org_nda?: string
          org_siret: string
        }
        Returns: {
          address: Json | null
          created_at: string | null
          email: string | null
          id: string
          legal_form: string | null
          logo_url: string | null
          name: string
          nda: string | null
          nda_valid_until: string | null
          phone: string | null
          qualiopi: boolean | null
          qualiopi_categories:
            | Database["public"]["Enums"]["action_category"][]
            | null
          qualiopi_valid_until: string | null
          settings: Json | null
          siret: string
          tva_exempt: boolean | null
          tva_number: string | null
          updated_at: string | null
          website: string | null
        }
        SetofOptions: {
          from: "*"
          to: "organizations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_ai_cron_secret: { Args: { p_secret: string }; Returns: boolean }
      claim_slot_signature: {
        Args: { enrollment: string; sig_data: string; token: string }
        Returns: string
      }
      comment_apprenticeship_period: {
        Args: { p_comment: string; p_period: string }
        Returns: undefined
      }
      compute_bpf_aggregates: {
        Args: { bpf_year: number; org: string }
        Returns: Json
      }
      create_invoice_with_lines: {
        Args: { p_invoice: Json; p_lines: Json }
        Returns: {
          amount_paid: number | null
          beneficiary_id: string | null
          company_id: string | null
          created_at: string | null
          due_date: string
          funding_dossier_id: string | null
          id: string
          invoice_number: string
          invoice_type: string | null
          issue_date: string
          nda_mention: string | null
          notes: string | null
          organization_id: string
          payment_date: string | null
          payment_schedule: Json | null
          pdf_url: string | null
          recipient_address: Json | null
          recipient_name: string
          session_id: string | null
          status: Database["public"]["Enums"]["invoice_status"] | null
          total_ht: number
          total_ttc: number
          tva_amount: number | null
          tva_mention: string | null
          tva_rate: number | null
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "invoices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      enroll_from_waitlist: { Args: { p_entry: string }; Returns: string }
      entreprise_company_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      entreprise_enrollment_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      entreprise_invoice_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      formateur_session_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      formateur_trainer_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_public_survey: { Args: { token: string }; Returns: Json }
      get_slot_signing_info: { Args: { token: string }; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      get_enrollment_welcome: {
        Args: { p_token: string }
        Returns: Json
      }
      my_contact_company_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      organization_id: { Args: Record<PropertyKey, never>; Returns: string }
      save_quiz: {
        Args: { p_answers: Json; p_evaluation: string; p_questions: Json }
        Returns: undefined
      }
      session_stakeholders: {
        Args: {
          p_session: string
          p_type: Database["public"]["Enums"]["eval_type"]
        }
        Returns: number
      }
      start_ai_run: {
        Args: {
          p_kind: string
          p_monthly_budget: number
          p_monthly_calls: number
          p_organization: string
          p_user: string
        }
        Returns: Json
      }
      submit_public_survey: {
        Args: { answers: Json; token: string }
        Returns: undefined
      }
      survey_recipients: {
        Args: { p_evaluation: string }
        Returns: {
          beneficiary_id: string
          company_id: string
          email: string
          failures: number
          first_name: string
          last_error: string
          name: string
          reminded_at: string
          sent_at: string
        }[]
      }
      track_email_click: {
        Args: {
          clicked_url: string
          client_ip?: unknown
          tracking: string
          ua?: string
        }
        Returns: undefined
      }
      track_email_open: {
        Args: { client_ip?: unknown; tracking: string; ua?: string }
        Returns: undefined
      }
      user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      verify_audit_chain: {
        Args: { org: string }
        Returns: {
          broken_at: string
          broken_id: string
          expected: string
          found: string
        }[]
      }
      verify_document_seal: {
        Args: { submitted_hash: string; token: string }
        Returns: Json
      }
    }
    Enums: {
      action_category: "af" | "bc" | "vae" | "cfa"
      bpf_status: "pending" | "draft" | "submitted" | "archived"
      complaint_severity: "faible" | "moyenne" | "haute" | "critique"
      complaint_status: "ouvert" | "en_cours" | "resolu" | "clos"
      convention_status: "draft" | "sent" | "signed" | "cancelled"
      convention_type: "intra" | "inter"
      document_seal_type:
        | "quote"
        | "invoice"
        | "convention"
        | "certificate"
        | "attendance_sheet"
        | "convocation"
        | "bpf"
      document_type:
        | "convention"
        | "contrat_formation"
        | "devis"
        | "programme"
        | "cgv"
        | "reglement_interieur"
        | "livret_accueil"
        | "emargement"
        | "attestation_fin"
        | "certificat_realisation"
        | "facture"
        | "avoir"
        | "cv_formateur"
        | "diplome"
        | "accord_prise_en_charge"
        | "bpf"
        | "autre"
        | "contrat_sous_traitance"
        | "charte_qualite"
      email_event_type: "open" | "click" | "bounce" | "complaint"
      eval_type:
        | "positionnement"
        | "formative"
        | "sommative"
        | "satisfaction_chaud"
        | "satisfaction_froid"
        | "insertion_3m"
        | "insertion_6m"
        | "insertion_12m"
        | "satisfaction_entreprise"
        | "satisfaction_financeur"
        | "evaluation_enseignements"
      funding_status:
        | "brouillon"
        | "depose"
        | "en_instruction"
        | "accorde"
        | "refuse"
        | "annule"
        | "realise"
        | "paye"
      funding_type:
        | "cpf"
        | "opco_plan"
        | "opco_apprentissage"
        | "opco_pro"
        | "france_travail_aif"
        | "france_travail_poei"
        | "france_travail_poec"
        | "france_travail_afc"
        | "france_travail_afpr"
        | "agefiph"
        | "fiphfp"
        | "fne"
        | "ptp"
        | "region"
        | "plan_entreprise"
        | "autofinancement"
        | "mixte"
      improvement_status: "planifie" | "en_cours" | "realise" | "abandonne"
      inscription_status:
        | "pre_inscrit"
        | "en_attente_financement"
        | "confirme"
        | "en_formation"
        | "abandonne"
        | "termine"
        | "annule"
      invoice_status:
        | "brouillon"
        | "emise"
        | "envoyee"
        | "payee_partiellement"
        | "payee"
        | "en_retard"
        | "contentieux"
        | "avoir"
      pipeline_stage:
        | "prospect"
        | "qualification"
        | "proposition"
        | "negociation"
        | "gagne"
        | "perdu"
        | "abandonne"
      quote_status:
        | "draft"
        | "sent"
        | "accepted"
        | "rejected"
        | "expired"
        | "converted"
      session_status:
        | "planifiee"
        | "confirmee"
        | "en_cours"
        | "terminee"
        | "annulee"
      signature_provider: "yousign" | "docusign" | "internal"
      signature_status:
        | "draft"
        | "pending"
        | "in_progress"
        | "signed"
        | "declined"
        | "expired"
        | "error"
      user_role:
        | "admin_of"
        | "gestionnaire"
        | "commercial"
        | "formateur"
        | "apprenant"
        | "apprenti"
        | "entreprise"
        | "financeur"
      watch_category: "legale" | "metiers" | "pedagogique" | "technologique"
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
      action_category: ["af", "bc", "vae", "cfa"],
      bpf_status: ["pending", "draft", "submitted", "archived"],
      complaint_severity: ["faible", "moyenne", "haute", "critique"],
      complaint_status: ["ouvert", "en_cours", "resolu", "clos"],
      convention_status: ["draft", "sent", "signed", "cancelled"],
      convention_type: ["intra", "inter"],
      document_seal_type: [
        "quote",
        "invoice",
        "convention",
        "certificate",
        "attendance_sheet",
        "convocation",
        "bpf",
      ],
      document_type: [
        "convention",
        "contrat_formation",
        "devis",
        "programme",
        "cgv",
        "reglement_interieur",
        "livret_accueil",
        "emargement",
        "attestation_fin",
        "certificat_realisation",
        "facture",
        "avoir",
        "cv_formateur",
        "diplome",
        "accord_prise_en_charge",
        "bpf",
        "autre",
        "contrat_sous_traitance",
        "charte_qualite",
      ],
      email_event_type: ["open", "click", "bounce", "complaint"],
      eval_type: [
        "positionnement",
        "formative",
        "sommative",
        "satisfaction_chaud",
        "satisfaction_froid",
        "insertion_3m",
        "insertion_6m",
        "insertion_12m",
        "satisfaction_entreprise",
        "satisfaction_financeur",
        "evaluation_enseignements",
      ],
      funding_status: [
        "brouillon",
        "depose",
        "en_instruction",
        "accorde",
        "refuse",
        "annule",
        "realise",
        "paye",
      ],
      funding_type: [
        "cpf",
        "opco_plan",
        "opco_apprentissage",
        "opco_pro",
        "france_travail_aif",
        "france_travail_poei",
        "france_travail_poec",
        "france_travail_afc",
        "france_travail_afpr",
        "agefiph",
        "fiphfp",
        "fne",
        "ptp",
        "region",
        "plan_entreprise",
        "autofinancement",
        "mixte",
      ],
      improvement_status: ["planifie", "en_cours", "realise", "abandonne"],
      inscription_status: [
        "pre_inscrit",
        "en_attente_financement",
        "confirme",
        "en_formation",
        "abandonne",
        "termine",
        "annule",
      ],
      invoice_status: [
        "brouillon",
        "emise",
        "envoyee",
        "payee_partiellement",
        "payee",
        "en_retard",
        "contentieux",
        "avoir",
      ],
      pipeline_stage: [
        "prospect",
        "qualification",
        "proposition",
        "negociation",
        "gagne",
        "perdu",
        "abandonne",
      ],
      quote_status: [
        "draft",
        "sent",
        "accepted",
        "rejected",
        "expired",
        "converted",
      ],
      session_status: [
        "planifiee",
        "confirmee",
        "en_cours",
        "terminee",
        "annulee",
      ],
      signature_provider: ["yousign", "docusign", "internal"],
      signature_status: [
        "draft",
        "pending",
        "in_progress",
        "signed",
        "declined",
        "expired",
        "error",
      ],
      user_role: [
        "admin_of",
        "gestionnaire",
        "commercial",
        "formateur",
        "apprenant",
        "apprenti",
        "entreprise",
        "financeur",
      ],
      watch_category: ["legale", "metiers", "pedagogique", "technologique"],
    },
  },
} as const
