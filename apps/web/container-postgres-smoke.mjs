import assert from 'node:assert/strict';
import { chromium, devices, expect } from '@playwright/test';

const origin = 'http://127.0.0.1:3000';
const password = process.env.CMS_TEST_PASSWORD;
assert.ok(password, 'A senha descartável precisa ser gerada pelo CI.');
const browser = await chromium.launch();
try {
  for (const [profile, device] of [
    ['desktop', devices['Desktop Chrome']], ['mobile', devices['Pixel 5']],
  ]) {
    const admin = await browser.newContext(device);
    const visitor = await browser.newContext(device);
    try {
      const editor = await admin.newPage();
      await editor.goto(origin + '/login');
      await editor.locator('#admin-email').fill('container-editor@test.invalid');
      await editor.locator('#admin-password').fill(password);
      await editor.getByRole('button', { name: 'Entrar', exact: true }).click();
      await expect(editor).toHaveURL(origin + '/admin');
      await expect(editor.getByText('Conectado como editor.')).toBeVisible();

      const title = 'Artigo de homologação ' + profile;
      const slug = 'homologacao-container-' + profile;
      await editor.getByTestId('editor-title').fill(title);
      await editor.getByTestId('editor-slug').fill(slug);
      await editor.getByTestId('editor-excerpt').fill('Resumo do artigo de homologação.');
      await editor.getByTestId('save-draft').click();
      await expect(editor.getByTestId('editor-save-status')).toContainText('revisão 0');
      await expect(editor).toHaveURL(/\/admin\?draft=[\da-f-]+$/);
      await editor.reload();
      await expect(editor.getByTestId('editor-title')).toHaveValue(title);

      const publicApi = origin + '/api/public/posts/' + slug;
      const before = await visitor.request.get(publicApi);
      assert.equal(before.status(), 404);

      const publish = editor.getByTestId('publish-draft');
      await expect(publish).toBeEnabled();
      await publish.click();
      await expect(editor.getByTestId('editor-save-status')).toContainText('Publicado');
      await expect(editor.getByTestId('published-link')).toHaveAttribute('href', '/posts/' + slug);
      const after = await visitor.request.get(publicApi);
      assert.equal(after.status(), 200);
      assert.equal((await after.json()).title, title);

      const reader = await visitor.newPage();
      await reader.goto(origin + '/');
      await reader.getByRole('link', { name: 'Ler artigo: ' + title }).click();
      await expect(reader).toHaveURL(origin + '/posts/' + slug);
      await expect(reader.getByRole('heading', { level: 1 })).toHaveText(title);
      console.log(profile + ': login, rascunho persistido e privado, publicação e leitura aprovados.');
    } finally {
      await Promise.all([admin.close(), visitor.close()]);
    }
  }
} finally {
  await browser.close();
}
