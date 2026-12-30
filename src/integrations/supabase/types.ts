export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      admin_emails: {
        Row: { email: string };
        Insert: { email: string };
        Update: { email?: string };
        Relationships: [];
      };
      certificates: {
        Row: {
          code: string;
          course_id: string;
          course_title: string;
          full_name: string;
          id: string;
          issued_at: string;
          score: number | null;
          user_id: string;
        };
        Insert: {
          code?: string;
          course_id: string;
          course_title: string;
          full_name: string;
          id?: string;
          issued_at?: string;
          score?: number | null;
          user_id: string;
        };
        Update: {
          code?: string;
          course_id?: string;
          course_title?: string;
          full_name?: string;
          id?: string;
          issued_at?: string;
          score?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      course_access_grants: {
        Row: {
          course_id: string | null;
          created_at: string;
          email: string;
          id: string;
        };
        Insert: {
          course_id?: string | null;
          created_at?: string;
          email: string;
          id?: string;
        };
        Update: {
          course_id?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_access_grants_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      course_files: {
        Row: {
          code: string;
          course_id: string;
          created_at: string;
          id: string;
          path: string;
          position: number;
          section: string;
          size_bytes: number;
          title: string;
        };
        Insert: {
          code: string;
          course_id: string;
          created_at?: string;
          id?: string;
          path: string;
          position?: number;
          section: string;
          size_bytes?: number;
          title: string;
        };
        Update: {
          code?: string;
          course_id?: string;
          created_at?: string;
          id?: string;
          path?: string;
          position?: number;
          section?: string;
          size_bytes?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_files_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          requires_practice: boolean;
          created_at: string;
          description: string | null;
          duration: string | null;
          id: string;
          image_url: string | null;
          level: string | null;
          pass_score: number;
          price_cop: number;
          published: boolean;
          slug: string;
          subtitle: string | null;
          title: string;
        };
        Insert: {
          requires_practice?: boolean;
          created_at?: string;
          description?: string | null;
          duration?: string | null;
          id?: string;
          image_url?: string | null;
          level?: string | null;
          pass_score?: number;
          price_cop?: number;
          published?: boolean;
          slug: string;
          subtitle?: string | null;
          title: string;
        };
        Update: {
          requires_practice?: boolean;
          created_at?: string;
          description?: string | null;
          duration?: string | null;
          id?: string;
          image_url?: string | null;
          level?: string | null;
          pass_score?: number;
          price_cop?: number;
          published?: boolean;
          slug?: string;
          subtitle?: string | null;
          title?: string;
        };
        Relationships: [];
      };
      enrollments: {
        Row: {
          amount: number | null;
          course_id: string;
          created_at: string;
          id: string;
          payment_id: string | null;
          user_id: string;
        };
        Insert: {
          amount?: number | null;
          course_id: string;
          created_at?: string;
          id?: string;
          payment_id?: string | null;
          user_id: string;
        };
        Update: {
          amount?: number | null;
          course_id?: string;
          created_at?: string;
          id?: string;
          payment_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_files: {
        Row: {
          file_id: string;
          lesson_id: string;
        };
        Insert: {
          file_id: string;
          lesson_id: string;
        };
        Update: {
          file_id?: string;
          lesson_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_files_file_id_fkey";
            columns: ["file_id"];
            isOneToOne: false;
            referencedRelation: "course_files";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_files_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_progress: {
        Row: {
          completed_at: string;
          course_id: string;
          lesson_id: string;
          user_id: string;
        };
        Insert: {
          completed_at?: string;
          course_id: string;
          lesson_id: string;
          user_id?: string;
        };
        Update: {
          completed_at?: string;
          course_id?: string;
          lesson_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_progress_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          content: string | null;
          course_id: string;
          created_at: string;
          demo_video_url: string | null;
          id: string;
          module: string | null;
          position: number;
          title: string;
          video_url: string | null;
        };
        Insert: {
          content?: string | null;
          course_id: string;
          created_at?: string;
          demo_video_url?: string | null;
          id?: string;
          module?: string | null;
          position?: number;
          title: string;
          video_url?: string | null;
        };
        Update: {
          content?: string | null;
          course_id?: string;
          created_at?: string;
          demo_video_url?: string | null;
          id?: string;
          module?: string | null;
          position?: number;
          title?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      practice_submissions: {
        Row: {
          course_id: string;
          created_at: string;
          did_well: string | null;
          id: string;
          levels: Json | null;
          reasons: string[];
          reviewed_at: string | null;
          reviewed_by: string | null;
          score: number | null;
          status: string;
          submitted_at: string | null;
          to_improve: string | null;
          user_id: string;
          video_id: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          did_well?: string | null;
          id?: string;
          levels?: Json | null;
          reasons?: string[];
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          score?: number | null;
          status?: string;
          submitted_at?: string | null;
          to_improve?: string | null;
          user_id: string;
          video_id: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          did_well?: string | null;
          id?: string;
          levels?: Json | null;
          reasons?: string[];
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          score?: number | null;
          status?: string;
          submitted_at?: string | null;
          to_improve?: string | null;
          user_id?: string;
          video_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "practice_submissions_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      privacy_consents: {
        Row: {
          accepted_at: string;
          id: string;
          policy_version: string;
          user_id: string;
        };
        Insert: {
          accepted_at?: string;
          id?: string;
          policy_version: string;
          user_id: string;
        };
        Update: {
          accepted_at?: string;
          id?: string;
          policy_version?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      quiz_attempts: {
        Row: {
          attempt: number | null;
          course_id: string;
          created_at: string;
          id: string;
          passed: boolean;
          score: number;
          user_id: string;
        };
        Insert: {
          attempt?: number | null;
          course_id: string;
          created_at?: string;
          id?: string;
          passed: boolean;
          score: number;
          user_id: string;
        };
        Update: {
          attempt?: number | null;
          course_id?: string;
          created_at?: string;
          id?: string;
          passed?: boolean;
          score?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      quiz_questions: {
        Row: {
          correct_index: number;
          course_id: string;
          id: string;
          options: Json;
          position: number;
          question: string;
        };
        Insert: {
          correct_index?: number;
          course_id: string;
          id?: string;
          options?: Json;
          position?: number;
          question: string;
        };
        Update: {
          correct_index?: number;
          course_id?: string;
          id?: string;
          options?: Json;
          position?: number;
          question?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_questions_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_access_list: {
        Args: never;
        Returns: {
          course_id: string | null;
          created_at: string;
          email: string;
          id: string;
          joined: boolean;
        }[];
      };
      admin_list: { Args: never; Returns: { email: string; joined: boolean }[] };
      course_access: { Args: { _course_id: string }; Returns: string | null };
      course_outline: {
        Args: { _course_id: string };
        Returns: {
          id: string;
          module: string | null;
          position: number;
          title: string;
        }[];
      };
      course_quiz: {
        Args: { _course_id: string };
        Returns: {
          id: string;
          options: Json;
          position: number;
          question: string;
        }[];
      };
      get_certificate: {
        Args: { _id: string };
        Returns: {
          code: string;
          course_title: string;
          full_name: string;
          issued_at: string;
        }[];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_enrolled: { Args: { _course_id: string }; Returns: boolean };
      my_courses: { Args: never; Returns: { access: string; course_id: string }[] };
    };
    Enums: {
      app_role: "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const;
