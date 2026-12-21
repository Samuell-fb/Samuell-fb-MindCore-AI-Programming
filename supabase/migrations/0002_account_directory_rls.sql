-- MindCore AI Programming
-- Migration 0002: protect the private user-number/email directory.
ALTER TABLE private.account_directory
  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "server_can_read_account_directory"
  ON private.account_directory;

CREATE POLICY "server_can_read_account_directory"
  ON private.account_directory
  FOR SELECT
  TO service_role
  USING (true);
