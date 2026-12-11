-- Site insights schema and least-privilege roles.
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
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'site_insights_owner') THEN
    CREATE ROLE site_insights_owner NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'site_insights_ingest') THEN
    CREATE ROLE site_insights_ingest LOGIN CONNECTION LIMIT 6;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'site_insights_report') THEN
    CREATE ROLE site_insights_report LOGIN CONNECTION LIMIT 3;
  END IF;
END
$$;

ALTER ROLE site_insights_ingest SET statement_timeout = '1s';
ALTER ROLE site_insights_report SET statement_timeout = '3s';
ALTER ROLE site_insights_ingest SET search_path = site_insights;
ALTER ROLE site_insights_report SET search_path = site_insights;

CREATE SCHEMA IF NOT EXISTS site_insights AUTHORIZATION site_insights_owner;
REVOKE ALL ON SCHEMA site_insights FROM PUBLIC;

-- One row per Europe/Berlin day, catalog page and source category. No event rows.
-- page_id is a canonical site path; the collector accepts only catalog pages.
CREATE TABLE IF NOT EXISTS site_insights.daily_views (
  day        date    NOT NULL,
  page_id    text    NOT NULL CHECK (length(page_id) <= 120 AND page_id ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$'),
  referral   text    NOT NULL CHECK (referral IN ('direct', 'internal', 'search', 'social', 'other')),
  views      integer NOT NULL CHECK (views >= 0),
  PRIMARY KEY (day, page_id, referral)
);
ALTER TABLE site_insights.daily_views OWNER TO site_insights_owner;
REVOKE ALL ON site_insights.daily_views FROM PUBLIC;

GRANT USAGE ON SCHEMA site_insights TO site_insights_ingest, site_insights_report;
-- Upsert needs SELECT on the counter it increments; retention needs DELETE.
GRANT SELECT, INSERT, DELETE ON site_insights.daily_views TO site_insights_ingest;
GRANT UPDATE (views) ON site_insights.daily_views TO site_insights_ingest;
GRANT SELECT ON site_insights.daily_views TO site_insights_report;
