CREATE TYPE "public"."skill_status" AS ENUM('canonical', 'suggested');--> statement-breakpoint
CREATE TYPE "public"."work_arrangement" AS ENUM('onsite', 'hybrid', 'remote');--> statement-breakpoint
CREATE TABLE "candidate_availability" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"candidate_profile_id" uuid NOT NULL,
	"availability" daterange NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "candidate_availability_has_start" CHECK (not isempty("candidate_availability"."availability") and not lower_inf("candidate_availability"."availability"))
);
--> statement-breakpoint
CREATE TABLE "candidate_profiles" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"headline" text NOT NULL,
	"summary" text,
	"work_arrangements" "work_arrangement"[] NOT NULL,
	"region" text,
	"country_code" char(2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "candidate_profiles_work_arrangements_not_empty" CHECK (cardinality("candidate_profiles"."work_arrangements") > 0),
	CONSTRAINT "candidate_profiles_country_code_format" CHECK ("candidate_profiles"."country_code" ~ '^[A-Z]{2}$')
);
--> statement-breakpoint
CREATE TABLE "candidate_skills" (
	"candidate_profile_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	CONSTRAINT "candidate_skills_candidate_profile_id_skill_id_pk" PRIMARY KEY("candidate_profile_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "cover_role_skills" (
	"cover_role_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	CONSTRAINT "cover_role_skills_cover_role_id_skill_id_pk" PRIMARY KEY("cover_role_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "cover_roles" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"employer_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"coverage_window" daterange NOT NULL,
	"max_duration_weeks" integer,
	"work_arrangement" "work_arrangement" NOT NULL,
	"city" text,
	"region" text,
	"country_code" char(2) NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', description), 'B')) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cover_roles_window_has_start" CHECK (not isempty("cover_roles"."coverage_window") and not lower_inf("cover_roles"."coverage_window")),
	CONSTRAINT "cover_roles_has_end_or_max_duration" CHECK (not upper_inf("cover_roles"."coverage_window") or "cover_roles"."max_duration_weeks" is not null),
	CONSTRAINT "cover_roles_max_duration_positive" CHECK ("cover_roles"."max_duration_weeks" > 0),
	CONSTRAINT "cover_roles_country_code_format" CHECK ("cover_roles"."country_code" ~ '^[A-Z]{2}$')
);
--> statement-breakpoint
CREATE TABLE "employers" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"status" "skill_status" DEFAULT 'suggested' NOT NULL,
	"source" text,
	"external_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skills_slug_unique" UNIQUE("slug"),
	CONSTRAINT "skills_source_external_id_unique" UNIQUE("source","external_id")
);
--> statement-breakpoint
ALTER TABLE "candidate_availability" ADD CONSTRAINT "candidate_availability_candidate_profile_id_candidate_profiles_id_fk" FOREIGN KEY ("candidate_profile_id") REFERENCES "public"."candidate_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_skills" ADD CONSTRAINT "candidate_skills_candidate_profile_id_candidate_profiles_id_fk" FOREIGN KEY ("candidate_profile_id") REFERENCES "public"."candidate_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_skills" ADD CONSTRAINT "candidate_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cover_role_skills" ADD CONSTRAINT "cover_role_skills_cover_role_id_cover_roles_id_fk" FOREIGN KEY ("cover_role_id") REFERENCES "public"."cover_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cover_role_skills" ADD CONSTRAINT "cover_role_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cover_roles" ADD CONSTRAINT "cover_roles_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "candidate_availability_profile_id_idx" ON "candidate_availability" USING btree ("candidate_profile_id");--> statement-breakpoint
CREATE INDEX "candidate_availability_availability_idx" ON "candidate_availability" USING gist ("availability");--> statement-breakpoint
CREATE INDEX "candidate_skills_skill_id_idx" ON "candidate_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "cover_role_skills_skill_id_idx" ON "cover_role_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "cover_roles_employer_id_idx" ON "cover_roles" USING btree ("employer_id");--> statement-breakpoint
CREATE INDEX "cover_roles_coverage_window_idx" ON "cover_roles" USING gist ("coverage_window");--> statement-breakpoint
CREATE INDEX "cover_roles_search_vector_idx" ON "cover_roles" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "skills_label_trgm_idx" ON "skills" USING gin ("label" gin_trgm_ops);