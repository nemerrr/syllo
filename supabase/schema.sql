-- Enable pgvector
create extension if not exists vector;

-- Student profiles
create table student_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  full_name text,
  university text,
  major text,
  year integer default 1,
  semester text,
  study_preferences jsonb default '{"preferred_times":["morning"],"session_length":45,"break_length":10,"daily_hours":4}',
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table student_profiles enable row level security;
create policy "Users own their profile" on student_profiles using (auth.uid() = user_id);

-- Courses
create table courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  code text,
  professor text,
  semester text,
  credits integer default 3,
  color text default '#6366f1',
  icon text default '📚',
  target_grade text default 'A',
  difficulty text default 'medium',
  weekly_hours integer default 6,
  exam_dates jsonb default '[]',
  professor_email text,
  professor_office text,
  professor_hours text,
  is_active boolean default true,
  created_at timestamptz default now()
);
alter table courses enable row level security;
create policy "Users own their courses" on courses using (auth.uid() = user_id);
create index courses_user_id_idx on courses(user_id);

-- Documents
create table documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  name text not null,
  file_path text not null,
  file_type text not null,
  file_size bigint default 0,
  status text default 'uploading',
  page_count integer default 0,
  summary text,
  created_at timestamptz default now()
);
alter table documents enable row level security;
create policy "Users own their documents" on documents using (auth.uid() = user_id);
create index documents_course_id_idx on documents(course_id);

-- Document chunks with embeddings
create table document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  page_number integer default 1,
  chunk_index integer default 0,
  embedding vector(1536),
  metadata jsonb default '{}',
  created_at timestamptz default now()
);
alter table document_chunks enable row level security;
create policy "Users own their chunks" on document_chunks using (auth.uid() = user_id);
create index chunks_document_id_idx on document_chunks(document_id);
create index chunks_course_id_idx on document_chunks(course_id);
-- HNSW index for fast similarity search
create index chunks_embedding_idx on document_chunks
  using hnsw (embedding vector_cosine_ops)
  with (m = 16, ef_construction = 64);

-- Assignments
create table assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  title text not null,
  description text default '',
  due_date timestamptz not null,
  estimated_hours numeric default 2,
  importance text default 'medium',
  status text default 'not_started',
  notes text default '',
  created_at timestamptz default now()
);
alter table assignments enable row level security;
create policy "Users own their assignments" on assignments using (auth.uid() = user_id);

-- Exams
create table exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  title text not null,
  exam_date timestamptz not null,
  weight numeric default 30,
  topics text[] default '{}',
  preparation_hours numeric default 10,
  status text default 'upcoming',
  score numeric,
  created_at timestamptz default now()
);
alter table exams enable row level security;
create policy "Users own their exams" on exams using (auth.uid() = user_id);

-- Tasks
create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade,
  title text not null,
  description text default '',
  task_type text default 'study',
  priority_score numeric default 50,
  urgency numeric default 50,
  difficulty numeric default 50,
  importance numeric default 50,
  estimated_minutes integer default 45,
  due_date timestamptz,
  completed boolean default false,
  created_at timestamptz default now()
);
alter table tasks enable row level security;
create policy "Users own their tasks" on tasks using (auth.uid() = user_id);

-- Study sessions
create table study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  task_id uuid references tasks(id) on delete set null,
  title text not null,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  actual_start timestamptz,
  actual_end timestamptz,
  status text default 'planned',
  notes text default '',
  topics_covered text[] default '{}',
  created_at timestamptz default now()
);
alter table study_sessions enable row level security;
create policy "Users own their sessions" on study_sessions using (auth.uid() = user_id);

-- Quizzes
create table quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  title text not null,
  question_count integer default 10,
  difficulty text default 'medium',
  question_types text[] default '{multiple_choice}',
  created_at timestamptz default now()
);
alter table quizzes enable row level security;
create policy "Users own their quizzes" on quizzes using (auth.uid() = user_id);

-- Quiz questions
create table quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references quizzes(id) on delete cascade not null,
  question text not null,
  type text default 'multiple_choice',
  options jsonb,
  correct_answer text not null,
  explanation text default '',
  source_document_id uuid references documents(id) on delete set null,
  source_page integer,
  topic text default ''
);

alter table quiz_questions enable row level security;
create policy "Users access their quiz questions" on quiz_questions
  using (quiz_id in (select id from quizzes where user_id = auth.uid()));

-- Quiz attempts
create table quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  quiz_id uuid references quizzes(id) on delete cascade not null,
  answers jsonb default '{}',
  score numeric default 0,
  weak_topics text[] default '{}',
  completed_at timestamptz default now()
);
alter table quiz_attempts enable row level security;
create policy "Users own their attempts" on quiz_attempts using (auth.uid() = user_id);

-- Topic progress / weaknesses
create table topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade not null,
  topic text not null,
  correct_count integer default 0,
  total_count integer default 0,
  mastery_score numeric default 0,
  last_tested timestamptz,
  created_at timestamptz default now(),
  unique(user_id, course_id, topic)
);
alter table topic_progress enable row level security;
create policy "Users own their topic progress" on topic_progress using (auth.uid() = user_id);

-- AI conversations
create table ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references courses(id) on delete set null,
  title text default 'New Chat',
  created_at timestamptz default now()
);
alter table ai_conversations enable row level security;
create policy "Users own their conversations" on ai_conversations using (auth.uid() = user_id);

-- AI messages
create table ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references ai_conversations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null,
  content text not null,
  sources jsonb default '[]',
  created_at timestamptz default now()
);
alter table ai_messages enable row level security;
create policy "Users own their messages" on ai_messages using (auth.uid() = user_id);

-- Function for vector similarity search
create or replace function search_documents(
  query_embedding vector(1536),
  match_course_id uuid,
  match_user_id uuid,
  match_threshold float default 0.7,
  match_count int default 8
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  page_number int,
  similarity float,
  metadata jsonb
)
language sql stable
as $$
  select
    dc.id,
    dc.document_id,
    dc.content,
    dc.page_number,
    1 - (dc.embedding <=> query_embedding) as similarity,
    dc.metadata
  from document_chunks dc
  where
    dc.course_id = match_course_id
    and dc.user_id = match_user_id
    and 1 - (dc.embedding <=> query_embedding) > match_threshold
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;

-- Cross-course document search (no course filter)
create or replace function search_all_documents(
  query_embedding vector(1536),
  match_user_id uuid,
  match_threshold float default 0.4,
  match_count int default 8
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  page_number int,
  similarity float,
  metadata jsonb
)
language sql stable
as $$
  select
    dc.id,
    dc.document_id,
    dc.content,
    dc.page_number,
    1 - (dc.embedding <=> query_embedding) as similarity,
    dc.metadata
  from document_chunks dc
  where
    dc.user_id = match_user_id
    and 1 - (dc.embedding <=> query_embedding) > match_threshold
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;

-- Add plan column to student_profiles (free / plus)
alter table student_profiles add column if not exists plan text default 'free';

-- Stripe payment integration
alter table student_profiles add column if not exists stripe_customer_id text;
alter table student_profiles add column if not exists stripe_subscription_id text;
create index if not exists idx_student_profiles_stripe_customer
  on student_profiles(stripe_customer_id) where stripe_customer_id is not null;

-- Daily credit tracking
create table if not exists daily_credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  date date not null default current_date,
  credits_used integer default 0,
  created_at timestamptz default now(),
  unique(user_id, date)
);
alter table daily_credits enable row level security;
create policy "Users own their credits" on daily_credits using (auth.uid() = user_id);

-- Rate limit log
create table if not exists rate_limit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  route text not null,
  created_at timestamptz default now()
);
alter table rate_limit_log enable row level security;
create policy "Users own their rate logs" on rate_limit_log using (auth.uid() = user_id);
create index if not exists rate_limit_log_lookup_idx on rate_limit_log(user_id, route, created_at);

-- API keys for v1 endpoints
create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  key_hash text not null unique,
  prefix text not null,
  last_used_at timestamptz,
  created_at timestamptz default now()
);
alter table api_keys enable row level security;
create policy "Users own their api keys" on api_keys using (auth.uid() = user_id);
