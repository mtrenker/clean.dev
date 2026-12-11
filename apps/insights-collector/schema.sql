-- Blog insights schema and least-privilege roles.
--
-- Run once, by an operator, as a role that may create roles and schemas, in
-- the existing application database (README.md, "Provisioning"). Safe to run
-- again: it creates what is missing and re-applies grants. It never drops
-- anything. The collector itself never runs DDL.
--
-- Passwords are not set here. Set them separately (\password) so they never
-- appear in this file or in shell history.

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'blog_insights_owner') THEN
    CREATE ROLE blog_insights_owner NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'blog_insights_ingest') THEN
    CREATE ROLE blog_insights_ingest LOGIN CONNECTION LIMIT 6;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'blog_insights_report') THEN
    CREATE ROLE blog_insights_report LOGIN CONNECTION LIMIT 3;
  END IF;
END
$$;

ALTER ROLE blog_insights_ingest SET statement_timeout = '1s';
ALTER ROLE blog_insights_report SET statement_timeout = '3s';
ALTER ROLE blog_insights_ingest SET search_path = blog_insights;
ALTER ROLE blog_insights_report SET search_path = blog_insights;

CREATE SCHEMA IF NOT EXISTS blog_insights AUTHORIZATION blog_insights_owner;
REVOKE ALL ON SCHEMA blog_insights FROM PUBLIC;

-- One row per Europe/Berlin day, article and source category. No event rows.
CREATE TABLE IF NOT EXISTS blog_insights.daily_views (
  day        date    NOT NULL,
  article_id text    NOT NULL CHECK (article_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  referral   text    NOT NULL CHECK (referral IN ('direct', 'internal', 'search', 'social', 'other')),
  views      integer NOT NULL CHECK (views >= 0),
  PRIMARY KEY (day, article_id, referral)
);
ALTER TABLE blog_insights.daily_views OWNER TO blog_insights_owner;
REVOKE ALL ON blog_insights.daily_views FROM PUBLIC;

GRANT USAGE ON SCHEMA blog_insights TO blog_insights_ingest, blog_insights_report;
-- Upsert needs SELECT on the counter it increments; retention needs DELETE.
GRANT SELECT, INSERT, DELETE ON blog_insights.daily_views TO blog_insights_ingest;
GRANT UPDATE (views) ON blog_insights.daily_views TO blog_insights_ingest;
GRANT SELECT ON blog_insights.daily_views TO blog_insights_report;
