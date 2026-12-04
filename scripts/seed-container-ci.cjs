const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { Pool } = require('pg');
const { Algorithm, hash } = require('@node-rs/argon2');

async function seed() {
  assert.equal(process.env.DATABASE_URL, 'postgres://cms_test:ci-only@blog-cms-ci-db:5432/blog_cms_ci_container');
  assert.ok(process.env.CMS_TEST_PASSWORD);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const passwordHash = await hash(process.env.CMS_TEST_PASSWORD, {
      algorithm: Algorithm.Argon2id, memoryCost: 19_456, timeCost: 2,
      parallelism: 1, outputLen: 32,
    });
    await pool.query(
      'INSERT INTO cms_users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [randomUUID(), 'container-editor@test.invalid', passwordHash, 'editor'],
    );
  } finally {
    await pool.end();
  }
}

seed().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
